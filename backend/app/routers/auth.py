"""Authentication: customer signup/login, owner login, token refresh, /me.

Customer and owner login are separate endpoints on purpose (see architecture
§4): the owner path is isolated and never exposes a signup route.
"""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.core.deps import get_current_user, require_owner, token_is_current
from app.core.security import (
    create_access_token,
    create_refresh_token,
    decode_token,
    hash_password,
    verify_password,
)
from app.database import get_db
from app.services.firebase_auth import FirebaseAuthError, normalize_phone, verify_id_token
from app.models.user import Role, User
from app.schemas.auth import (
    CustomerSignup,
    FirebaseLogin,
    ProfileUpdate,
    LoginRequest,
    PasswordChange,
    RefreshRequest,
    TokenPair,
    UserOut,
)

router = APIRouter(prefix="/api/auth", tags=["auth"])


def _issue_tokens(user: User) -> TokenPair:
    sub = str(user.id)
    return TokenPair(
        access_token=create_access_token(sub, user.role.value, user.token_version),
        refresh_token=create_refresh_token(sub, user.role.value, user.token_version),
    )


def _find_by_identifier(db: Session, identifier: str) -> User | None:
    return db.scalar(
        select(User).where(or_(User.email == identifier, User.phone == identifier))
    )


# ---- Customer ----
@router.post("/customer/signup", response_model=TokenPair, status_code=201)
def customer_signup(body: CustomerSignup, db: Session = Depends(get_db)):
    exists = db.scalar(
        select(User).where(
            or_(
                User.email == body.email,
                (User.phone == body.phone) if body.phone else False,
            )
        )
    )
    if exists:
        raise HTTPException(status_code=409, detail="An account with those details already exists")

    user = User(
        name=body.name,
        email=body.email,
        phone=body.phone,
        password_hash=hash_password(body.password),
        role=Role.customer,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return _issue_tokens(user)


@router.post("/customer/login", response_model=TokenPair)
def customer_login(body: LoginRequest, db: Session = Depends(get_db)):
    user = _find_by_identifier(db, body.identifier)
    if (
        user is None
        or user.role != Role.customer
        or not user.password_hash
        or not verify_password(body.password, user.password_hash)
    ):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    return _issue_tokens(user)


def _phone_variants(phone: str) -> list[str]:
    """Older accounts may hold the number with or without +91."""
    digits = phone.lstrip("+")
    local = digits[-10:]
    return list({phone, digits, local, "+91" + local, "91" + local})


@router.post("/customer/firebase", response_model=TokenPair)
def customer_firebase(body: FirebaseLogin, db: Session = Depends(get_db)):
    """Continue with Google / mobile OTP. Signs in, or creates the account."""
    try:
        claims = verify_id_token(body.id_token)
    except FirebaseAuthError as e:
        raise HTTPException(status_code=401, detail=str(e))

    uid = claims["sub"]
    email = claims.get("email") if claims.get("email_verified") else None
    email = email.lower() if email else None
    phone = normalize_phone(claims.get("phone_number"))
    name = (claims.get("name") or body.name or "").strip()[:120]

    user = db.scalar(select(User).where(User.firebase_uid == uid))
    if user is None and email:
        user = db.scalar(select(User).where(User.email == email))
    if user is None and phone:
        user = db.scalar(select(User).where(User.phone.in_(_phone_variants(phone))))

    if user is not None and user.role != Role.customer:
        # The owner account only signs in through the owner page.
        raise HTTPException(status_code=403, detail="Please use the owner sign-in page")

    if user is None:
        if not email and not phone:
            raise HTTPException(status_code=400, detail="We couldn't read an email or mobile number from that sign-in")
        user = User(
            name=name or "Customer",
            email=email,
            phone=phone,
            firebase_uid=uid,
            role=Role.customer,
        )
        db.add(user)
    else:
        user.firebase_uid = user.firebase_uid or uid
        if email and not user.email:
            taken = db.scalar(select(User.id).where(User.email == email))
            if not taken:
                user.email = email
        if phone and not user.phone:
            taken = db.scalar(select(User.id).where(User.phone.in_(_phone_variants(phone))))
            if not taken:
                user.phone = phone
        if name and user.name in ("", "Customer"):
            user.name = name
    db.commit()
    db.refresh(user)
    return _issue_tokens(user)


# ---- Owner ----
@router.post("/admin/login", response_model=TokenPair)
def owner_login(body: LoginRequest, db: Session = Depends(get_db)):
    user = _find_by_identifier(db, body.identifier)
    # Deliberately identical error to avoid revealing whether an owner exists.
    if (
        user is None
        or user.role != Role.owner
        or not user.password_hash
        or not verify_password(body.password, user.password_hash)
    ):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    # TODO: if user.totp_secret is set, require a second-factor challenge here.
    return _issue_tokens(user)


_MIN_OWNER_PASSWORD = 10


@router.post("/admin/change-password", response_model=TokenPair)
def change_owner_password(
    body: PasswordChange,
    user: User = Depends(require_owner),
    db: Session = Depends(get_db),
):
    """Set a new owner password and sign out every other device.

    Returns a fresh token pair so the device making the change stays signed in.
    """
    if not user.password_hash or not verify_password(body.current_password, user.password_hash):
        # 400, not 401: the session is fine, only the typed password is wrong.
        raise HTTPException(status_code=400, detail="Your current password is incorrect")
    new = body.new_password
    if len(new) < _MIN_OWNER_PASSWORD:
        raise HTTPException(
            status_code=400,
            detail=f"Use at least {_MIN_OWNER_PASSWORD} characters for the new password",
        )
    if len(new.encode()) > 72:  # bcrypt ignores or rejects anything longer
        raise HTTPException(status_code=400, detail="That password is too long (72 characters at most)")
    if new == body.current_password:
        raise HTTPException(status_code=400, detail="Choose a password different from the current one")
    user.password_hash = hash_password(new)
    user.token_version += 1
    db.commit()
    db.refresh(user)
    return _issue_tokens(user)


# ---- Shared ----
@router.post("/refresh", response_model=TokenPair)
def refresh(body: RefreshRequest, db: Session = Depends(get_db)):
    payload = decode_token(body.refresh_token)
    if not payload or payload.get("type") != "refresh":
        raise HTTPException(status_code=401, detail="Invalid refresh token")
    user = db.scalar(select(User).where(User.id == int(payload["sub"])))
    if user is None or not token_is_current(payload, user):
        raise HTTPException(status_code=401, detail="Invalid refresh token")
    return _issue_tokens(user)


@router.get("/me", response_model=UserOut)
def me(user: User = Depends(get_current_user)):
    return user


@router.patch("/me", response_model=UserOut)
def update_me(
    body: ProfileUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    user.name = body.name.strip()
    db.commit()
    db.refresh(user)
    return user

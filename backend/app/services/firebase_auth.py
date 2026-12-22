"""Verify Firebase Authentication ID tokens (Google sign-in and phone OTP).

The browser signs in with the Firebase JS SDK and sends us its ID token; we
check the signature against Google's published certificates and the
audience/issuer against our Firebase project, then trust its claims. No
service-account secret is needed for this.
"""
from __future__ import annotations

import re
import threading
import time

import httpx
from jose import JWTError, jwt

from app.config import settings

_CERTS_URL = (
    "https://www.googleapis.com/robot/v1/metadata/x509/"
    "securetoken@system.gserviceaccount.com"
)
_lock = threading.Lock()
_certs: dict[str, str] = {}
_certs_expiry = 0.0


class FirebaseAuthError(Exception):
    pass


def _get_certs(force: bool = False) -> dict[str, str]:
    global _certs, _certs_expiry
    with _lock:
        if not force and _certs and time.time() < _certs_expiry:
            return _certs
        try:
            r = httpx.get(_CERTS_URL, timeout=10)
            r.raise_for_status()
        except httpx.HTTPError as e:
            if _certs:  # keep using the old set if Google is briefly unreachable
                return _certs
            raise FirebaseAuthError("Could not reach Google to verify sign-in") from e
        max_age = 3600
        m = re.search(r"max-age=(\d+)", r.headers.get("cache-control", ""))
        if m:
            max_age = int(m.group(1))
        _certs = r.json()
        _certs_expiry = time.time() + max_age
        return _certs


def verify_id_token(token: str) -> dict:
    """Return the token's claims, or raise FirebaseAuthError."""
    project = settings.firebase_project_id
    if not project:
        raise FirebaseAuthError("Google / mobile sign-in is not set up yet")
    try:
        header = jwt.get_unverified_header(token)
    except JWTError as e:
        raise FirebaseAuthError("Malformed sign-in token") from e
    if header.get("alg") != "RS256":
        raise FirebaseAuthError("Unexpected sign-in token")
    kid = header.get("kid", "")
    certs = _get_certs()
    if kid not in certs:
        certs = _get_certs(force=True)  # Google rotated its keys
    cert = certs.get(kid)
    if not cert:
        raise FirebaseAuthError("Unknown sign-in key")
    try:
        claims = jwt.decode(
            token,
            cert,
            algorithms=["RS256"],
            audience=project,
            issuer=f"https://securetoken.google.com/{project}",
            options={"verify_at_hash": False},
        )
    except JWTError as e:
        raise FirebaseAuthError("Sign-in expired or invalid, please try again") from e
    if not claims.get("sub"):
        raise FirebaseAuthError("Sign-in token has no user")
    return claims


def normalize_phone(raw: str | None) -> str | None:
    """+91XXXXXXXXXX for Indian numbers; other numbers kept in E.164."""
    if not raw:
        return None
    digits = re.sub(r"\D", "", raw)
    if len(digits) == 10:
        return "+91" + digits
    if len(digits) == 12 and digits.startswith("91"):
        return "+" + digits
    return ("+" + digits) if raw.strip().startswith("+") else raw.strip()

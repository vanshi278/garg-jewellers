"""Set a new owner password when the old one is lost.

Run it from any folder: backend/.venv/bin/python backend/reset_owner_password.py
It uses the database in backend/.env (the live shop) and signs out every device.
"""
import os
import sys
from getpass import getpass
from pathlib import Path

os.chdir(Path(__file__).resolve().parent)  # so backend/.env is found

from sqlalchemy import select  # noqa: E402

import app.models  # noqa: E402,F401
from app.core.security import hash_password  # noqa: E402
from app.database import SessionLocal  # noqa: E402
from app.models.user import Role, User  # noqa: E402

MIN_LENGTH = 10  # same rule as the Password page


def ask() -> str:
    print("Choose a new owner password. Nothing shows while you type; that is normal.")
    while True:
        new = getpass("New password: ")
        if len(new) < MIN_LENGTH:
            print(f"Too short: use at least {MIN_LENGTH} characters.\n")
        elif len(new.encode()) > 72:
            print("Too long: use 72 characters at most.\n")
        elif getpass("Type it again: ") != new:
            print("Those two didn't match. Try again.\n")
        else:
            return new


def main() -> None:
    with SessionLocal() as db:
        owner = db.scalar(select(User).where(User.role == Role.owner))
        if owner is None:
            sys.exit("No owner account found.")
        owner_id, email = owner.id, owner.email
    new = ask()  # no database connection is held open while waiting
    with SessionLocal() as db:
        owner = db.get(User, owner_id)
        owner.password_hash = hash_password(new)
        owner.token_version += 1
        db.commit()
    print(f"\nDone. Sign in with {email} and your new password.")


if __name__ == "__main__":
    try:
        main()
    except (KeyboardInterrupt, EOFError):
        sys.exit("\nCancelled. Nothing was changed.")

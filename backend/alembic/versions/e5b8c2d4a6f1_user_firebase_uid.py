"""users.firebase_uid for Google / mobile-OTP sign-in

Revision ID: e5b8c2d4a6f1
Revises: d7a3e9c1f4b2
Create Date: 2026-12-22
"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "e5b8c2d4a6f1"
down_revision: Union[str, None] = "d7a3e9c1f4b2"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    with op.batch_alter_table("users") as batch:
        batch.add_column(sa.Column("firebase_uid", sa.String(length=128), nullable=True))
        batch.create_index("ix_users_firebase_uid", ["firebase_uid"], unique=True)


def downgrade() -> None:
    with op.batch_alter_table("users") as batch:
        batch.drop_index("ix_users_firebase_uid")
        batch.drop_column("firebase_uid")

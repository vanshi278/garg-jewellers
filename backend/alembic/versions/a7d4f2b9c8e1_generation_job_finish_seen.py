"""generation_jobs.finish_seen: the metal colour the AI saw in the owner's photos

Revision ID: a7d4f2b9c8e1
Revises: f6c9d3e5b7a2
Create Date: 2026-12-28
"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "a7d4f2b9c8e1"
down_revision: Union[str, None] = "f6c9d3e5b7a2"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    with op.batch_alter_table("generation_jobs") as batch:
        batch.add_column(sa.Column("finish_seen", sa.String(30), nullable=True))


def downgrade() -> None:
    with op.batch_alter_table("generation_jobs") as batch:
        batch.drop_column("finish_seen")

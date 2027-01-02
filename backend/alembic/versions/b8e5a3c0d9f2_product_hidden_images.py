"""products.hidden_images: photos the owner keeps but doesn't show in the shop

Revision ID: b8e5a3c0d9f2
Revises: a7d4f2b9c8e1
Create Date: 2027-01-02
"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "b8e5a3c0d9f2"
down_revision: Union[str, None] = "a7d4f2b9c8e1"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    with op.batch_alter_table("products") as batch:
        batch.add_column(sa.Column("hidden_images", sa.JSON(), nullable=True))


def downgrade() -> None:
    with op.batch_alter_table("products") as batch:
        batch.drop_column("hidden_images")

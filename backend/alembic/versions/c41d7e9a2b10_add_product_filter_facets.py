"""add product filter facets (finish, audience, occasions, styles, stones, gift_for, bestseller)

Revision ID: c41d7e9a2b10
Revises: eef4b6aa7043
Create Date: 2026-12-17 12:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'c41d7e9a2b10'
down_revision: Union[str, None] = 'eef4b6aa7043'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

_LIST_COLS = ("audience", "occasions", "styles", "stones", "gift_for")


def upgrade() -> None:
    with op.batch_alter_table('products', schema=None) as batch_op:
        batch_op.add_column(sa.Column('finish', sa.String(length=30), nullable=True))
        for col in _LIST_COLS:
            batch_op.add_column(sa.Column(col, sa.JSON(), nullable=True))
        batch_op.add_column(
            sa.Column('is_bestseller', sa.Boolean(), nullable=False, server_default=sa.false())
        )
        batch_op.create_index('ix_products_finish', ['finish'], unique=False)
        batch_op.create_index('ix_products_is_bestseller', ['is_bestseller'], unique=False)

    # Backfill: empty tag lists, and a sensible finish for existing pieces.
    # It's a 925 silver store, so "silver" is the natural default; anything
    # named oxidised gets "oxidised". The owner can retag in /admin/products.
    for col in _LIST_COLS:
        op.execute(f"UPDATE products SET {col} = '[]' WHERE {col} IS NULL")
    op.execute(
        "UPDATE products SET finish = 'oxidised' "
        "WHERE finish IS NULL AND (LOWER(name) LIKE '%oxidis%' OR LOWER(name) LIKE '%oxidiz%')"
    )
    op.execute("UPDATE products SET finish = 'silver' WHERE finish IS NULL")


def downgrade() -> None:
    with op.batch_alter_table('products', schema=None) as batch_op:
        batch_op.drop_index('ix_products_is_bestseller')
        batch_op.drop_index('ix_products_finish')
        batch_op.drop_column('is_bestseller')
        for col in reversed(_LIST_COLS):
            batch_op.drop_column(col)
        batch_op.drop_column('finish')

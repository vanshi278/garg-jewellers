"""AI photoshoot: per-product prompting fields + monthly AI budget ledger

Revision ID: d7a3e9c1f4b2
Revises: c41d7e9a2b10
Create Date: 2026-12-18 12:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'd7a3e9c1f4b2'
down_revision: Union[str, None] = 'c41d7e9a2b10'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    with op.batch_alter_table('products', schema=None) as batch_op:
        batch_op.add_column(sa.Column('size_details', sa.JSON(), nullable=True))

    with op.batch_alter_table('generation_jobs', schema=None) as batch_op:
        batch_op.add_column(sa.Column('piece_description', sa.Text(), nullable=True))
        batch_op.add_column(sa.Column('piece_kind', sa.String(length=20), nullable=True))
        batch_op.add_column(sa.Column('size_answers', sa.JSON(), nullable=True))
        batch_op.add_column(sa.Column('last_error', sa.Text(), nullable=True))

    # Existing candidates predate source tracking (and the key never produced
    # real AI images in production), so mark them "unknown" rather than "ai".
    with op.batch_alter_table('generation_candidates', schema=None) as batch_op:
        batch_op.add_column(
            sa.Column('source', sa.String(length=12), nullable=False, server_default='unknown')
        )

    op.create_table(
        'ai_usage',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('kind', sa.String(length=20), nullable=False),
        sa.Column('cost_inr', sa.Numeric(precision=8, scale=2), nullable=False),
        sa.Column('job_id', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('ix_ai_usage_job_id', 'ai_usage', ['job_id'], unique=False)
    op.create_index('ix_ai_usage_created_at', 'ai_usage', ['created_at'], unique=False)

    op.create_table(
        'app_settings',
        sa.Column('key', sa.String(length=60), nullable=False),
        sa.Column('value', sa.Text(), nullable=False),
        sa.PrimaryKeyConstraint('key'),
    )


def downgrade() -> None:
    op.drop_table('app_settings')
    op.drop_index('ix_ai_usage_created_at', table_name='ai_usage')
    op.drop_index('ix_ai_usage_job_id', table_name='ai_usage')
    op.drop_table('ai_usage')
    with op.batch_alter_table('generation_candidates', schema=None) as batch_op:
        batch_op.drop_column('source')
    with op.batch_alter_table('generation_jobs', schema=None) as batch_op:
        batch_op.drop_column('last_error')
        batch_op.drop_column('size_answers')
        batch_op.drop_column('piece_kind')
        batch_op.drop_column('piece_description')
    with op.batch_alter_table('products', schema=None) as batch_op:
        batch_op.drop_column('size_details')

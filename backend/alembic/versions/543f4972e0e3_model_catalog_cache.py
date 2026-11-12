"""model catalog cache

Revision ID: 543f4972e0e3
Revises: 68bddf307d51
Create Date: 2026-11-12 00:41:34.704820
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

import app.db.types


revision: str = '543f4972e0e3'
down_revision: Union[str, None] = '68bddf307d51'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        'model_catalog',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('model_id', sa.String(length=200), nullable=False),
        sa.Column('owned_by', sa.String(length=80), nullable=False),
        sa.Column('is_combo', sa.Boolean(), nullable=False),
        sa.Column('context_length', sa.Integer(), nullable=True),
        sa.Column('max_completion_tokens', sa.Integer(), nullable=True),
        sa.Column('capabilities_json', sa.Text(), nullable=True),
        sa.Column('fetched_at', app.db.types.UTCDateTime(), nullable=False),
        sa.Column('created_at', app.db.types.UTCDateTime(), nullable=False),
        sa.Column('updated_at', app.db.types.UTCDateTime(), nullable=False),
        sa.PrimaryKeyConstraint('id', name=op.f('pk_model_catalog')),
        sa.UniqueConstraint('model_id', name=op.f('uq_model_catalog_model_id')),
    )
    with op.batch_alter_table('model_catalog', schema=None) as batch_op:
        batch_op.create_index(batch_op.f('ix_model_catalog_fetched_at'), ['fetched_at'], unique=False)
        batch_op.create_index(batch_op.f('ix_model_catalog_model_id'), ['model_id'], unique=False)
        batch_op.create_index(batch_op.f('ix_model_catalog_owned_by'), ['owned_by'], unique=False)


def downgrade() -> None:
    with op.batch_alter_table('model_catalog', schema=None) as batch_op:
        batch_op.drop_index(batch_op.f('ix_model_catalog_owned_by'))
        batch_op.drop_index(batch_op.f('ix_model_catalog_model_id'))
        batch_op.drop_index(batch_op.f('ix_model_catalog_fetched_at'))

    op.drop_table('model_catalog')

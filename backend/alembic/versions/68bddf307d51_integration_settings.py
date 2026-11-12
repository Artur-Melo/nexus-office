"""integration settings

Revision ID: 68bddf307d51
Revises: 02186767c054
Create Date: 2026-11-12 00:39:54.039594
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

import app.db.types


revision: str = '68bddf307d51'
down_revision: Union[str, None] = '02186767c054'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        'integration_settings',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('base_url', sa.String(length=300), nullable=False),
        sa.Column('allow_remote', sa.Boolean(), nullable=False),
        sa.Column('created_at', app.db.types.UTCDateTime(), nullable=False),
        sa.Column('updated_at', app.db.types.UTCDateTime(), nullable=False),
        sa.PrimaryKeyConstraint('id', name=op.f('pk_integration_settings')),
    )


def downgrade() -> None:
    op.drop_table('integration_settings')

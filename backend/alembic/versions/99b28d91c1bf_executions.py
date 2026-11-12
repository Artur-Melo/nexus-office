"""executions

Revision ID: 99b28d91c1bf
Revises: 543f4972e0e3
Create Date: 2026-11-12 00:42:43.941236
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

import app.db.types


revision: str = '99b28d91c1bf'
down_revision: Union[str, None] = '543f4972e0e3'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        'executions',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('agent_id', sa.Integer(), nullable=True),
        sa.Column('project_id', sa.Integer(), nullable=True),
        sa.Column('agent_name', sa.String(length=120), nullable=False),
        sa.Column('project_name', sa.String(length=120), nullable=True),
        sa.Column(
            'status',
            sa.Enum(
                'running',
                'succeeded',
                'failed',
                'timeout',
                name='execution_status',
                native_enum=False,
                length=20,
            ),
            nullable=False,
        ),
        sa.Column('model_requested', sa.String(length=200), nullable=False),
        sa.Column('model_resolved', sa.String(length=200), nullable=True),
        sa.Column('prompt', sa.Text(), nullable=False),
        sa.Column('response_text', sa.Text(), nullable=True),
        sa.Column('error_code', sa.String(length=60), nullable=True),
        sa.Column('error_message', sa.String(length=500), nullable=True),
        sa.Column('prompt_tokens', sa.Integer(), nullable=True),
        sa.Column('completion_tokens', sa.Integer(), nullable=True),
        sa.Column('total_tokens', sa.Integer(), nullable=True),
        sa.Column('latency_ms', sa.Integer(), nullable=True),
        sa.Column('started_at', app.db.types.UTCDateTime(), nullable=False),
        sa.Column('finished_at', app.db.types.UTCDateTime(), nullable=True),
        sa.Column('created_at', app.db.types.UTCDateTime(), nullable=False),
        sa.Column('updated_at', app.db.types.UTCDateTime(), nullable=False),
        sa.ForeignKeyConstraint(
            ['agent_id'],
            ['agents.id'],
            name=op.f('fk_executions_agent_id_agents'),
            ondelete='SET NULL',
        ),
        sa.ForeignKeyConstraint(
            ['project_id'],
            ['projects.id'],
            name=op.f('fk_executions_project_id_projects'),
            ondelete='SET NULL',
        ),
        sa.PrimaryKeyConstraint('id', name=op.f('pk_executions')),
    )
    op.create_index(op.f('ix_executions_status'), 'executions', ['status'], unique=False)
    op.create_index(
        'ix_executions_agent_created',
        'executions',
        ['agent_id', 'created_at'],
        unique=False,
    )


def downgrade() -> None:
    op.drop_index('ix_executions_agent_created', table_name='executions')
    op.drop_index(op.f('ix_executions_status'), table_name='executions')
    op.drop_table('executions')

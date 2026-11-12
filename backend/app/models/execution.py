"""Execuções reais de tarefas por agentes.

Uma execução nesta fase é uma entrada (prompt) e uma resposta. O modelo
solicitado e o modelo resolvido pelo 9Router são gravados separadamente, pois
um combo pode responder por meio de outro modelo.

`agent_name` e `project_name` são snapshots. Assim o histórico continua legível
mesmo se o agente ou o projeto forem excluídos depois.
"""

from __future__ import annotations

from datetime import datetime

from sqlalchemy import Enum, ForeignKey, Index, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base, TimestampMixin
from app.db.types import UTCDateTime
from app.models.enums import ExecutionStatus


class Execution(Base, TimestampMixin):
    __tablename__ = "executions"
    __table_args__ = (
        Index("ix_executions_agent_created", "agent_id", "created_at"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    agent_id: Mapped[int | None] = mapped_column(
        ForeignKey("agents.id", ondelete="SET NULL"),
        nullable=True,
    )
    project_id: Mapped[int | None] = mapped_column(
        ForeignKey("projects.id", ondelete="SET NULL"),
        nullable=True,
    )
    agent_name: Mapped[str] = mapped_column(String(120), nullable=False)
    project_name: Mapped[str | None] = mapped_column(String(120), nullable=True)
    status: Mapped[ExecutionStatus] = mapped_column(
        Enum(
            ExecutionStatus,
            native_enum=False,
            length=20,
            name="execution_status",
            values_callable=lambda enum_cls: [member.value for member in enum_cls],
        ),
        default=ExecutionStatus.RUNNING,
        nullable=False,
        index=True,
    )
    model_requested: Mapped[str] = mapped_column(String(200), nullable=False)
    model_resolved: Mapped[str | None] = mapped_column(String(200), nullable=True)
    prompt: Mapped[str] = mapped_column(Text, nullable=False)
    response_text: Mapped[str | None] = mapped_column(Text, nullable=True)
    error_code: Mapped[str | None] = mapped_column(String(60), nullable=True)
    error_message: Mapped[str | None] = mapped_column(String(500), nullable=True)
    prompt_tokens: Mapped[int | None] = mapped_column(Integer, nullable=True)
    completion_tokens: Mapped[int | None] = mapped_column(Integer, nullable=True)
    total_tokens: Mapped[int | None] = mapped_column(Integer, nullable=True)
    latency_ms: Mapped[int | None] = mapped_column(Integer, nullable=True)
    started_at: Mapped[datetime] = mapped_column(UTCDateTime, nullable=False)
    finished_at: Mapped[datetime | None] = mapped_column(UTCDateTime, nullable=True)

    def __repr__(self) -> str:  # pragma: no cover - depuração
        return f"Execution(id={self.id!r}, status={self.status!r})"

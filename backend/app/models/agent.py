"""Modelo de agente.

Nesta fase um agente é apenas uma configuração armazenada: nome, função,
descrição, modelo preferencial e status. Nada é executado.
"""

from __future__ import annotations

from sqlalchemy import Enum, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base, TimestampMixin
from app.models.enums import AgentStatus


class Agent(Base, TimestampMixin):
    __tablename__ = "agents"
    __table_args__ = (UniqueConstraint("name", name="uq_agents_name"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    role: Mapped[str] = mapped_column(String(80), nullable=False)
    description: Mapped[str] = mapped_column(Text, default="", nullable=False)
    preferred_model: Mapped[str] = mapped_column(String(120), default="", nullable=False)
    status: Mapped[AgentStatus] = mapped_column(
        Enum(
            AgentStatus,
            native_enum=False,
            length=20,
            name="agent_status",
            values_callable=lambda enum_cls: [member.value for member in enum_cls],
        ),
        default=AgentStatus.CONFIGURING,
        nullable=False,
        index=True,
    )

    def __repr__(self) -> str:  # pragma: no cover - depuração
        return f"Agent(id={self.id!r}, name={self.name!r}, status={self.status!r})"

"""Modelo de projeto."""

from __future__ import annotations

from sqlalchemy import Enum, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base, TimestampMixin
from app.models.enums import ProjectStatus


class Project(Base, TimestampMixin):
    __tablename__ = "projects"
    __table_args__ = (UniqueConstraint("name", name="uq_projects_name"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    description: Mapped[str] = mapped_column(Text, default="", nullable=False)
    status: Mapped[ProjectStatus] = mapped_column(
        Enum(
            ProjectStatus,
            native_enum=False,
            length=20,
            name="project_status",
            values_callable=lambda enum_cls: [member.value for member in enum_cls],
        ),
        default=ProjectStatus.PLANNING,
        nullable=False,
        index=True,
    )

    def __repr__(self) -> str:  # pragma: no cover - depuração
        return f"Project(id={self.id!r}, name={self.name!r}, status={self.status!r})"

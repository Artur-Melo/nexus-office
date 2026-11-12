"""Consultas de projetos.

Toda query usa parâmetros vinculados (SQLAlchemy Core/ORM), o que elimina
concatenação de SQL e, com isso, a superfície de SQL injection.
"""

from __future__ import annotations

from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.models.enums import ProjectStatus
from app.models.project import Project


class ProjectRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def list(self, status: ProjectStatus | None = None, search: str | None = None) -> list[Project]:
        stmt = select(Project).order_by(Project.updated_at.desc(), Project.id.desc())
        if status is not None:
            stmt = stmt.where(Project.status == status)
        if search and search.strip():
            term = f"%{search.strip().lower()}%"
            stmt = stmt.where(
                or_(
                    func.lower(Project.name).like(term),
                    func.lower(Project.description).like(term),
                )
            )
        return list(self.db.scalars(stmt).all())

    def get(self, project_id: int) -> Project | None:
        return self.db.get(Project, project_id)

    def find_by_name(self, name: str, exclude_id: int | None = None) -> Project | None:
        stmt = select(Project).where(func.lower(Project.name) == name.strip().lower())
        if exclude_id is not None:
            stmt = stmt.where(Project.id != exclude_id)
        return self.db.scalars(stmt).first()

    def add(self, project: Project) -> Project:
        self.db.add(project)
        self.db.flush()
        return project

    def remove(self, project: Project) -> None:
        self.db.delete(project)
        self.db.flush()

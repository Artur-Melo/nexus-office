"""Serviço de projetos.

Regras: nome único (sem diferenciar maiúsculas), datas automáticas, atividade
registrada na mesma transação da alteração.
"""

from __future__ import annotations

from sqlalchemy.exc import IntegrityError, SQLAlchemyError

from app.core.exceptions import ConflictError, NotFoundError
from app.models.enums import ProjectStatus
from app.models.project import Project
from app.repositories.activity import ActivityRepository
from app.repositories.projects import ProjectRepository
from app.schemas.project import ProjectCreate, ProjectUpdate
from sqlalchemy.orm import Session


class ProjectService:
    def __init__(self, db: Session) -> None:
        self.db = db
        self.projects = ProjectRepository(db)
        self.activity = ActivityRepository(db)

    def list_projects(
        self,
        status: ProjectStatus | None = None,
        search: str | None = None,
    ) -> list[Project]:
        return self.projects.list(status=status, search=search)

    def get_project(self, project_id: int) -> Project:
        project = self.projects.get(project_id)
        if project is None:
            raise NotFoundError("Projeto não encontrado.")
        return project

    def create_project(self, payload: ProjectCreate) -> Project:
        self._ensure_unique_name(payload.name)
        project = Project(
            name=payload.name,
            description=payload.description,
            status=payload.status,
        )
        self.projects.add(project)
        self.activity.add(
            kind="project.created",
            entity_type="project",
            entity_id=project.id,
            message=f'Projeto "{project.name}" criado.',
        )
        self._commit()
        self.db.refresh(project)
        return project

    def update_project(self, project_id: int, payload: ProjectUpdate) -> Project:
        project = self.get_project(project_id)
        changes = payload.model_dump(exclude_unset=True)
        if "name" in changes:
            self._ensure_unique_name(str(changes["name"]), exclude_id=project.id)
        for field, value in changes.items():
            setattr(project, field, value)
        self.activity.add(
            kind="project.updated",
            entity_type="project",
            entity_id=project.id,
            message=f'Projeto "{project.name}" atualizado.',
        )
        self._commit()
        self.db.refresh(project)
        return project

    def delete_project(self, project_id: int) -> None:
        project = self.get_project(project_id)
        name = project.name
        event_id = project.id
        self.projects.remove(project)
        self.activity.add(
            kind="project.deleted",
            entity_type="project",
            entity_id=event_id,
            message=f'Projeto "{name}" excluído.',
        )
        self._commit()

    def _ensure_unique_name(self, name: str, exclude_id: int | None = None) -> None:
        existing = self.projects.find_by_name(name, exclude_id=exclude_id)
        if existing is not None:
            raise ConflictError("Já existe um projeto com esse nome.")

    def _commit(self) -> None:
        try:
            self.db.commit()
        except IntegrityError as exc:
            self.db.rollback()
            raise ConflictError("Já existe um projeto com esse nome.") from exc
        except SQLAlchemyError:
            self.db.rollback()
            raise

"""Endpoints de projetos."""

from __future__ import annotations

from fastapi import APIRouter, Depends, Path, Query, Response, status
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models.enums import ProjectStatus
from app.schemas.project import ProjectCreate, ProjectRead, ProjectUpdate
from app.services.projects import ProjectService

router = APIRouter(prefix="/projects", tags=["projetos"])


@router.get("", response_model=list[ProjectRead], summary="Listar projetos")
def list_projects(
    status_filter: ProjectStatus | None = Query(default=None, alias="status"),
    q: str | None = Query(default=None, max_length=120, description="Busca por nome ou descrição"),
    db: Session = Depends(get_db),
) -> list[ProjectRead]:
    return ProjectService(db).list_projects(status=status_filter, search=q)  # type: ignore[return-value]


@router.post("", response_model=ProjectRead, status_code=status.HTTP_201_CREATED, summary="Criar projeto")
def create_project(payload: ProjectCreate, db: Session = Depends(get_db)) -> ProjectRead:
    return ProjectService(db).create_project(payload)  # type: ignore[return-value]


@router.get("/{project_id}", response_model=ProjectRead, summary="Obter projeto")
def get_project(project_id: int = Path(gt=0), db: Session = Depends(get_db)) -> ProjectRead:
    return ProjectService(db).get_project(project_id)  # type: ignore[return-value]


@router.patch("/{project_id}", response_model=ProjectRead, summary="Atualizar projeto")
def update_project(
    payload: ProjectUpdate,
    project_id: int = Path(gt=0),
    db: Session = Depends(get_db),
) -> ProjectRead:
    return ProjectService(db).update_project(project_id, payload)  # type: ignore[return-value]


@router.delete(
    "/{project_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Excluir projeto",
)
def delete_project(project_id: int = Path(gt=0), db: Session = Depends(get_db)) -> Response:
    ProjectService(db).delete_project(project_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)

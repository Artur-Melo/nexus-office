"""Endpoints de agentes.

Um agente aqui é somente configuração persistida. Não há execução.
"""

from __future__ import annotations

from fastapi import APIRouter, Depends, Path, Query, Response, status
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models.enums import AgentStatus
from app.schemas.agent import AgentCreate, AgentRead, AgentUpdate
from app.services.agents import AgentService

router = APIRouter(prefix="/agents", tags=["agentes"])


@router.get("", response_model=list[AgentRead], summary="Listar agentes")
def list_agents(
    status_filter: AgentStatus | None = Query(default=None, alias="status"),
    q: str | None = Query(default=None, max_length=120, description="Busca por nome, função ou descrição"),
    db: Session = Depends(get_db),
) -> list[AgentRead]:
    return AgentService(db).list_agents(status=status_filter, search=q)  # type: ignore[return-value]


@router.post("", response_model=AgentRead, status_code=status.HTTP_201_CREATED, summary="Criar agente")
def create_agent(payload: AgentCreate, db: Session = Depends(get_db)) -> AgentRead:
    return AgentService(db).create_agent(payload)  # type: ignore[return-value]


@router.get("/{agent_id}", response_model=AgentRead, summary="Obter agente")
def get_agent(agent_id: int = Path(gt=0), db: Session = Depends(get_db)) -> AgentRead:
    return AgentService(db).get_agent(agent_id)  # type: ignore[return-value]


@router.patch("/{agent_id}", response_model=AgentRead, summary="Atualizar agente")
def update_agent(
    payload: AgentUpdate,
    agent_id: int = Path(gt=0),
    db: Session = Depends(get_db),
) -> AgentRead:
    return AgentService(db).update_agent(agent_id, payload)  # type: ignore[return-value]


@router.delete(
    "/{agent_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Excluir agente",
)
def delete_agent(agent_id: int = Path(gt=0), db: Session = Depends(get_db)) -> Response:
    AgentService(db).delete_agent(agent_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)

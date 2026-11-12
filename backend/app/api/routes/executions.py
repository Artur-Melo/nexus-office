"""Endpoints de execução de tarefas e histórico."""

from __future__ import annotations

from fastapi import APIRouter, Depends, Path, Query, status
from sqlalchemy.orm import Session

from app.api.deps import get_ninerouter_client
from app.db.session import get_db
from app.models.enums import ExecutionStatus
from app.schemas.execution import ExecutionCreate, ExecutionRead
from app.services.executions import ExecutionService
from app.services.ninerouter import NineRouterClient

router = APIRouter(prefix="/executions", tags=["execuções"])


@router.post(
    "",
    response_model=ExecutionRead,
    status_code=status.HTTP_201_CREATED,
    summary="Executar tarefa com um agente",
)
def create_execution(
    payload: ExecutionCreate,
    db: Session = Depends(get_db),
    client: NineRouterClient = Depends(get_ninerouter_client),
) -> ExecutionRead:
    return ExecutionService(db, client).run(payload)  # type: ignore[return-value]


@router.get("", response_model=list[ExecutionRead], summary="Listar execuções")
def list_executions(
    agent_id: int | None = Query(default=None, gt=0),
    status_filter: ExecutionStatus | None = Query(default=None, alias="status"),
    limit: int = Query(default=50, ge=1, le=200),
    db: Session = Depends(get_db),
) -> list[ExecutionRead]:
    return ExecutionService(db).list(  # type: ignore[return-value]
        agent_id=agent_id,
        status=status_filter,
        limit=limit,
    )


@router.get("/{execution_id}", response_model=ExecutionRead, summary="Obter execução")
def get_execution(
    execution_id: int = Path(gt=0),
    db: Session = Depends(get_db),
) -> ExecutionRead:
    return ExecutionService(db).get(execution_id)  # type: ignore[return-value]

"""Execução síncrona de uma tarefa por vez.

Fluxo:
1. valida agente/projeto e resolve o modelo;
2. persiste a execução como `running` **antes** da chamada externa;
3. chama o 9Router uma única vez;
4. atualiza a execução com resposta, uso, latência ou erro sanitizado.

Não há fila, retry automático, streaming ou fallback próprio. O fallback de
modelos é responsabilidade exclusiva do 9Router.
"""

from __future__ import annotations

import logging
import time

from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.core.exceptions import NotFoundError, ValidationError
from app.db.base import utc_now
from app.models.enums import ExecutionStatus
from app.models.execution import Execution
from app.repositories.activity import ActivityRepository
from app.repositories.agents import AgentRepository
from app.repositories.executions import ExecutionRepository
from app.repositories.projects import ProjectRepository
from app.schemas.execution import ExecutionCreate
from app.services.ninerouter import (
    ChatCompletion,
    NineRouterClient,
    NineRouterError,
    NineRouterTimeout,
)

logger = logging.getLogger(__name__)

ACTIVITY_KIND = {
    ExecutionStatus.SUCCEEDED: "execution.succeeded",
    ExecutionStatus.FAILED: "execution.failed",
    ExecutionStatus.TIMEOUT: "execution.timeout",
}


class ExecutionService:
    def __init__(self, db: Session, client: NineRouterClient | None = None) -> None:
        self.db = db
        self.client = client
        self.executions = ExecutionRepository(db)
        self.agents = AgentRepository(db)
        self.projects = ProjectRepository(db)
        self.activity = ActivityRepository(db)

    def run(self, payload: ExecutionCreate) -> Execution:
        agent = self.agents.get(payload.agent_id)
        if agent is None:
            raise NotFoundError("Agente não encontrado.")

        project = None
        if payload.project_id is not None:
            project = self.projects.get(payload.project_id)
            if project is None:
                raise NotFoundError("Projeto não encontrado.")

        model = (payload.model or agent.preferred_model).strip()
        if not model:
            raise ValidationError(
                "Selecione um modelo para executar a tarefa. "
                "O agente não possui modelo preferencial definido."
            )

        execution = Execution(
            agent_id=agent.id,
            project_id=project.id if project else None,
            agent_name=agent.name,
            project_name=project.name if project else None,
            status=ExecutionStatus.RUNNING,
            model_requested=model,
            prompt=payload.prompt,
            started_at=utc_now(),
        )
        self.executions.add(execution)
        self.db.commit()
        self.db.refresh(execution)

        started = time.perf_counter()
        if self.client is None:  # pragma: no cover - proteção de configuração
            raise RuntimeError("Cliente do 9Router não configurado para executar tarefas.")
        try:
            completion = self.client.chat_completion(model, payload.prompt)
        except NineRouterTimeout as exc:
            return self._finish(
                execution,
                status=ExecutionStatus.TIMEOUT,
                latency_ms=self._elapsed_ms(started),
                error_code=exc.code,
                error_message=exc.message,
            )
        except NineRouterError as exc:
            return self._finish(
                execution,
                status=ExecutionStatus.FAILED,
                latency_ms=self._elapsed_ms(started),
                error_code=exc.code,
                error_message=exc.message,
            )
        except Exception:
            logger.exception("Falha inesperada ao executar a tarefa #%s", execution.id)
            return self._finish(
                execution,
                status=ExecutionStatus.FAILED,
                latency_ms=self._elapsed_ms(started),
                error_code="unexpected_error",
                error_message="Falha inesperada ao executar a tarefa.",
            )

        return self._finish(
            execution,
            status=ExecutionStatus.SUCCEEDED,
            latency_ms=self._elapsed_ms(started),
            completion=completion,
        )

    def get(self, execution_id: int) -> Execution:
        execution = self.executions.get(execution_id)
        if execution is None:
            raise NotFoundError("Execução não encontrada.")
        return execution

    def list(
        self,
        agent_id: int | None = None,
        status: ExecutionStatus | None = None,
        limit: int = 50,
    ) -> list[Execution]:
        return self.executions.list(agent_id=agent_id, status=status, limit=limit)

    # ------------------------------------------------------------------

    def _finish(
        self,
        execution: Execution,
        *,
        status: ExecutionStatus,
        latency_ms: int,
        completion: ChatCompletion | None = None,
        error_code: str | None = None,
        error_message: str | None = None,
    ) -> Execution:
        execution.status = status
        execution.latency_ms = latency_ms
        execution.finished_at = utc_now()

        if completion is not None:
            execution.model_resolved = completion.model
            execution.response_text = completion.content
            execution.prompt_tokens = completion.prompt_tokens
            execution.completion_tokens = completion.completion_tokens
            execution.total_tokens = completion.total_tokens
        else:
            execution.error_code = error_code
            execution.error_message = self._sanitize_message(error_message)

        self.activity.add(
            kind=ACTIVITY_KIND[status],
            entity_type="execution",
            entity_id=execution.id,
            message=self._activity_message(execution, status),
        )

        try:
            self.db.commit()
        except SQLAlchemyError:
            self.db.rollback()
            logger.exception("Falha ao persistir o resultado da execução #%s", execution.id)
            raise
        self.db.refresh(execution)
        return execution

    @staticmethod
    def _elapsed_ms(started: float) -> int:
        return int((time.perf_counter() - started) * 1000)

    @staticmethod
    def _sanitize_message(message: str | None) -> str | None:
        if not message:
            return None
        cleaned = " ".join(message.split())
        return cleaned[:500]

    @staticmethod
    def _activity_message(execution: Execution, status: ExecutionStatus) -> str:
        model = execution.model_resolved or execution.model_requested
        if status == ExecutionStatus.SUCCEEDED:
            text = f'Execução #{execution.id} concluída por "{execution.agent_name}" com {model}.'
        elif status == ExecutionStatus.TIMEOUT:
            text = f'Execução #{execution.id} de "{execution.agent_name}" excedeu o tempo limite.'
        else:
            text = f'Execução #{execution.id} de "{execution.agent_name}" falhou.'
        return text[:300]

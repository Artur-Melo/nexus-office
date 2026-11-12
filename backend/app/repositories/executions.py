"""Consultas de execuções reais."""

from __future__ import annotations

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.enums import ExecutionStatus
from app.models.execution import Execution


class ExecutionRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def add(self, execution: Execution) -> Execution:
        self.db.add(execution)
        self.db.flush()
        return execution

    def get(self, execution_id: int) -> Execution | None:
        return self.db.get(Execution, execution_id)

    def list(
        self,
        agent_id: int | None = None,
        status: ExecutionStatus | None = None,
        limit: int = 50,
    ) -> list[Execution]:
        stmt = (
            select(Execution)
            .order_by(Execution.created_at.desc(), Execution.id.desc())
            .limit(limit)
        )
        if agent_id is not None:
            stmt = stmt.where(Execution.agent_id == agent_id)
        if status is not None:
            stmt = stmt.where(Execution.status == status)
        return list(self.db.scalars(stmt).all())

    def recent(self, limit: int = 5) -> list[Execution]:
        return self.list(limit=limit)

    def counts_by_status(self) -> dict[ExecutionStatus, int]:
        rows = self.db.execute(
            select(Execution.status, func.count(Execution.id)).group_by(Execution.status)
        ).all()
        return {status: count for status, count in rows}

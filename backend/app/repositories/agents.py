"""Consultas de agentes."""

from __future__ import annotations

from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.models.agent import Agent
from app.models.enums import AgentStatus


class AgentRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def list(self, status: AgentStatus | None = None, search: str | None = None) -> list[Agent]:
        stmt = select(Agent).order_by(Agent.updated_at.desc(), Agent.id.desc())
        if status is not None:
            stmt = stmt.where(Agent.status == status)
        if search and search.strip():
            term = f"%{search.strip().lower()}%"
            stmt = stmt.where(
                or_(
                    func.lower(Agent.name).like(term),
                    func.lower(Agent.role).like(term),
                    func.lower(Agent.description).like(term),
                )
            )
        return list(self.db.scalars(stmt).all())

    def get(self, agent_id: int) -> Agent | None:
        return self.db.get(Agent, agent_id)

    def find_by_name(self, name: str, exclude_id: int | None = None) -> Agent | None:
        stmt = select(Agent).where(func.lower(Agent.name) == name.strip().lower())
        if exclude_id is not None:
            stmt = stmt.where(Agent.id != exclude_id)
        return self.db.scalars(stmt).first()

    def add(self, agent: Agent) -> Agent:
        self.db.add(agent)
        self.db.flush()
        return agent

    def remove(self, agent: Agent) -> None:
        self.db.delete(agent)
        self.db.flush()

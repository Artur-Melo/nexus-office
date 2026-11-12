"""Serviço de agentes.

Nesta fase, "agente" é apenas uma configuração persistida. O serviço não
executa nada, não chama modelos e não simula atividade.
"""

from __future__ import annotations

from sqlalchemy.exc import IntegrityError, SQLAlchemyError
from sqlalchemy.orm import Session

from app.core.exceptions import ConflictError, NotFoundError
from app.models.agent import Agent
from app.models.enums import AgentStatus
from app.repositories.activity import ActivityRepository
from app.repositories.agents import AgentRepository
from app.schemas.agent import AgentCreate, AgentUpdate


class AgentService:
    def __init__(self, db: Session) -> None:
        self.db = db
        self.agents = AgentRepository(db)
        self.activity = ActivityRepository(db)

    def list_agents(
        self,
        status: AgentStatus | None = None,
        search: str | None = None,
    ) -> list[Agent]:
        return self.agents.list(status=status, search=search)

    def get_agent(self, agent_id: int) -> Agent:
        agent = self.agents.get(agent_id)
        if agent is None:
            raise NotFoundError("Agente não encontrado.")
        return agent

    def create_agent(self, payload: AgentCreate) -> Agent:
        self._ensure_unique_name(payload.name)
        agent = Agent(
            name=payload.name,
            role=payload.role,
            description=payload.description,
            preferred_model=payload.preferred_model,
            status=payload.status,
        )
        self.agents.add(agent)
        self.activity.add(
            kind="agent.created",
            entity_type="agent",
            entity_id=agent.id,
            message=f'Agente "{agent.name}" adicionado ao quadro.',
        )
        self._commit()
        self.db.refresh(agent)
        return agent

    def update_agent(self, agent_id: int, payload: AgentUpdate) -> Agent:
        agent = self.get_agent(agent_id)
        changes = payload.model_dump(exclude_unset=True)
        if "name" in changes:
            self._ensure_unique_name(str(changes["name"]), exclude_id=agent.id)
        for field, value in changes.items():
            setattr(agent, field, value)
        self.activity.add(
            kind="agent.updated",
            entity_type="agent",
            entity_id=agent.id,
            message=f'Agente "{agent.name}" atualizado.',
        )
        self._commit()
        self.db.refresh(agent)
        return agent

    def delete_agent(self, agent_id: int) -> None:
        agent = self.get_agent(agent_id)
        name = agent.name
        event_id = agent.id
        self.agents.remove(agent)
        self.activity.add(
            kind="agent.deleted",
            entity_type="agent",
            entity_id=event_id,
            message=f'Agente "{name}" removido do quadro.',
        )
        self._commit()

    def _ensure_unique_name(self, name: str, exclude_id: int | None = None) -> None:
        existing = self.agents.find_by_name(name, exclude_id=exclude_id)
        if existing is not None:
            raise ConflictError("Já existe um agente com esse nome.")

    def _commit(self) -> None:
        try:
            self.db.commit()
        except IntegrityError as exc:
            self.db.rollback()
            raise ConflictError("Já existe um agente com esse nome.") from exc
        except SQLAlchemyError:
            self.db.rollback()
            raise

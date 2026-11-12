"""Serviço do painel HQ: agrega contadores e atividade real."""

from __future__ import annotations

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.agent import Agent
from app.models.enums import AgentStatus, ProjectStatus
from app.models.project import Project
from app.repositories.activity import ActivityRepository
from app.schemas.hq import AgentSummary, HqSummary, ProjectSummary


class HqService:
    RECENT_ACTIVITY_LIMIT = 8

    def __init__(self, db: Session) -> None:
        self.db = db
        self.activity = ActivityRepository(db)

    def summary(self) -> HqSummary:
        agent_counts = {
            status: count
            for status, count in self.db.execute(
                select(Agent.status, func.count(Agent.id)).group_by(Agent.status)
            ).all()
        }
        project_counts = {
            status: count
            for status, count in self.db.execute(
                select(Project.status, func.count(Project.id)).group_by(Project.status)
            ).all()
        }

        agents = AgentSummary(
            total=sum(agent_counts.values()),
            active=agent_counts.get(AgentStatus.ACTIVE, 0),
            paused=agent_counts.get(AgentStatus.PAUSED, 0),
            configuring=agent_counts.get(AgentStatus.CONFIGURING, 0),
        )
        projects = ProjectSummary(
            total=sum(project_counts.values()),
            active=project_counts.get(ProjectStatus.ACTIVE, 0),
            completed=project_counts.get(ProjectStatus.COMPLETED, 0),
        )

        return HqSummary(
            agents=agents,
            projects=projects,
            recent_activity=self.activity.recent(limit=self.RECENT_ACTIVITY_LIMIT),  # type: ignore[arg-type]
        )

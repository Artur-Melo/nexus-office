"""Contratos do painel do Nexus HQ.

Todos os números vêm do banco. Quando não há registros, os contadores são
zero e a atividade recente é uma lista vazia — nunca dados inventados.
"""

from __future__ import annotations

from datetime import datetime

from pydantic import BaseModel, ConfigDict


class AgentSummary(BaseModel):
    total: int
    active: int
    paused: int
    configuring: int


class ProjectSummary(BaseModel):
    total: int
    active: int
    completed: int


class ActivityRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    kind: str
    entity_type: str
    entity_id: int | None
    message: str
    created_at: datetime


class HqSummary(BaseModel):
    agents: AgentSummary
    projects: ProjectSummary
    recent_activity: list[ActivityRead]

"""Contratos do painel do Nexus HQ.

Todos os números vêm do banco. Quando não há registros, os contadores são
zero e as listas recentes ficam vazias — nunca dados inventados.
"""

from __future__ import annotations

from datetime import datetime

from pydantic import BaseModel, ConfigDict

from app.models.enums import ExecutionStatus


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


class ExecutionSummary(BaseModel):
    total: int
    succeeded: int
    failed: int
    timeout: int


class ExecutionBrief(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    agent_name: str
    status: ExecutionStatus
    model_requested: str
    model_resolved: str | None
    created_at: datetime


class HqSummary(BaseModel):
    agents: AgentSummary
    projects: ProjectSummary
    executions: ExecutionSummary
    recent_activity: list[ActivityRead]
    recent_executions: list[ExecutionBrief]

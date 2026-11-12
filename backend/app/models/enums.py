"""Enums de domínio.

São `str, Enum` para serializar como texto legível na API e no banco, sem
depender de tipos nativos (SQLite não possui ENUM). A validação acontece em
duas camadas: Pydantic (entrada) e constraint no banco (integridade).
"""

from __future__ import annotations

from enum import Enum


class ProjectStatus(str, Enum):
    PLANNING = "planning"
    ACTIVE = "active"
    ON_HOLD = "on_hold"
    COMPLETED = "completed"


class AgentStatus(str, Enum):
    ACTIVE = "active"
    PAUSED = "paused"
    CONFIGURING = "configuring"


class ExecutionStatus(str, Enum):
    RUNNING = "running"
    SUCCEEDED = "succeeded"
    FAILED = "failed"
    TIMEOUT = "timeout"

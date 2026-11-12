"""Modelos SQLAlchemy.

Importar todos aqui garante que o metadado esteja completo para o Alembic.
"""

from app.models.activity import ActivityEvent
from app.models.agent import Agent
from app.models.catalog import ModelCatalogEntry
from app.models.enums import AgentStatus, ExecutionStatus, ProjectStatus
from app.models.execution import Execution
from app.models.integration import IntegrationSettings
from app.models.project import Project

__all__ = [
    "ActivityEvent",
    "Agent",
    "AgentStatus",
    "Execution",
    "ExecutionStatus",
    "IntegrationSettings",
    "ModelCatalogEntry",
    "Project",
    "ProjectStatus",
]

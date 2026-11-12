"""Execução programática das migrações Alembic.

Decisão: a estrutura do banco é criada/atualizada no startup da API. Isso
atende ao requisito de "criação automática" sem abrir mão de migrações
versionadas nem usar `create_all` em produção.
"""

from __future__ import annotations

import logging

from alembic import command
from alembic.config import Config

from app.core.config import BACKEND_ROOT, get_settings

logger = logging.getLogger(__name__)


def build_alembic_config(database_url: str | None = None) -> Config:
    config = Config()
    config.set_main_option("script_location", str(BACKEND_ROOT / "alembic"))
    config.set_main_option("sqlalchemy.url", database_url or get_settings().database_url)
    return config


def upgrade_to_head(database_url: str | None = None) -> None:
    """Aplica todas as migrações pendentes."""
    get_settings().data_dir.mkdir(parents=True, exist_ok=True)
    logger.info("Aplicando migrações do banco...")
    command.upgrade(build_alembic_config(database_url), "head")
    logger.info("Banco atualizado.")

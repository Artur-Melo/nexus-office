"""Teste de migrações: um banco vazio recebe o esquema versionado."""

from __future__ import annotations

from pathlib import Path

from sqlalchemy import create_engine, inspect, text

from alembic.script import ScriptDirectory

from app.db.migrations import build_alembic_config, upgrade_to_head


def test_upgrade_creates_versioned_schema(tmp_path: Path) -> None:
    db_path = tmp_path / "nexus-test.db"
    url = f"sqlite:///{db_path.as_posix()}"

    upgrade_to_head(url)

    engine = create_engine(url)
    try:
        inspector = inspect(engine)
        tables = set(inspector.get_table_names())
        assert {
            "projects",
            "agents",
            "activity_events",
            "integration_settings",
            "model_catalog",
            "executions",
            "alembic_version",
        } <= tables

        with engine.connect() as connection:
            revision = connection.execute(text("select version_num from alembic_version")).scalar_one()
        head = ScriptDirectory.from_config(build_alembic_config(url)).get_current_head()
        assert revision == head
    finally:
        engine.dispose()

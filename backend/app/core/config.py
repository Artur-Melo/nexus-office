"""Configuração central da aplicação.

Decisão: configuração por variáveis de ambiente, lida uma única vez e
imutável em tempo de execução. Valores padrão são seguros para uso local
(bind em loopback, banco em `data/`, sem credenciais).
"""

from __future__ import annotations

import os
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path

from dotenv import load_dotenv

# Raiz do repositório: backend/app/core/config.py -> parents[3] = nexus-office
PROJECT_ROOT = Path(__file__).resolve().parents[3]
BACKEND_ROOT = Path(__file__).resolve().parents[2]
DATA_DIR = PROJECT_ROOT / "data"

# Carrega .env sem sobrescrever variáveis já definidas no ambiente.
load_dotenv(PROJECT_ROOT / ".env", override=False)
load_dotenv(BACKEND_ROOT / ".env", override=False)


def _split_origins(raw: str) -> tuple[str, ...]:
    return tuple(origin.strip() for origin in raw.split(",") if origin.strip())

def _as_bool(raw: str, default: bool = False) -> bool:
    value = raw.strip().lower()
    if value in {"1", "true", "yes", "on"}:
        return True
    if value in {"0", "false", "no", "off"}:
        return False
    return default


def _timeout_seconds(raw: str) -> float:
    try:
        value = float(raw)
    except (TypeError, ValueError):
        return 120.0
    return min(300.0, max(1.0, value))


def _resolve_sqlite_url(raw: str) -> str:
    """Converte caminhos SQLite relativos em absolutos, ancorados no projeto.

    Sem isso, o banco seria criado no diretório de trabalho corrente, que varia
    conforme o comando executado (backend/, raiz do repo, IDE...).
    """
    prefix = "sqlite:///"
    if not raw.startswith(prefix):
        return raw
    path_part = raw[len(prefix) :]
    if path_part == ":memory:" or path_part.startswith("/"):
        return raw
    candidate = Path(path_part)
    if candidate.is_absolute():
        return raw
    return f"{prefix}{(PROJECT_ROOT / candidate).as_posix()}"


@dataclass(frozen=True)
class Settings:
    """Configuração imutável da API."""

    app_name: str
    version: str
    environment: str
    host: str
    port: int
    log_level: str
    cors_origins: tuple[str, ...]
    demo_mode: bool
    database_url: str
    data_dir: Path
    ninerouter_base_url: str
    ninerouter_timeout_seconds: float
    ninerouter_allow_remote: bool
    keyring_enabled: bool

    @property
    def is_development(self) -> bool:
        return self.environment == "development"


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    raw_url = os.getenv("NEXUS_DATABASE_URL") or f"sqlite:///{(DATA_DIR / 'nexus.db').as_posix()}"
    return Settings(
        app_name=os.getenv("NEXUS_APP_NAME", "Nexus Office API"),
        version=os.getenv("NEXUS_VERSION", "0.3.0"),
        environment=os.getenv("NEXUS_ENV", "development"),
        host=os.getenv("NEXUS_HOST", "127.0.0.1"),
        port=int(os.getenv("NEXUS_PORT", "8000")),
        log_level=os.getenv("NEXUS_LOG_LEVEL", "info"),
        cors_origins=_split_origins(
            os.getenv(
                "NEXUS_CORS_ORIGINS",
                "http://localhost:5173,http://127.0.0.1:5173",
            )
        ),
        demo_mode=_as_bool(os.getenv("NEXUS_DEMO_MODE", "false")),
        database_url=_resolve_sqlite_url(raw_url),
        data_dir=DATA_DIR,
        ninerouter_base_url=os.getenv("NINEROUTER_BASE_URL", "http://127.0.0.1:20128/v1"),
        ninerouter_timeout_seconds=_timeout_seconds(
            os.getenv("NINEROUTER_TIMEOUT_SECONDS", "120")
        ),
        ninerouter_allow_remote=_as_bool(
            os.getenv("NINEROUTER_ALLOW_REMOTE", "false"),
            default=False,
        ),
        keyring_enabled=_as_bool(os.getenv("NEXUS_KEYRING_ENABLED", "true"), default=True),
    )

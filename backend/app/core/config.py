"""Configuração central da aplicação.

Decisão: configuração por variáveis de ambiente, lida uma única vez e
imutável em tempo de execução. Valores padrão são seguros para uso local
(bind em loopback, sem credenciais).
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

# Carrega .env sem sobrescrever variáveis já definidas no ambiente.
load_dotenv(PROJECT_ROOT / ".env", override=False)
load_dotenv(BACKEND_ROOT / ".env", override=False)


def _split_origins(raw: str) -> tuple[str, ...]:
    return tuple(origin.strip() for origin in raw.split(",") if origin.strip())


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

    @property
    def is_development(self) -> bool:
        return self.environment == "development"


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings(
        app_name=os.getenv("NEXUS_APP_NAME", "Nexus Office API"),
        version=os.getenv("NEXUS_VERSION", "0.1.0"),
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
        # Fase 1 sempre demonstrativa: nenhum dado real é servido.
        demo_mode=os.getenv("NEXUS_DEMO_MODE", "true").lower() in {"1", "true", "yes"},
    )

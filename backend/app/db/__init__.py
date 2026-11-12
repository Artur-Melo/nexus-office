"""Camada de infraestrutura de banco de dados.

Organização:
- `base.py`     — Base declarativa, convenções e timestamps
- `session.py`  — engine, sessão e dependência do FastAPI
- `types.py`    — tipos customizados (datetime em UTC)
- `migrations.py` — execução programática das migrações Alembic

As consultas SQL ficam nos repositórios (`app/repositories`). Serviços não
conhecem SQL e a API não conhece o banco.
"""

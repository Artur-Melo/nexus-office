"""Contratos de execução de tarefas."""

from __future__ import annotations

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.models.enums import ExecutionStatus


class ExecutionCreate(BaseModel):
    agent_id: int = Field(gt=0)
    project_id: int | None = Field(default=None, gt=0)
    prompt: str = Field(min_length=1, max_length=8000)
    model: str | None = Field(default=None, max_length=200)

    @field_validator("prompt")
    @classmethod
    def _strip_prompt(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Escreva a tarefa que o agente deve executar.")
        return cleaned

    @field_validator("model")
    @classmethod
    def _strip_model(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        return cleaned or None


class ExecutionRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    agent_id: int | None
    project_id: int | None
    agent_name: str
    project_name: str | None
    status: ExecutionStatus
    model_requested: str
    model_resolved: str | None
    prompt: str
    response_text: str | None
    error_code: str | None
    error_message: str | None
    prompt_tokens: int | None
    completion_tokens: int | None
    total_tokens: int | None
    latency_ms: int | None
    started_at: datetime
    finished_at: datetime | None
    created_at: datetime
    updated_at: datetime

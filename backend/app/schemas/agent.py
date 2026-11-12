"""Contratos de entrada e saída de agentes."""

from __future__ import annotations

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from app.models.enums import AgentStatus


class AgentCreate(BaseModel):
    name: str = Field(min_length=1, max_length=120, examples=["Ana"])
    role: str = Field(min_length=1, max_length=80, examples=["Analista"])
    description: str = Field(default="", max_length=2000)
    preferred_model: str = Field(default="", max_length=120, examples=["ollama/llama3"])
    status: AgentStatus = AgentStatus.CONFIGURING

    @field_validator("name", "role")
    @classmethod
    def _strip_required(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Este campo é obrigatório.")
        return cleaned

    @field_validator("description", "preferred_model")
    @classmethod
    def _strip_optional(cls, value: str) -> str:
        return value.strip()


class AgentUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=120)
    role: str | None = Field(default=None, min_length=1, max_length=80)
    description: str | None = Field(default=None, max_length=2000)
    preferred_model: str | None = Field(default=None, max_length=120)
    status: AgentStatus | None = None

    @field_validator("name", "role")
    @classmethod
    def _strip_required(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Este campo é obrigatório.")
        return cleaned

    @field_validator("description", "preferred_model")
    @classmethod
    def _strip_optional(cls, value: str | None) -> str | None:
        return value.strip() if value is not None else None

    @model_validator(mode="after")
    def _require_changes(self) -> "AgentUpdate":
        provided = self.model_fields_set
        if not provided:
            raise ValueError("Informe ao menos um campo para atualizar.")
        for field in ("name", "role", "description", "preferred_model", "status"):
            if field in provided and getattr(self, field) is None:
                raise ValueError(f"O campo '{field}' não pode ser nulo.")
        return self


class AgentRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    role: str
    description: str
    preferred_model: str
    status: AgentStatus
    created_at: datetime
    updated_at: datetime

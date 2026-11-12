"""Exceções de domínio.

Regra: serviços não conhecem HTTP. Eles levantam erros de domínio e a camada
`api` os traduz em respostas HTTP padronizadas. Isso mantém as regras testáveis
sem depender do framework web.
"""

from __future__ import annotations


class DomainError(Exception):
    """Erro de negócio com código estável e status HTTP sugerido."""

    status_code: int = 400
    code: str = "domain_error"

    def __init__(self, message: str) -> None:
        super().__init__(message)
        self.message = message


class NotFoundError(DomainError):
    status_code = 404
    code = "not_found"


class ConflictError(DomainError):
    status_code = 409
    code = "conflict"


class ValidationError(DomainError):
    status_code = 422
    code = "validation_error"

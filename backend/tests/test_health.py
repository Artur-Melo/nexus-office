"""Testes de saúde da API."""

from __future__ import annotations

from fastapi.testclient import TestClient


def test_health_reports_database_ok(client: TestClient) -> None:
    response = client.get("/api/health")
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "ok"
    assert body["dependencies"]["database"] == "ok"
    assert body["dependencies"]["model_providers"] == "not_configured"
    assert body["demo_mode"] is False


def test_unknown_route_uses_standard_error(client: TestClient) -> None:
    response = client.get("/api/nao-existe")
    assert response.status_code == 404
    assert response.json()["error"]["code"] == "http_404"

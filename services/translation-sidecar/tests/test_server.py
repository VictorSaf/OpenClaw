"""Tests for src.server — engines are mocked, uses FastAPI TestClient."""

from __future__ import annotations

from unittest.mock import MagicMock, patch

import pytest
from fastapi.testclient import TestClient


class TestServerEndpoints:
    """All tests mock the global engine / detector singletons in src.server."""

    @pytest.fixture(autouse=True)
    def _setup_client(self) -> None:
        """Patch engines and create a fresh TestClient for every test."""
        # We patch lifespan so it does nothing (no real model loading).
        import src.server as server_module

        self.mock_engine = MagicMock()
        self.mock_detector = MagicMock()

        server_module._nllb_engine = self.mock_engine
        server_module._lang_detector = self.mock_detector

        self.client = TestClient(server_module.app, raise_server_exceptions=False)

    # ------------------------------------------------------------------
    # /health
    # ------------------------------------------------------------------

    def test_health(self) -> None:
        resp = self.client.get("/health")
        assert resp.status_code == 200
        assert resp.json() == {"status": "ok"}

    # ------------------------------------------------------------------
    # /translate
    # ------------------------------------------------------------------

    def test_translate_success(self) -> None:
        self.mock_engine.translate.return_value = "Salut lume"

        resp = self.client.post(
            "/translate",
            json={"text": "Hello world", "src": "en", "tgt": "ro"},
        )

        assert resp.status_code == 200
        assert resp.json() == {"translated": "Salut lume"}
        self.mock_engine.translate.assert_called_once_with(
            "Hello world", "en", "ro"
        )

    def test_translate_invalid_language(self) -> None:
        self.mock_engine.translate.side_effect = ValueError(
            "Unsupported language code: 'xx'"
        )

        resp = self.client.post(
            "/translate",
            json={"text": "Hello", "src": "xx", "tgt": "en"},
        )

        assert resp.status_code == 400
        assert "Unsupported language code" in resp.json()["detail"]

    def test_translate_missing_field(self) -> None:
        resp = self.client.post("/translate", json={"text": "Hello"})
        assert resp.status_code == 422  # Pydantic validation error

    # ------------------------------------------------------------------
    # /detect
    # ------------------------------------------------------------------

    def test_detect_success(self) -> None:
        self.mock_detector.detect.return_value = {
            "lang": "en",
            "confidence": 0.95,
        }

        resp = self.client.post("/detect", json={"text": "Hello world"})

        assert resp.status_code == 200
        body = resp.json()
        assert body["lang"] == "en"
        assert body["confidence"] == pytest.approx(0.95)

    def test_detect_missing_field(self) -> None:
        resp = self.client.post("/detect", json={})
        assert resp.status_code == 422

    # ------------------------------------------------------------------
    # Engine not initialised
    # ------------------------------------------------------------------

    def test_translate_engine_not_ready(self) -> None:
        import src.server as server_module

        server_module._nllb_engine = None

        resp = self.client.post(
            "/translate",
            json={"text": "Hello", "src": "en", "tgt": "ro"},
        )

        assert resp.status_code == 503

    def test_detect_detector_not_ready(self) -> None:
        import src.server as server_module

        server_module._lang_detector = None

        resp = self.client.post("/detect", json={"text": "Hello"})

        assert resp.status_code == 503

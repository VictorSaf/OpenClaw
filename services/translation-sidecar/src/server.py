"""FastAPI HTTP server for translation and language detection."""

from __future__ import annotations

from contextlib import asynccontextmanager
from typing import AsyncIterator

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel

from src.lang_detect import LanguageDetector
from src.nllb_engine import NLLBEngine

# ---------------------------------------------------------------------------
# Request / Response models
# ---------------------------------------------------------------------------


class TranslateRequest(BaseModel):
    text: str
    src: str
    tgt: str


class TranslateResponse(BaseModel):
    translated: str


class DetectRequest(BaseModel):
    text: str


class DetectResponse(BaseModel):
    lang: str
    confidence: float


class HealthResponse(BaseModel):
    status: str


# ---------------------------------------------------------------------------
# Application state & lifespan
# ---------------------------------------------------------------------------

_nllb_engine: NLLBEngine | None = None
_lang_detector: LanguageDetector | None = None


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    """Lazy-initialise heavy models on startup."""
    global _nllb_engine, _lang_detector  # noqa: PLW0603
    _nllb_engine = NLLBEngine()
    _lang_detector = LanguageDetector()
    yield
    # Shutdown: nothing special to clean up.


app = FastAPI(title="OpenClaw Translation Sidecar", lifespan=lifespan)

# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------


@app.post("/translate", response_model=TranslateResponse)
async def translate(req: TranslateRequest) -> TranslateResponse:
    """Translate text from *src* to *tgt* language (ISO 639-1 codes)."""
    if _nllb_engine is None:
        raise HTTPException(status_code=503, detail="Engine not initialised")
    try:
        result = _nllb_engine.translate(req.text, req.src, req.tgt)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    return TranslateResponse(translated=result)


@app.post("/detect", response_model=DetectResponse)
async def detect(req: DetectRequest) -> DetectResponse:
    """Detect the language of the supplied text."""
    if _lang_detector is None:
        raise HTTPException(status_code=503, detail="Detector not initialised")
    result = _lang_detector.detect(req.text)
    return DetectResponse(lang=result["lang"], confidence=result["confidence"])


@app.get("/health", response_model=HealthResponse)
async def health() -> HealthResponse:
    """Simple liveness probe."""
    return HealthResponse(status="ok")

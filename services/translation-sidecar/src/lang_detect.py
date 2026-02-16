"""Language detection powered by fasttext LID model."""

from __future__ import annotations

import os
from pathlib import Path

# Reverse mapping: fasttext label (NLLB-style or ISO 639-3) -> ISO 639-1
# fasttext lid176 labels look like ``__label__eng_Latn`` or ``__label__en``.
_LABEL_TO_ISO: dict[str, str] = {
    # NLLB flores-200 labels
    "eng_Latn": "en",
    "ron_Latn": "ro",
    "ell_Grek": "el",
    "rus_Cyrl": "ru",
    "bul_Cyrl": "bg",
    "deu_Latn": "de",
    "fra_Latn": "fr",
    "spa_Latn": "es",
    "ita_Latn": "it",
    "por_Latn": "pt",
    "ukr_Cyrl": "uk",
    "tur_Latn": "tr",
    # Plain ISO 639-1 / 639-3 labels (fasttext lid176)
    "en": "en",
    "ro": "ro",
    "el": "el",
    "ru": "ru",
    "bg": "bg",
    "de": "de",
    "fr": "fr",
    "es": "es",
    "it": "it",
    "pt": "pt",
    "uk": "uk",
    "tr": "tr",
}

_HF_REPO = "facebook/fasttext-language-identification"
_HF_FILE = "model.bin"
_DEFAULT_MODEL_PATH = os.environ.get(
    "FASTTEXT_MODEL_PATH",
    str(Path.home() / ".cache" / "openclaw" / "fasttext-lid" / "model.bin"),
)


class LanguageDetector:
    """Thin wrapper around fasttext for language identification."""

    def __init__(self, model_path: str | None = None) -> None:
        import fasttext
        from huggingface_hub import hf_hub_download

        model_path = model_path or _DEFAULT_MODEL_PATH

        if not Path(model_path).exists():
            Path(model_path).parent.mkdir(parents=True, exist_ok=True)
            hf_hub_download(
                repo_id=_HF_REPO,
                filename=_HF_FILE,
                local_dir=str(Path(model_path).parent),
            )

        self._model = fasttext.load_model(model_path)

    def detect(self, text: str) -> dict[str, str | float]:
        """Return ``{"lang": "<iso>", "confidence": <float>}`` for *text*.

        If the detected language cannot be mapped to a supported ISO 639-1
        code, ``"lang"`` will be ``"unknown"``.
        """
        # fasttext returns (('__label__xx',), array([0.95]))
        labels, scores = self._model.predict(text.replace("\n", " "), k=1)
        raw_label: str = labels[0].replace("__label__", "")
        confidence: float = float(scores[0])
        iso = _LABEL_TO_ISO.get(raw_label, "unknown")
        return {"lang": iso, "confidence": confidence}

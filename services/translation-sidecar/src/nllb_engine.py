"""NLLB-200 translation engine backed by CTranslate2."""

from __future__ import annotations

import os
from pathlib import Path

# ISO 639-1 -> NLLB flores-200 language code
_ISO_TO_NLLB: dict[str, str] = {
    "en": "eng_Latn",
    "ro": "ron_Latn",
    "el": "ell_Grek",
    "ru": "rus_Cyrl",
    "bg": "bul_Cyrl",
    "de": "deu_Latn",
    "fr": "fra_Latn",
    "es": "spa_Latn",
    "it": "ita_Latn",
    "pt": "por_Latn",
    "uk": "ukr_Cyrl",
    "tr": "tur_Latn",
}

_HF_REPO = "JustFrederik/nllb-200-1.3B-ct2-int8"
_DEFAULT_MODEL_DIR = os.environ.get(
    "NLLB_MODEL_DIR",
    str(Path.home() / ".cache" / "openclaw" / "nllb-200-ct2"),
)


def nllb_lang_code(iso: str) -> str:
    """Convert an ISO 639-1 code to the NLLB flores-200 token.

    Raises ``ValueError`` for unsupported language codes.
    """
    try:
        return _ISO_TO_NLLB[iso]
    except KeyError:
        raise ValueError(
            f"Unsupported language code: {iso!r}. "
            f"Supported: {sorted(_ISO_TO_NLLB)}"
        ) from None


class NLLBEngine:
    """Wrapper around CTranslate2 + SentencePiece for NLLB-200 translation."""

    def __init__(
        self,
        model_dir: str | None = None,
        device: str = "cpu",
    ) -> None:
        import ctranslate2
        import sentencepiece as spm
        from huggingface_hub import snapshot_download

        model_dir = model_dir or _DEFAULT_MODEL_DIR

        # Download the model from HuggingFace Hub if it is not already cached.
        if not Path(model_dir).exists() or not any(Path(model_dir).iterdir()):
            snapshot_download(
                repo_id=_HF_REPO,
                local_dir=model_dir,
            )

        self._translator = ctranslate2.Translator(model_dir, device=device)

        sp_model_path = Path(model_dir) / "sentencepiece.bpe.model"
        self._sp = spm.SentencePieceProcessor()
        self._sp.Load(str(sp_model_path))

    def translate(self, text: str, src: str, tgt: str) -> str:
        """Translate *text* from *src* language to *tgt* language.

        Both *src* and *tgt* must be ISO 639-1 codes (e.g. ``"en"``, ``"ro"``).
        """
        src_nllb = nllb_lang_code(src)
        tgt_nllb = nllb_lang_code(tgt)

        # Tokenize with SentencePiece
        tokens: list[str] = self._sp.Encode(text, out_type=str)

        # Prepend the source language token as required by NLLB
        tokens = [src_nllb] + tokens

        results = self._translator.translate_batch(
            [tokens],
            target_prefix=[[tgt_nllb]],
        )

        # The first token in the output is the target language prefix; skip it.
        translated_tokens = results[0].hypotheses[0]
        if translated_tokens and translated_tokens[0] == tgt_nllb:
            translated_tokens = translated_tokens[1:]

        return self._sp.Decode(translated_tokens)

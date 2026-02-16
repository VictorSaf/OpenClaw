"""Tests for src.nllb_engine — all external deps are mocked."""

from __future__ import annotations

from unittest.mock import MagicMock, patch

import pytest

from src.nllb_engine import NLLBEngine, nllb_lang_code


# ---------------------------------------------------------------------------
# nllb_lang_code
# ---------------------------------------------------------------------------


class TestNllbLangCode:
    def test_known_codes(self) -> None:
        assert nllb_lang_code("en") == "eng_Latn"
        assert nllb_lang_code("ro") == "ron_Latn"
        assert nllb_lang_code("el") == "ell_Grek"
        assert nllb_lang_code("ru") == "rus_Cyrl"
        assert nllb_lang_code("de") == "deu_Latn"
        assert nllb_lang_code("fr") == "fra_Latn"
        assert nllb_lang_code("es") == "spa_Latn"
        assert nllb_lang_code("it") == "ita_Latn"
        assert nllb_lang_code("pt") == "por_Latn"
        assert nllb_lang_code("uk") == "ukr_Cyrl"
        assert nllb_lang_code("tr") == "tur_Latn"
        assert nllb_lang_code("bg") == "bul_Cyrl"

    def test_unknown_raises(self) -> None:
        with pytest.raises(ValueError, match="Unsupported language code"):
            nllb_lang_code("xx")


# ---------------------------------------------------------------------------
# NLLBEngine
# ---------------------------------------------------------------------------


class TestNLLBEngine:
    @patch("src.nllb_engine.spm.SentencePieceProcessor")
    @patch("src.nllb_engine.ctranslate2.Translator")
    @patch("src.nllb_engine.snapshot_download")
    @patch("src.nllb_engine.Path")
    def test_translate_happy_path(
        self,
        mock_path_cls: MagicMock,
        mock_download: MagicMock,
        mock_translator_cls: MagicMock,
        mock_sp_cls: MagicMock,
    ) -> None:
        # --- Path mocking: pretend model dir already exists ---------------
        mock_model_dir = MagicMock()
        mock_model_dir.exists.return_value = True
        mock_model_dir.iterdir.return_value = iter(["file1"])
        mock_model_dir.__truediv__ = lambda self, other: MagicMock(
            __str__=lambda s: f"/fake/{other}"
        )
        mock_path_cls.return_value = mock_model_dir

        # --- SentencePiece mock ------------------------------------------
        mock_sp = MagicMock()
        mock_sp.Encode.return_value = ["Hello", "world"]
        mock_sp.Decode.return_value = "Salut lume"
        mock_sp_cls.return_value = mock_sp

        # --- CTranslate2 mock -------------------------------------------
        mock_hypothesis = MagicMock()
        mock_hypothesis.hypotheses = [["ron_Latn", "Salut", "lume"]]
        mock_translator = MagicMock()
        mock_translator.translate_batch.return_value = [mock_hypothesis]
        mock_translator_cls.return_value = mock_translator

        engine = NLLBEngine(model_dir="/fake/model", device="cpu")
        result = engine.translate("Hello world", src="en", tgt="ro")

        assert result == "Salut lume"

        # Verify the source-language token was prepended
        mock_translator.translate_batch.assert_called_once()
        call_args = mock_translator.translate_batch.call_args
        source_tokens = call_args[0][0][0]
        assert source_tokens[0] == "eng_Latn"

        # Verify target prefix
        assert call_args[1]["target_prefix"] == [["ron_Latn"]]

    @patch("src.nllb_engine.spm.SentencePieceProcessor")
    @patch("src.nllb_engine.ctranslate2.Translator")
    @patch("src.nllb_engine.snapshot_download")
    @patch("src.nllb_engine.Path")
    def test_translate_unsupported_language(
        self,
        mock_path_cls: MagicMock,
        mock_download: MagicMock,
        mock_translator_cls: MagicMock,
        mock_sp_cls: MagicMock,
    ) -> None:
        mock_model_dir = MagicMock()
        mock_model_dir.exists.return_value = True
        mock_model_dir.iterdir.return_value = iter(["file1"])
        mock_model_dir.__truediv__ = lambda self, other: MagicMock(
            __str__=lambda s: f"/fake/{other}"
        )
        mock_path_cls.return_value = mock_model_dir

        engine = NLLBEngine(model_dir="/fake/model")

        with pytest.raises(ValueError, match="Unsupported language code"):
            engine.translate("text", src="xx", tgt="en")

    @patch("src.nllb_engine.spm.SentencePieceProcessor")
    @patch("src.nllb_engine.ctranslate2.Translator")
    @patch("src.nllb_engine.snapshot_download")
    @patch("src.nllb_engine.Path")
    def test_downloads_model_when_missing(
        self,
        mock_path_cls: MagicMock,
        mock_download: MagicMock,
        mock_translator_cls: MagicMock,
        mock_sp_cls: MagicMock,
    ) -> None:
        mock_model_dir = MagicMock()
        mock_model_dir.exists.return_value = False
        mock_model_dir.__truediv__ = lambda self, other: MagicMock(
            __str__=lambda s: f"/fake/{other}"
        )
        mock_path_cls.return_value = mock_model_dir

        NLLBEngine(model_dir="/fake/model")

        mock_download.assert_called_once()

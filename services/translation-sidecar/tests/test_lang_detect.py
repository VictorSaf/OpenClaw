"""Tests for src.lang_detect — fasttext is mocked."""

from __future__ import annotations

from unittest.mock import MagicMock, patch

import pytest

from src.lang_detect import LanguageDetector


class TestLanguageDetector:
    @patch("src.lang_detect.fasttext.load_model")
    @patch("src.lang_detect.Path")
    def _make_detector(
        self,
        mock_path_cls: MagicMock,
        mock_load: MagicMock,
        predict_return: tuple | None = None,
    ) -> tuple[LanguageDetector, MagicMock]:
        mock_path_inst = MagicMock()
        mock_path_inst.exists.return_value = True
        mock_path_inst.parent = MagicMock()
        mock_path_cls.return_value = mock_path_inst

        mock_model = MagicMock()
        if predict_return is not None:
            mock_model.predict.return_value = predict_return
        mock_load.return_value = mock_model

        detector = LanguageDetector(model_path="/fake/lid.bin")
        return detector, mock_model

    def test_detect_english(self) -> None:
        detector, mock_model = self._make_detector(
            predict_return=(("__label__eng_Latn",), [0.97]),
        )

        result = detector.detect("Hello world")

        assert result["lang"] == "en"
        assert result["confidence"] == pytest.approx(0.97)

    def test_detect_romanian(self) -> None:
        detector, mock_model = self._make_detector(
            predict_return=(("__label__ron_Latn",), [0.92]),
        )

        result = detector.detect("Buna ziua")

        assert result["lang"] == "ro"
        assert result["confidence"] == pytest.approx(0.92)

    def test_detect_plain_iso_label(self) -> None:
        detector, mock_model = self._make_detector(
            predict_return=(("__label__de",), [0.88]),
        )

        result = detector.detect("Guten Tag")

        assert result["lang"] == "de"

    def test_detect_unknown_language(self) -> None:
        detector, mock_model = self._make_detector(
            predict_return=(("__label__zho_Hans",), [0.80]),
        )

        result = detector.detect("Some unknown text")

        assert result["lang"] == "unknown"
        assert result["confidence"] == pytest.approx(0.80)

    @patch("src.lang_detect.hf_hub_download")
    @patch("src.lang_detect.fasttext.load_model")
    @patch("src.lang_detect.Path")
    def test_downloads_model_when_missing(
        self,
        mock_path_cls: MagicMock,
        mock_load: MagicMock,
        mock_download: MagicMock,
    ) -> None:
        mock_path_inst = MagicMock()
        mock_path_inst.exists.return_value = False
        mock_path_inst.parent = MagicMock()
        mock_path_cls.return_value = mock_path_inst

        LanguageDetector(model_path="/fake/lid.bin")

        mock_download.assert_called_once()

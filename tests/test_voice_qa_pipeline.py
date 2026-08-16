"""Unit and Mock Integration tests for Phase 3 Voice Q&A Pipeline."""

from pathlib import Path
from unittest.mock import MagicMock, patch
import numpy as np
import pytest
import scipy.io.wavfile as wavfile

from app.llm.client import LLMResponse
from app.question.answerer import PipelineStageTiming, VoiceQAPipeline, VoiceQAResult
from app.speech.whisper_model import TranscriptionResult


@pytest.fixture
def dummy_wav_file(tmp_path: Path) -> Path:
    """Creates a temporary 16 kHz mono WAV file for pipeline testing."""
    file_path = tmp_path / "test_question.wav"
    sample_rate = 16000
    # 1 second of 440 Hz tone
    t = np.linspace(0, 1.0, sample_rate, endpoint=False)
    audio = (0.5 * np.sin(2 * np.pi * 440 * t) * 32767).astype(np.int16)
    wavfile.write(str(file_path), sample_rate, audio)
    return file_path


class TestVoiceQAPipeline:
    """Tests for Phase 3 Voice Q&A orchestration layer."""

    @patch("app.speech.whisper_model.WhisperTranscriber.transcribe")
    @patch("app.llm.client.LLMClient.answer_question")
    def test_end_to_end_successful_flow(self, mock_llm, mock_whisper, dummy_wav_file):
        """Valid voice input flows smoothly through Whisper, Processor, and LLM."""
        mock_whisper.return_value = TranscriptionResult(
            text="   What is machine learning??   ",
            language="en",
            inference_time_sec=0.5,
            model_size="base.en",
        )
        mock_llm.return_value = LLMResponse(
            success=True,
            answer="Machine learning is a field of artificial intelligence.",
            model="gemini-3.6-flash",
            latency_seconds=1.2,
        )

        pipeline = VoiceQAPipeline()
        result = pipeline.run_from_audio_file(dummy_wav_file)

        assert result.success is True
        assert result.clean_question == "What is machine learning?"
        assert "field of artificial intelligence" in result.answer
        assert result.timings.total_pipeline_time_sec >= 0.0
        assert result.timings.whisper_time_sec >= 0.0
        assert result.timings.llm_time_sec >= 0.0
        assert mock_llm.called

    @patch("app.speech.whisper_model.WhisperTranscriber.transcribe")
    @patch("app.llm.client.LLMClient.answer_question")
    def test_empty_transcription_stops_before_llm(self, mock_llm, mock_whisper, dummy_wav_file):
        """Empty transcription stops pipeline and never invokes LLM."""
        mock_whisper.return_value = TranscriptionResult(
            text="   ",
            language="en",
            inference_time_sec=0.2,
            model_size="base.en",
        )

        pipeline = VoiceQAPipeline()
        result = pipeline.run_from_audio_file(dummy_wav_file)

        assert result.success is False
        assert result.stage_failed == "empty_transcription"
        assert "No speech was detected" in result.error_message
        assert not mock_llm.called

    @patch("app.speech.whisper_model.WhisperTranscriber.transcribe")
    @patch("app.llm.client.LLMClient.answer_question")
    def test_invalid_question_stops_before_llm(self, mock_llm, mock_whisper, dummy_wav_file):
        """Question rejected by Question Processor (e.g. repetition or symbols) never reaches LLM."""
        mock_whisper.return_value = TranscriptionResult(
            text="????",
            language="en",
            inference_time_sec=0.2,
            model_size="base.en",
        )

        pipeline = VoiceQAPipeline()
        result = pipeline.run_from_audio_file(dummy_wav_file)

        assert result.success is False
        assert result.stage_failed == "question_validation"
        assert "Invalid question" in result.error_message
        assert not mock_llm.called

    @patch("app.speech.whisper_model.WhisperTranscriber.transcribe")
    @patch("app.llm.client.LLMClient.answer_question")
    def test_llm_failure_handled_gracefully(self, mock_llm, mock_whisper, dummy_wav_file):
        """LLM API errors are captured cleanly without raising unhandled exceptions."""
        mock_whisper.return_value = TranscriptionResult(
            text="What is Python?",
            language="en",
            inference_time_sec=0.3,
            model_size="base.en",
        )
        mock_llm.return_value = LLMResponse(
            success=False,
            error="Rate limit exceeded.",
            model="gemini-3.6-flash",
        )

        pipeline = VoiceQAPipeline()
        result = pipeline.run_from_audio_file(dummy_wav_file)

        assert result.success is False
        assert result.stage_failed == "llm_answering"
        assert "Unable to generate an answer" in result.error_message

    def test_missing_audio_file(self):
        """Attempting to process a non-existent file fails gracefully."""
        pipeline = VoiceQAPipeline()
        result = pipeline.run_from_audio_file("non_existent_audio_12345.wav")
        assert result.success is False
        assert result.stage_failed == "file_validation"

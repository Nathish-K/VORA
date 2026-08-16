"""Tests for the Voice For All FastAPI Backend Server."""

import io
from pathlib import Path
import wave
import pytest
from fastapi.testclient import TestClient

from app.server import app

client = TestClient(app)


def _generate_test_wav_bytes(duration_sec: float = 1.0, sample_rate: int = 16000) -> bytes:
    """Generates a valid mono 16-bit PCM WAV byte stream for testing."""
    buffer = io.BytesIO()
    with wave.open(buffer, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sample_rate)
        num_frames = int(sample_rate * duration_sec)
        # Write quiet silence/dither
        frames = b"\x00\x00" * num_frames
        wf.writeframes(frames)
    return buffer.getvalue()


def test_health_check():
    """Verify GET /api/health returns operational status."""
    response = client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "online"
    assert data["service"] == "Voice For All API"
    assert "model" in data


def test_text_qa_empty_input():
    """Verify POST /api/text-qa rejects empty requests."""
    response = client.post("/api/text-qa", json={"text": "   "})
    assert response.status_code == 400


def test_text_qa_valid_query(monkeypatch):
    """Verify POST /api/text-qa processes valid queries and returns structured answer."""
    from app.llm.client import LLMResponse

    # Mock LLMClient to ensure fast, deterministic unit test
    def mock_answer_question(question, **kwargs):
        return LLMResponse(
            success=True,
            answer="Paris is the capital of France.",
            model="gemini-3.6-flash",
            latency_seconds=0.45,
        )

    monkeypatch.setattr("app.server.answer_question", mock_answer_question)

    response = client.post("/api/text-qa", json={"text": "What is the capital of France?"})
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert data["question"] == "What is the capital of France?"
    assert data["answer"] == "Paris is the capital of France."
    assert "metrics" in data
    assert "totalTime" in data["metrics"]


def test_voice_qa_audio_upload(monkeypatch):
    """Verify POST /api/voice-qa accepts WAV file and runs pipeline."""
    from app.question.answerer import PipelineStageTiming, VoiceQAResult

    def mock_run_from_audio_file(self, raw_audio_path, **kwargs):
        return VoiceQAResult(
            success=True,
            raw_transcription="What is machine learning?",
            clean_question="What is machine learning?",
            answer="Machine learning is a branch of artificial intelligence.",
            model_used="gemini-3.6-flash",
            timings=PipelineStageTiming(
                whisper_time_sec=1.2,
                noise_reduction_time_sec=0.1,
                question_processing_time_sec=0.01,
                llm_time_sec=1.5,
                total_pipeline_time_sec=2.81,
            ),
        )

    monkeypatch.setattr(
        "app.server.VoiceQAPipeline.run_from_audio_file",
        mock_run_from_audio_file,
    )

    wav_bytes = _generate_test_wav_bytes(duration_sec=0.5)
    response = client.post(
        "/api/voice-qa",
        files={"audio": ("test_recording.wav", wav_bytes, "audio/wav")},
    )

    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert data["transcription"] == "What is machine learning?"
    assert data["answer"] == "Machine learning is a branch of artificial intelligence."
    assert data["metrics"]["whisperTime"] == "1.20s"

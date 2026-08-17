"""Voice For All - Backend REST API Server.

Connects the React Frontend to the complete Python backend pipeline:
Audio Upload -> Noise Reduction -> Whisper STT -> Question Processor -> Gemini LLM -> JSON Answer.
"""

from __future__ import annotations

from datetime import datetime
import os
from pathlib import Path
import sys
import time

PROJECT_ROOT = Path(__file__).resolve().parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from typing import Optional

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from app.audio.noise_reducer import NoiseReducer
from app.llm.client import LLMClient, answer_question
from app.llm.config import LLMConfig
from app.question.answerer import PipelineStageTiming, VoiceQAPipeline, VoiceQAResult
from app.question.processor import process_question
from app.speech.whisper_model import WhisperTranscriber

app = FastAPI(
    title="Voice For All - Autonomous Voice Assistant API",
    version="1.0.0",
    description="Backend API connecting Whisper STT, Spectral Noise Reduction, and Gemini LLM.",
)

# Enable CORS for local React Frontend development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

PROJECT_ROOT = Path(__file__).resolve().parent.parent
RAW_AUDIO_DIR = PROJECT_ROOT / "audio_samples" / "raw"
CLEANED_AUDIO_DIR = PROJECT_ROOT / "audio_samples" / "cleaned"
RAW_AUDIO_DIR.mkdir(parents=True, exist_ok=True)
CLEANED_AUDIO_DIR.mkdir(parents=True, exist_ok=True)

# Shared Pipeline instances
pipeline = VoiceQAPipeline(whisper_model_size="base.en")


class TextQueryRequest(BaseModel):
    text: str


@app.get("/api/health")
async def health_check():
    """Health check endpoint to verify backend operational readiness."""
    cfg = LLMConfig.from_env()
    return {
        "status": "online",
        "service": "Voice For All API",
        "provider": cfg.provider,
        "model": cfg.model,
        "has_api_key": bool(cfg.api_key),
    }


@app.post("/api/text-qa")
async def text_qa_endpoint(payload: TextQueryRequest):
    """Processes a text query directly through Question Processor and Gemini LLM."""
    if not payload.text or not payload.text.strip():
        raise HTTPException(status_code=400, detail="Query text cannot be empty.")

    total_start = time.perf_counter()

    # 1. Question Processor
    qp_start = time.perf_counter()
    q_result = process_question(payload.text)
    qp_time = round(time.perf_counter() - qp_start, 2)

    if not q_result.valid or not q_result.question:
        return {
            "success": False,
            "error": f"Invalid question: {q_result.reason}",
            "question": payload.text,
            "answer": None,
        }

    # 2. LLM Answering
    llm_start = time.perf_counter()
    llm_res = answer_question(q_result.question)
    llm_time = round(time.perf_counter() - llm_start, 2)
    total_time = round(time.perf_counter() - total_start, 2)

    if not llm_res.success:
        return {
            "success": False,
            "error": llm_res.error,
            "question": q_result.question,
            "answer": None,
        }

    return {
        "success": True,
        "transcription": q_result.question,
        "question": q_result.question,
        "answer": llm_res.answer,
        "model": llm_res.model,
        "metrics": {
            "recordingTime": "0.00s",
            "noiseReductionTime": "0.00s",
            "whisperTime": "0.00s",
            "questionProcessingTime": f"{qp_time:.2f}s",
            "llmTime": f"{llm_time:.2f}s",
            "totalTime": f"{total_time:.2f}s",
        },
    }


@app.post("/api/voice-qa")
async def voice_qa_endpoint(
    audio: Optional[UploadFile] = File(None),
    text: Optional[str] = Form(None),
):
    """
    Complete Voice Q&A Pipeline:
    Upload Audio -> Noise Reduction -> Whisper STT -> Question Processor -> Gemini LLM -> JSON.
    """
    total_start = time.perf_counter()

    # Handle text fallback if provided
    if not audio and text:
        return await text_qa_endpoint(TextQueryRequest(text=text))

    if not audio:
        raise HTTPException(status_code=400, detail="No audio file or text query provided.")

    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    ext = Path(audio.filename or "recording.wav").suffix or ".wav"
    raw_path = RAW_AUDIO_DIR / f"frontend_voice_{timestamp}{ext}"

    # 1. Save uploaded audio stream
    rec_start = time.perf_counter()
    contents = await audio.read()
    with open(raw_path, "wb") as f:
        f.write(contents)
    rec_time = round(time.perf_counter() - rec_start, 2)

    # 2. Run VoiceQAPipeline on the audio file
    result: VoiceQAResult = pipeline.run_from_audio_file(
        raw_audio_path=raw_path,
        use_noise_reduction=True,
    )

    if not result.success:
        return {
            "success": False,
            "stage_failed": result.stage_failed,
            "error": result.error_message,
            "raw_transcription": result.raw_transcription,
            "question": result.clean_question,
            "command": result.command,
            "device_response": result.device_response,
            "answer": None,
            "metrics": {
                "recordingTime": f"{rec_time:.2f}s",
                "noiseReductionTime": f"{result.timings.noise_reduction_time_sec:.2f}s",
                "whisperTime": f"{result.timings.whisper_time_sec:.2f}s",
                "commandInterpretationTime": f"{result.timings.command_interpretation_time_sec:.2f}s",
                "deviceExecutionTime": f"{result.timings.device_execution_time_sec:.2f}s",
                "questionProcessingTime": f"{result.timings.question_processing_time_sec:.2f}s",
                "llmTime": f"{result.timings.llm_time_sec:.2f}s",
                "totalTime": f"{result.timings.total_pipeline_time_sec:.2f}s",
            },
        }

    return {
        "success": True,
        "transcription": result.raw_transcription,
        "question": result.clean_question,
        "command": result.command,
        "device_response": result.device_response,
        "answer": result.answer,
        "model": result.model_used,
        "metrics": {
            "recordingTime": f"{rec_time:.2f}s",
            "noiseReductionTime": f"{result.timings.noise_reduction_time_sec:.2f}s",
            "whisperTime": f"{result.timings.whisper_time_sec:.2f}s",
            "commandInterpretationTime": f"{result.timings.command_interpretation_time_sec:.2f}s",
            "deviceExecutionTime": f"{result.timings.device_execution_time_sec:.2f}s",
            "questionProcessingTime": f"{result.timings.question_processing_time_sec:.2f}s",
            "llmTime": f"{result.timings.llm_time_sec:.2f}s",
            "totalTime": f"{result.timings.total_pipeline_time_sec:.2f}s",
        },
    }




def start_server(host: str = "127.0.0.1", port: int = 8000):
    """Start uvicorn server directly."""
    import uvicorn
    uvicorn.run(app, host=host, port=port)


if __name__ == "__main__":
    start_server()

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
venv_site = PROJECT_ROOT / "venv" / "Lib" / "site-packages"
if venv_site.exists() and str(venv_site) not in sys.path:
    sys.path.insert(0, str(venv_site))

from typing import Optional

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from app.audio.noise_reducer import NoiseReducer
from app.device.device_client import DeviceClient
from app.llm.client import LLMClient, answer_question
from app.llm.config import LLMConfig
from app.nlp.command_interpreter import CommandInterpreter
from app.question.answerer import PipelineStageTiming, VoiceQAPipeline, VoiceQAResult
from app.question.processor import process_question
from app.speech.whisper_model import WhisperTranscriber
from urllib.parse import urlparse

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


@app.get("/api/device/status")
async def device_status_endpoint():
    """
    Checks the status of the Android HTTP server via DeviceClient.
    Returns normalized JSON status without tracebacks or exceptions.
    """
    try:
        dev_client = DeviceClient()
        status_res = dev_client.check_status()

        parsed = urlparse(dev_client.base_url)
        ip_addr = parsed.hostname or "10.170.111.133"
        port_num = parsed.port or 8080

        if status_res.get("success"):
            return {
                "connected": True,
                "device": "Redmi K50i",
                "ip": ip_addr,
                "port": port_num,
                "message": "Android device connected",
            }
        else:
            return {
                "connected": False,
                "device": "Redmi K50i",
                "message": "Android device not reachable",
            }
    except Exception as exc:
        return {
            "connected": False,
            "device": "Redmi K50i",
            "message": f"Android device not reachable: {exc}",
        }


@app.post("/api/text-qa")
async def text_qa_endpoint(payload: TextQueryRequest):
    """Processes a text query through Command Interpreter or Gemini LLM."""
    if not payload.text or not payload.text.strip():
        raise HTTPException(status_code=400, detail="Query text cannot be empty.")

    total_start = time.perf_counter()

    # 1. First check if input is a deterministic device command
    interpreter = CommandInterpreter()
    command_res = interpreter.interpret(payload.text)

    if command_res.get("type") == "command":
        dev_client = DeviceClient()
        device_cmd = {k: v for k, v in command_res.items() if k not in ("type", "text")}
        dev_start = time.perf_counter()
        device_response = dev_client.send_command(device_cmd)
        dev_time = round(time.perf_counter() - dev_start, 2)
        total_time = round(time.perf_counter() - total_start, 2)

        action = command_res.get("action", "")
        if device_response.get("success"):
            if action == "flashlight_on":
                cmd_answer = "Flashlight turned on."
            elif action == "flashlight_off":
                cmd_answer = "Flashlight turned off."
            elif action == "open_app":
                app_name = command_res.get("app", "app").capitalize()
                cmd_answer = f"Opening {app_name}."
            elif action == "google_search":
                query = command_res.get("query", "")
                cmd_answer = f"Opening Google search for {query}."
            elif action == "spotify_play":
                query = command_res.get("query", "")
                cmd_answer = f"Playing {query} on Spotify."
            elif action == "youtube_play":
                query = command_res.get("query", "")
                cmd_answer = f"Playing {query} on YouTube."
            elif action == "call_contact":
                contact = command_res.get("contact", "")
                cmd_answer = f"Calling {contact}."
            else:
                cmd_answer = f"Executed {action}."
        else:
            cmd_answer = "Android device is not connected. Please connect your Redmi K50i and try again."

        return {
            "success": True,
            "transcription": payload.text,
            "question": None,
            "command": command_res,
            "device_response": device_response,
            "answer": cmd_answer,
            "model": None,
            "metrics": {
                "recordingTime": "0.00s",
                "noiseReductionTime": "0.00s",
                "whisperTime": "0.00s",
                "commandInterpretationTime": "0.00s",
                "deviceExecutionTime": f"{dev_time:.2f}s",
                "questionProcessingTime": "0.00s",
                "llmTime": "0.00s",
                "totalTime": f"{total_time:.2f}s",
            },
        }

    # 2. Otherwise process as a Question via Gemini LLM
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

    # 3. LLM Answering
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
@app.post("/api/voice/process")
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

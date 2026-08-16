"""Voice Question Answering Orchestrator Module (Phase 3).

Coordinates the end-to-end voice question answering pipeline:
Microphone / Audio -> Noise Reduction -> Whisper STT -> Question Processor -> LLM API -> Answer.
"""

from __future__ import annotations

import logging
import time
from dataclasses import dataclass, field
from datetime import datetime
from pathlib import Path
from typing import Optional, Union

from app.audio.noise_reducer import NoiseReducer
from app.audio.recorder import AudioRecorder
from app.llm.client import LLMClient, LLMResponse, answer_question
from app.question.processor import QuestionResult, process_question
from app.speech.whisper_model import WhisperTranscriber

logger = logging.getLogger(__name__)

PROJECT_ROOT = Path(__file__).resolve().parent.parent.parent


@dataclass
class PipelineStageTiming:
    """Detailed latency measurement for each stage of the voice Q&A pipeline."""

    recording_time_sec: float = 0.0
    noise_reduction_time_sec: float = 0.0
    whisper_time_sec: float = 0.0
    question_processing_time_sec: float = 0.0
    llm_time_sec: float = 0.0
    total_pipeline_time_sec: float = 0.0

    def summary(self) -> str:
        """Format timings into a clean summary table."""
        return (
            "========================================\n"
            "PERFORMANCE\n"
            "========================================\n"
            f"Recording:          {self.recording_time_sec:.2f} sec\n"
            f"Noise Reduction:    {self.noise_reduction_time_sec:.2f} sec\n"
            f"Whisper:            {self.whisper_time_sec:.2f} sec\n"
            f"Question Processing:{self.question_processing_time_sec:.2f} sec\n"
            f"LLM:                {self.llm_time_sec:.2f} sec\n"
            "----------------------------------------\n"
            f"Total:              {self.total_pipeline_time_sec:.2f} sec\n"
            "========================================"
        )


@dataclass
class VoiceQAResult:
    """Structured end-to-end result returned by VoiceQAPipeline."""

    success: bool
    stage_failed: Optional[str] = None
    error_message: Optional[str] = None
    raw_audio_path: Optional[Path] = None
    cleaned_audio_path: Optional[Path] = None
    raw_transcription: Optional[str] = None
    clean_question: Optional[str] = None
    answer: Optional[str] = None
    model_used: Optional[str] = None
    timings: PipelineStageTiming = field(default_factory=PipelineStageTiming)


class VoiceQAPipeline:
    """Orchestrator for the Voice-to-LLM Question Answering pipeline."""

    def __init__(
        self,
        whisper_model_size: str = "base.en",
        noise_prop_decrease: float = 0.20,
    ) -> None:
        self.recorder = AudioRecorder(sample_rate=16000, channels=1, dtype="int16")
        self.reducer = NoiseReducer(prop_decrease=noise_prop_decrease, noise_profile_duration_sec=1.0)
        self.transcriber = WhisperTranscriber(model_size=whisper_model_size)
        self.llm_client = LLMClient()

    def run_from_microphone(
        self,
        duration: float = 5.0,
        noise_tag: str = "question",
        use_noise_reduction: bool = True,
        on_stage_start: Optional[callable] = None,
    ) -> VoiceQAResult:
        """Record live audio from microphone and process end-to-end."""
        timings = PipelineStageTiming()
        total_start = time.perf_counter()

        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        raw_dir = PROJECT_ROOT / "audio_samples" / "raw"
        clean_dir = PROJECT_ROOT / "audio_samples" / "cleaned"
        raw_dir.mkdir(parents=True, exist_ok=True)
        clean_dir.mkdir(parents=True, exist_ok=True)

        raw_path = raw_dir / f"{noise_tag}_{timestamp}.wav"
        clean_path = clean_dir / f"{noise_tag}_{timestamp}_cleaned.wav"

        # ----------------------------------------------------
        # STAGE 1: Audio Recording
        # ----------------------------------------------------
        if on_stage_start:
            on_stage_start("recording", f"Listening for {duration:.1f}s...")

        rec_start = time.perf_counter()
        try:
            audio_data = self.recorder.record(duration=duration, auto_normalize=True)
            saved_raw = self.recorder.save_wav(file_path=raw_path, audio_data=audio_data)
            timings.recording_time_sec = round(time.perf_counter() - rec_start, 2)
        except Exception as exc:
            timings.total_pipeline_time_sec = round(time.perf_counter() - total_start, 2)
            return VoiceQAResult(
                success=False,
                stage_failed="recording",
                error_message=f"Audio recording failed: {exc}",
                timings=timings,
            )

        # Process the recorded audio file through remaining stages
        return self._process_audio_file(
            raw_path=saved_raw,
            clean_path=clean_path,
            use_noise_reduction=use_noise_reduction,
            timings=timings,
            total_start=total_start,
            on_stage_start=on_stage_start,
        )

    def run_from_audio_file(
        self,
        raw_audio_path: Union[str, Path],
        use_noise_reduction: bool = True,
        on_stage_start: Optional[callable] = None,
    ) -> VoiceQAResult:
        """Run the pipeline on an existing audio file (for testing/diagnostics)."""
        timings = PipelineStageTiming()
        total_start = time.perf_counter()

        raw_path = Path(raw_audio_path).resolve()
        if not raw_path.is_file():
            return VoiceQAResult(
                success=False,
                stage_failed="file_validation",
                error_message=f"Audio file not found: {raw_path}",
                timings=timings,
            )

        clean_dir = PROJECT_ROOT / "audio_samples" / "cleaned"
        clean_dir.mkdir(parents=True, exist_ok=True)
        clean_path = clean_dir / f"{raw_path.stem}_cleaned.wav"

        return self._process_audio_file(
            raw_path=raw_path,
            clean_path=clean_path,
            use_noise_reduction=use_noise_reduction,
            timings=timings,
            total_start=total_start,
            on_stage_start=on_stage_start,
        )

    def _process_audio_file(
        self,
        raw_path: Path,
        clean_path: Path,
        use_noise_reduction: bool,
        timings: PipelineStageTiming,
        total_start: float,
        on_stage_start: Optional[callable] = None,
    ) -> VoiceQAResult:
        """Core pipeline orchestrating noise reduction, transcription, question processing, and LLM."""
        target_audio_for_stt = raw_path

        # ----------------------------------------------------
        # STAGE 2: Noise Reduction
        # ----------------------------------------------------
        if use_noise_reduction:
            if on_stage_start:
                on_stage_start("noise_reduction", "Removing background noise...")

            nr_start = time.perf_counter()
            try:
                self.reducer.clean_audio_file(raw_file_path=raw_path, output_file_path=clean_path)
                timings.noise_reduction_time_sec = round(time.perf_counter() - nr_start, 2)
                target_audio_for_stt = clean_path
            except Exception as exc:
                timings.total_pipeline_time_sec = round(time.perf_counter() - total_start, 2)
                return VoiceQAResult(
                    success=False,
                    stage_failed="noise_reduction",
                    error_message=f"Noise reduction failed: {exc}",
                    raw_audio_path=raw_path,
                    timings=timings,
                )

        # ----------------------------------------------------
        # STAGE 3: Whisper Speech-to-Text
        # ----------------------------------------------------
        if on_stage_start:
            on_stage_start("transcription", "Transcribing speech with Whisper...")

        stt_start = time.perf_counter()
        try:
            stt_result = self.transcriber.transcribe(target_audio_for_stt, save_txt=True)
            raw_transcription = stt_result.text
            timings.whisper_time_sec = round(time.perf_counter() - stt_start, 2)
        except Exception as exc:
            timings.total_pipeline_time_sec = round(time.perf_counter() - total_start, 2)
            return VoiceQAResult(
                success=False,
                stage_failed="transcription",
                error_message=f"Speech transcription failed: {exc}",
                raw_audio_path=raw_path,
                cleaned_audio_path=clean_path if use_noise_reduction else None,
                timings=timings,
            )

        # Check for empty Whisper transcription
        if not raw_transcription or not raw_transcription.strip():
            timings.total_pipeline_time_sec = round(time.perf_counter() - total_start, 2)
            return VoiceQAResult(
                success=False,
                stage_failed="empty_transcription",
                error_message="No speech was detected in the audio recording.",
                raw_audio_path=raw_path,
                cleaned_audio_path=clean_path if use_noise_reduction else None,
                raw_transcription="",
                timings=timings,
            )

        # ----------------------------------------------------
        # STAGE 4: Question Processor (Normalization & Validation)
        # ----------------------------------------------------
        if on_stage_start:
            on_stage_start("question_processing", "Processing and validating question...")

        qp_start = time.perf_counter()
        q_result: QuestionResult = process_question(raw_transcription)
        timings.question_processing_time_sec = round(time.perf_counter() - qp_start, 2)

        if not q_result.valid or not q_result.question:
            timings.total_pipeline_time_sec = round(time.perf_counter() - total_start, 2)
            return VoiceQAResult(
                success=False,
                stage_failed="question_validation",
                error_message=f"Invalid question: {q_result.reason}",
                raw_audio_path=raw_path,
                cleaned_audio_path=clean_path if use_noise_reduction else None,
                raw_transcription=raw_transcription,
                timings=timings,
            )

        clean_question = q_result.question

        # ----------------------------------------------------
        # STAGE 5: LLM API Question Answering
        # ----------------------------------------------------
        if on_stage_start:
            on_stage_start("llm_answering", "Generating answer with LLM...")

        llm_start = time.perf_counter()
        llm_response: LLMResponse = self.llm_client.answer_question(clean_question)
        timings.llm_time_sec = round(time.perf_counter() - llm_start, 2)
        timings.total_pipeline_time_sec = round(time.perf_counter() - total_start, 2)

        if not llm_response.success or not llm_response.answer:
            return VoiceQAResult(
                success=False,
                stage_failed="llm_answering",
                error_message=f"Unable to generate an answer: {llm_response.error}",
                raw_audio_path=raw_path,
                cleaned_audio_path=clean_path if use_noise_reduction else None,
                raw_transcription=raw_transcription,
                clean_question=clean_question,
                model_used=llm_response.model,
                timings=timings,
            )

        # Pipeline SUCCESS!
        return VoiceQAResult(
            success=True,
            raw_audio_path=raw_path,
            cleaned_audio_path=clean_path if use_noise_reduction else None,
            raw_transcription=raw_transcription,
            clean_question=clean_question,
            answer=llm_response.answer,
            model_used=llm_response.model,
            timings=timings,
        )


def run_voice_qa(
    duration: float = 5.0,
    whisper_model_size: str = "base.en",
    noise_tag: str = "question",
) -> VoiceQAResult:
    """Convenience helper to run the complete Voice Q&A pipeline."""
    pipeline = VoiceQAPipeline(whisper_model_size=whisper_model_size)
    return pipeline.run_from_microphone(duration=duration, noise_tag=noise_tag)

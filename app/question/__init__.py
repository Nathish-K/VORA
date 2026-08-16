"""Question processing and voice Q&A package for VoiceForAll."""

from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from app.question.answerer import PipelineStageTiming, VoiceQAPipeline, VoiceQAResult, run_voice_qa
    from app.question.processor import QuestionResult, process_question


def __getattr__(name: str):
    if name == "process_question":
        from app.question.processor import process_question
        return process_question
    if name == "QuestionResult":
        from app.question.processor import QuestionResult
        return QuestionResult
    if name == "VoiceQAPipeline":
        from app.question.answerer import VoiceQAPipeline
        return VoiceQAPipeline
    if name == "VoiceQAResult":
        from app.question.answerer import VoiceQAResult
        return VoiceQAResult
    if name == "PipelineStageTiming":
        from app.question.answerer import PipelineStageTiming
        return PipelineStageTiming
    if name == "run_voice_qa":
        from app.question.answerer import run_voice_qa
        return run_voice_qa
    raise AttributeError(f"module {__name__!r} has no attribute {name!r}")


__all__ = [
    "process_question",
    "QuestionResult",
    "VoiceQAPipeline",
    "VoiceQAResult",
    "PipelineStageTiming",
    "run_voice_qa",
]

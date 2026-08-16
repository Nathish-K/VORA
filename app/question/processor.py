"""Question processing and validation module for VoiceForAll.

Provides text normalization, sanitization, and basic heuristic validation
for raw transcription strings produced by speech-to-text models (Whisper).
"""

from __future__ import annotations

import logging
import re
from dataclasses import asdict, dataclass
from typing import Any, Optional

logger = logging.getLogger(__name__)

# Configurable constants
MAX_QUESTION_LENGTH: int = 500
MIN_ALPHANUMERIC_CHARS: int = 2
MAX_CONSECUTIVE_CHAR_REPEAT: int = 5
MIN_ALPHANUMERIC_RATIO: float = 0.40


@dataclass
class QuestionResult:
    """Structured result returned by process_question."""

    valid: bool
    question: Optional[str] = None
    reason: Optional[str] = None
    raw_text: Optional[str] = None

    def to_dict(self) -> dict[str, Any]:
        """Convert result to dictionary representation."""
        return asdict(self)


def normalize_text(text: str) -> str:
    """Normalize raw string by cleaning whitespace and repeated punctuation.

    Performs:
    1. Leading and trailing whitespace stripping.
    2. Multiple internal whitespace consolidation into single spaces.
    3. Repeated punctuation reduction (e.g., '???' -> '?', '!!!!' -> '!').
    4. Cleanup of space before trailing punctuation (e.g., 'learning ?' -> 'learning?').
    """
    if not text:
        return ""

    # 1. Strip leading/trailing whitespace
    cleaned = text.strip()
    if not cleaned:
        return ""

    # 2. Consolidate internal multiple whitespace
    cleaned = re.sub(r"\s+", " ", cleaned)

    # 3. Collapse repeated punctuation safely
    cleaned = re.sub(r"\?+", "?", cleaned)
    cleaned = re.sub(r"!+", "!", cleaned)
    cleaned = re.sub(r",+", ",", cleaned)
    cleaned = re.sub(r"\.{4,}", "...", cleaned)

    # 4. Remove space immediately before punctuation marks (?, !, ., ,, :)
    cleaned = re.sub(r"\s+([?.!,:])", r"\1", cleaned)

    return cleaned.strip()


def validate_text(text: str) -> tuple[bool, Optional[str]]:
    """Validate normalized text against length, content, and Whisper artifact rules.

    Returns:
        tuple[bool, Optional[str]]: (is_valid, rejection_reason_or_none)
    """
    # 1. Empty check
    if not text:
        return False, "Empty transcription"

    # 2. Maximum length check
    if len(text) > MAX_QUESTION_LENGTH:
        return (
            False,
            f"Question exceeds maximum length limit of {MAX_QUESTION_LENGTH} characters "
            f"({len(text)} characters received)",
        )

    # 3. Minimum alphanumeric character check
    alnum_chars = [c for c in text if c.isalnum()]
    if len(alnum_chars) < MIN_ALPHANUMERIC_CHARS:
        return False, "Input is too short or lacks meaningful words"

    # 4. Excessive consecutive character repetition check (e.g., 'aaaaaa', '.....')
    if re.search(rf"(.)\1{{{MAX_CONSECUTIVE_CHAR_REPEAT - 1},}}", text):
        return False, "Input contains excessive repeated characters"

    # 5. Low alphanumeric density / excessive symbol check
    non_space_chars = [c for c in text if not c.isspace()]
    if len(non_space_chars) >= 4:
        ratio = len(alnum_chars) / len(non_space_chars)
        if ratio < MIN_ALPHANUMERIC_RATIO:
            return False, "Input contains a high proportion of unusual symbols or malformed text"

    return True, None


def process_question(text: Optional[str], debug: bool = False) -> QuestionResult:
    """Process, normalize, and validate raw text output from Whisper.

    Args:
        text: Raw transcription string produced by speech-to-text, or None.
        debug: If True, enables debug log output for this processing call.

    Returns:
        QuestionResult: Dataclass containing:
            - valid (bool): True if input is a valid question, False otherwise.
            - question (Optional[str]): Cleaned/normalized question if valid, else None.
            - reason (Optional[str]): Rejection explanation if invalid, else None.
            - raw_text (Optional[str]): The original raw input string.
    """
    raw_str = text if isinstance(text, str) else None

    # Handle None or non-string input safely
    if text is None:
        result = QuestionResult(
            valid=False,
            question=None,
            reason="Empty transcription (received None)",
            raw_text=None,
        )
        _log_result(raw_str, result, debug)
        return result

    if not isinstance(text, str):
        result = QuestionResult(
            valid=False,
            question=None,
            reason=f"Invalid input type: expected str, received {type(text).__name__}",
            raw_text=str(text),
        )
        _log_result(raw_str, result, debug)
        return result

    # 1. Normalize
    normalized = normalize_text(text)

    # 2. Validate
    is_valid, reason = validate_text(normalized)

    if is_valid:
        result = QuestionResult(
            valid=True,
            question=normalized,
            reason=None,
            raw_text=text,
        )
    else:
        result = QuestionResult(
            valid=False,
            question=None,
            reason=reason,
            raw_text=text,
        )

    _log_result(raw_str, result, debug)
    return result


def _log_result(raw_text: Optional[str], result: QuestionResult, debug: bool = False) -> None:
    """Log diagnostic information when in debug mode."""
    status_str = "VALID" if result.valid else f"INVALID - {result.reason}"
    log_msg = (
        f"\nRAW WHISPER TEXT: {raw_text!r}\n"
        f"PROCESSED QUESTION: {result.question!r}\n"
        f"STATUS: {status_str}"
    )
    if debug:
        logger.info(log_msg)
    else:
        logger.debug(log_msg)


def run_demo() -> None:
    """Run demonstration test cases for manual verification."""
    demo_inputs = [
        "What is machine learning?",
        "   What is machine learning??  ",
        "What    is     machine learning?",
        "What is machine learning???",
        "Hello!!!!",
        "",
        "   ",
        None,
        "?",
        "ok",
        "What is quantum entanglement?",
        "Who is Dostoevsky?",
        "How does photosynthesis work?",
        "a" * 501,
        "@@@@####$$$$%%%%",
        "aaaaaaa",
    ]

    print("=" * 40)
    print("QUESTION PROCESSOR TEST SUITE DEMO")
    print("=" * 40)

    for sample in demo_inputs:
        res = process_question(sample)
        print(f"\nRaw input:\n{sample!r}")
        print(f"\nProcessed:\n{res.question}")
        print(f"\nValid:\n{res.valid}")
        print(f"\nReason:\n{res.reason}")
        print("-" * 40)

    print("\n" + "=" * 40)
    print("END OF DEMO")
    print("=" * 40)


if __name__ == "__main__":
    import sys

    if len(sys.argv) > 1 and sys.argv[1] == "--demo":
        run_demo()
    elif sys.stdin.isatty():
        print("=" * 40)
        print("QUESTION PROCESSOR INTERACTIVE TEST")
        print("=" * 40)
        print("Type a question and press Enter (or press Ctrl+C to exit):\n")
        try:
            while True:
                user_input = input("Enter raw text: ")
                res = process_question(user_input, debug=True)
                print("\n" + "=" * 40)
                print("QUESTION PROCESSOR TEST")
                print("=" * 40)
                print(f"\nRaw input:\n{user_input}")
                print(f"\nProcessed:\n{res.question}")
                print(f"\nValid:\n{res.valid}")
                print(f"\nReason:\n{res.reason}")
                print("=" * 40 + "\n")
        except (KeyboardInterrupt, EOFError):
            print("\nExiting interactive test.")
    else:
        # Non-interactive mode: run demo
        run_demo()

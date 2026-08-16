"""Unit tests for Phase 1 Question Processor module."""

import pytest
from app.question.processor import (
    MAX_QUESTION_LENGTH,
    QuestionResult,
    normalize_text,
    process_question,
    validate_text,
)


class TestQuestionProcessor:
    """Test suite verifying Question Processor normalization, validation, and structured results."""

    # ----------------------------------------------------------------------
    # Core User Requirements Tests (TEST 1 to 10)
    # ----------------------------------------------------------------------

    def test_1_standard_question(self):
        """TEST 1: Standard clean question should be valid."""
        raw = "What is machine learning?"
        result = process_question(raw)
        assert result.valid is True
        assert result.question == "What is machine learning?"
        assert result.reason is None
        assert result.raw_text == raw

    def test_2_leading_trailing_whitespace(self):
        """TEST 2: Leading and trailing whitespace should be stripped."""
        raw = "   What is machine learning?   "
        result = process_question(raw)
        assert result.valid is True
        assert result.question == "What is machine learning?"
        assert result.reason is None

    def test_3_multiple_internal_spaces(self):
        """TEST 3: Multiple spaces between words should be collapsed to single spaces."""
        raw = "What    is    machine    learning?"
        result = process_question(raw)
        assert result.valid is True
        assert result.question == "What is machine learning?"
        assert result.reason is None

    def test_4_repeated_punctuation(self):
        """TEST 4: Repeated punctuation marks should be collapsed."""
        raw = "What is machine learning???"
        result = process_question(raw)
        assert result.valid is True
        assert result.question == "What is machine learning?"
        assert result.reason is None

    def test_5_empty_string(self):
        """TEST 5: Empty string must be rejected safely without crashing."""
        raw = ""
        result = process_question(raw)
        assert result.valid is False
        assert result.question is None
        assert "Empty transcription" in (result.reason or "")

    def test_6_whitespace_only(self):
        """TEST 6: Whitespace-only string must be rejected safely."""
        raw = "   "
        result = process_question(raw)
        assert result.valid is False
        assert result.question is None
        assert "Empty transcription" in (result.reason or "")

    def test_7_none_input(self):
        """TEST 7: None input must be rejected safely without crashing."""
        result = process_question(None)
        assert result.valid is False
        assert result.question is None
        assert "None" in (result.reason or "")

    def test_8_uncommon_scientific_words(self):
        """TEST 8: Scientific terms like 'quantum entanglement' must remain valid."""
        raw = "What is quantum entanglement?"
        result = process_question(raw)
        assert result.valid is True
        assert result.question == "What is quantum entanglement?"
        assert result.reason is None

    def test_9_geography_question(self):
        """TEST 9: Standard geography question must be valid."""
        raw = "What is the capital of France?"
        result = process_question(raw)
        assert result.valid is True
        assert result.question == "What is the capital of France?"
        assert result.reason is None

    def test_10_exceeding_max_length(self):
        """TEST 10: Input exceeding MAX_QUESTION_LENGTH must be rejected with explanation."""
        raw = "What is " + ("very " * 120) + "long question?"
        assert len(raw) > MAX_QUESTION_LENGTH
        result = process_question(raw)
        assert result.valid is False
        assert result.question is None
        assert "exceeds maximum length" in (result.reason or "")

    # ----------------------------------------------------------------------
    # Punctuation & Normalization Edge Cases
    # ----------------------------------------------------------------------

    def test_exclamation_collapse(self):
        """Multiple exclamation points should collapse to a single mark."""
        raw = "Hello!!!!"
        result = process_question(raw)
        assert result.valid is True
        assert result.question == "Hello!"

    def test_space_before_punctuation_cleaned(self):
        """Spaces preceding question marks and commas should be cleaned."""
        raw = "   What is machine learning ??  "
        result = process_question(raw)
        assert result.valid is True
        assert result.question == "What is machine learning?"

    def test_contractions_preserved(self):
        """Apostrophes in contractions should be preserved."""
        raw = "What's the weather like today?"
        result = process_question(raw)
        assert result.valid is True
        assert result.question == "What's the weather like today?"

    def test_technical_symbols_preserved(self):
        """Technical symbols in legitimate questions (C++, E=mc^2) should be preserved."""
        raw = "Is C++ faster than Python?"
        result = process_question(raw)
        assert result.valid is True
        assert result.question == "Is C++ faster than Python?"

    # ----------------------------------------------------------------------
    # Whisper Hallucination & Garbage Detection
    # ----------------------------------------------------------------------

    def test_single_punctuation_rejected(self):
        """Single question mark or punctuation should be rejected as meaningless."""
        for invalid_char in ["?", "!", ".", ",", "???"]:
            result = process_question(invalid_char)
            assert result.valid is False
            assert result.question is None

    def test_single_isolated_letter_rejected(self):
        """Single isolated character should be rejected as noise artifact."""
        for letter in ["a", "I", "x"]:
            result = process_question(letter)
            assert result.valid is False
            assert result.question is None

    def test_valid_short_word_accepted(self):
        """Valid 2-letter spoken queries (e.g. 'ok', 'hi', 'why') should be accepted."""
        for word in ["ok", "hi", "Why?"]:
            result = process_question(word)
            assert result.valid is True

    def test_excessive_character_repetition(self):
        """Excessive repeated characters (hallucination loop) should be rejected."""
        raw = "aaaaaaa"
        result = process_question(raw)
        assert result.valid is False
        assert "repeated characters" in (result.reason or "")

    def test_excessive_symbol_noise(self):
        """Pure symbol strings or noise should be rejected."""
        raw = "@#$%^&*()_+{}[]"
        result = process_question(raw)
        assert result.valid is False
        assert result.question is None

    # ----------------------------------------------------------------------
    # Data Structure & Type Safety
    # ----------------------------------------------------------------------

    def test_structured_result_to_dict(self):
        """QuestionResult should serialize properly to dictionary."""
        result = process_question("What is machine learning?")
        d = result.to_dict()
        assert d == {
            "valid": True,
            "question": "What is machine learning?",
            "reason": None,
            "raw_text": "What is machine learning?",
        }

    def test_non_string_input_safety(self):
        """Non-string inputs (int, list, dict) should be safely rejected without crashing."""
        for bad_input in [12345, ["hello"], {"q": "test"}]:
            result = process_question(bad_input)
            assert result.valid is False
            assert result.question is None
            assert "Invalid input type" in (result.reason or "")

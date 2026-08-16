"""Unit tests for Phase 2 LLM Client module."""

from unittest.mock import MagicMock, patch
import pytest
import requests

from app.llm.client import LLMClient, LLMResponse, answer_question
from app.llm.config import LLMConfig, mask_secret


class TestLLMConfig:
    """Tests for LLM configuration loading and secret masking."""

    def test_mask_secret(self):
        assert mask_secret(None) == "<NOT CONFIGURED>"
        assert mask_secret("") == "<NOT CONFIGURED>"
        assert mask_secret("short") == "********"
        masked = mask_secret("AIzaSyB1234567890abcdef")
        assert masked.endswith("cdef")
        assert masked.startswith("****")
        assert "1234567890" not in masked

    def test_config_defaults(self):
        cfg = LLMConfig(provider="gemini", api_key="test-key")
        assert cfg.provider == "gemini"
        assert cfg.model == "gemini-3.5-flash-lite"
        assert cfg.timeout_seconds == 15.0
        assert cfg.max_output_tokens == 512


class TestLLMClientValidation:
    """Tests for client-side validation before making network calls."""

    def test_empty_question_rejected(self):
        client = LLMClient(config=LLMConfig(api_key="valid-key"))
        for empty_val in ["", "   ", "\n\t"]:
            res = client.answer_question(empty_val)
            assert res.success is False
            assert "cannot be empty" in (res.error or "")

    def test_missing_api_key_handled(self):
        client = LLMClient(config=LLMConfig(api_key=None))
        res = client.answer_question("What is machine learning?")
        assert res.success is False
        assert "API key is not configured" in (res.error or "")

    def test_unsupported_provider(self):
        client = LLMClient(config=LLMConfig(provider="unknown_provider", api_key="key"))
        res = client.answer_question("Hello?")
        assert res.success is False
        assert "Unsupported LLM provider" in (res.error or "")


class TestLLMClientMockedCalls:
    """Mocked tests for API responses, error handling, and latency."""

    @patch("requests.post")
    def test_gemini_success_response(self, mock_post):
        mock_resp = MagicMock()
        mock_resp.status_code = 200
        mock_resp.json.return_value = {
            "candidates": [
                {
                    "content": {
                        "parts": [{"text": "Machine learning is a subset of artificial intelligence."}]
                    }
                }
            ]
        }
        mock_post.return_value = mock_resp

        client = LLMClient(config=LLMConfig(provider="gemini", api_key="valid-key"))
        res = client.answer_question("What is machine learning?")

        assert res.success is True
        assert "subset of artificial intelligence" in res.answer
        assert res.error is None
        assert res.latency_seconds >= 0.0
        assert res.status_code == 200

    @patch("requests.post")
    def test_openai_success_response(self, mock_post):
        mock_resp = MagicMock()
        mock_resp.status_code = 200
        mock_resp.json.return_value = {
            "choices": [
                {
                    "message": {"content": "2 + 2 equals 4."}
                }
            ]
        }
        mock_post.return_value = mock_resp

        client = LLMClient(config=LLMConfig(provider="openai", api_key="sk-valid-key"))
        res = client.answer_question("What is 2 + 2?")

        assert res.success is True
        assert "4" in res.answer
        assert res.error is None

    @patch("requests.post")
    def test_authentication_error_gemini(self, mock_post):
        mock_resp = MagicMock()
        mock_resp.status_code = 400
        mock_resp.text = "API_KEY_INVALID"
        mock_post.return_value = mock_resp

        client = LLMClient(config=LLMConfig(provider="gemini", api_key="invalid-key"))
        res = client.answer_question("Hello?")

        assert res.success is False
        assert "Authentication error" in res.error

    @patch("requests.post")
    def test_rate_limit_error(self, mock_post):
        mock_resp = MagicMock()
        mock_resp.status_code = 429
        mock_resp.text = "RESOURCE_EXHAUSTED"
        mock_post.return_value = mock_resp

        client = LLMClient(config=LLMConfig(provider="gemini", api_key="valid-key"))
        res = client.answer_question("Hello?")

        assert res.success is False
        assert "Rate limit exceeded" in res.error

    @patch("requests.post")
    def test_timeout_handling(self, mock_post):
        mock_post.side_effect = requests.exceptions.Timeout("Request timed out")

        client = LLMClient(config=LLMConfig(provider="gemini", api_key="valid-key", timeout_seconds=5.0))
        res = client.answer_question("Hello?")

        assert res.success is False
        assert "timed out" in res.error

    @patch("requests.post")
    def test_connection_error_handling(self, mock_post):
        mock_post.side_effect = requests.exceptions.ConnectionError("Failed to resolve host")

        client = LLMClient(config=LLMConfig(provider="gemini", api_key="valid-key"))
        res = client.answer_question("Hello?")

        assert res.success is False
        assert "Unable to connect" in res.error

    @patch("requests.post")
    def test_empty_candidates_gemini(self, mock_post):
        mock_resp = MagicMock()
        mock_resp.status_code = 200
        mock_resp.json.return_value = {"candidates": []}
        mock_post.return_value = mock_resp

        client = LLMClient(config=LLMConfig(provider="gemini", api_key="valid-key"))
        res = client.answer_question("Hello?")

        assert res.success is False
        assert "no response candidates" in res.error

    def test_convenience_answer_question_function(self):
        res = answer_question("", config=LLMConfig(api_key="key"))
        assert res.success is False
        assert "cannot be empty" in res.error

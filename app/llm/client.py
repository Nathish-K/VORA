"""LLM Client module for VoiceForAll.

Provides an isolated, provider-agnostic interface for answering questions
via modern LLM APIs (Google Gemini, OpenAI, Groq) using standard HTTP REST.
"""

from __future__ import annotations

import logging
import time
from dataclasses import asdict, dataclass
from typing import Any, Optional

import requests

from app.llm.config import LLMConfig, mask_secret

logger = logging.getLogger(__name__)


@dataclass
class LLMResponse:
    """Structured response object returned by LLMClient."""

    success: bool
    answer: Optional[str] = None
    error: Optional[str] = None
    model: Optional[str] = None
    latency_seconds: float = 0.0
    status_code: Optional[int] = None

    def to_dict(self) -> dict[str, Any]:
        """Serialize response to dictionary."""
        return asdict(self)


class LLMClient:
    """Provider-agnostic client for sending questions to LLM services."""

    def __init__(self, config: Optional[LLMConfig] = None) -> None:
        self.config = config or LLMConfig.from_env()

    def answer_question(self, question: str) -> LLMResponse:
        """Send a validated question to the configured LLM provider and return the response.

        Args:
            question: The user query string to answer.

        Returns:
            LLMResponse: Structured response with answer, latency, and status.
        """
        # 1. Validate non-empty question
        if not question or not question.strip():
            return LLMResponse(
                success=False,
                error="Question cannot be empty.",
                model=self.config.model,
                latency_seconds=0.0,
            )

        # 2. Validate API key presence
        if not self.config.api_key:
            provider_env_map = {
                "gemini": "GEMINI_API_KEY",
                "openai": "OPENAI_API_KEY",
                "groq": "GROQ_API_KEY",
            }
            key_name = provider_env_map.get(self.config.provider, "LLM_API_KEY")
            return LLMResponse(
                success=False,
                error=f"LLM API key is not configured. Please set {key_name} in your .env file.",
                model=self.config.model,
                latency_seconds=0.0,
            )

        start_time = time.perf_counter()
        _log_request(self.config, question)

        try:
            if self.config.provider == "gemini":
                response = self._call_gemini(question.strip(), self.config)
            elif self.config.provider in ("openai", "groq"):
                response = self._call_openai_compatible(question.strip(), self.config)
            else:
                return LLMResponse(
                    success=False,
                    error=f"Unsupported LLM provider: '{self.config.provider}'",
                    model=self.config.model,
                    latency_seconds=0.0,
                )

            latency = round(time.perf_counter() - start_time, 2)
            response.latency_seconds = latency
            _log_response(response)
            return response

        except requests.exceptions.Timeout:
            latency = round(time.perf_counter() - start_time, 2)
            err_resp = LLMResponse(
                success=False,
                error=f"LLM request timed out after {self.config.timeout_seconds} seconds.",
                model=self.config.model,
                latency_seconds=latency,
            )
            _log_response(err_resp)
            return err_resp

        except requests.exceptions.ConnectionError:
            latency = round(time.perf_counter() - start_time, 2)
            err_resp = LLMResponse(
                success=False,
                error="Unable to connect to the LLM service. Please check your internet connection.",
                model=self.config.model,
                latency_seconds=latency,
            )
            _log_response(err_resp)
            return err_resp

        except requests.exceptions.RequestException as e:
            latency = round(time.perf_counter() - start_time, 2)
            err_resp = LLMResponse(
                success=False,
                error=f"Network error while communicating with LLM API: {e}",
                model=self.config.model,
                latency_seconds=latency,
            )
            _log_response(err_resp)
            return err_resp

        except Exception as e:
            latency = round(time.perf_counter() - start_time, 2)
            err_resp = LLMResponse(
                success=False,
                error=f"Unexpected error during LLM request: {e}",
                model=self.config.model,
                latency_seconds=latency,
            )
            _log_response(err_resp)
            return err_resp

    def _call_gemini(self, question: str, config: LLMConfig) -> LLMResponse:
        """Execute request against Google Gemini REST API with automatic model fallback."""
        candidate_models = [config.model]
        fallbacks = ["gemini-3.5-flash-lite", "gemini-flash-lite-latest", "gemini-3.1-flash-lite"]
        for fb in fallbacks:
            if fb not in candidate_models:
                candidate_models.append(fb)

        last_resp = None
        for current_model in candidate_models:
            resp = self._call_gemini_model(question, config, current_model)
            if resp.success:
                return resp
            # If invalid/unauthorized API key, stop trying
            if resp.status_code in (401, 403):
                return resp
            last_resp = resp
            logger.warning("Gemini model %s failed (%s). Attempting fallback...", current_model, resp.error)

        return last_resp or LLMResponse(
            success=False,
            error="All Gemini models failed.",
            model=config.model,
        )

    def _call_gemini_model(self, question: str, config: LLMConfig, model_name: str) -> LLMResponse:
        """Execute request against a specific Google Gemini model endpoint."""
        url = (
            f"https://generativelanguage.googleapis.com/v1beta/models/"
            f"{model_name}:generateContent?key={config.api_key}"
        )
        headers = {"Content-Type": "application/json"}
        payload = {
            "system_instruction": {
                "parts": [{"text": config.system_instruction}]
            },
            "contents": [
                {
                    "parts": [{"text": question}]
                }
            ],
            "generationConfig": {
                "temperature": config.temperature,
                "maxOutputTokens": config.max_output_tokens,
            },
        }

        res = requests.post(url, headers=headers, json=payload, timeout=config.timeout_seconds)

        if res.status_code == 200:
            data = res.json()
            try:
                candidates = data.get("candidates", [])
                if not candidates:
                    return LLMResponse(
                        success=False,
                        error="LLM returned no response candidates.",
                        model=model_name,
                        status_code=res.status_code,
                    )
                parts = candidates[0].get("content", {}).get("parts", [])
                text_parts = [p["text"] for p in parts if "text" in p and not p.get("thought", False)]
                if not text_parts:
                    text_parts = [p["text"] for p in parts if "text" in p]
                if not text_parts:
                    return LLMResponse(
                        success=False,
                        error="Received empty content from LLM service.",
                        model=model_name,
                        status_code=res.status_code,
                    )
                answer_text = "\n".join(text_parts).strip()
                return LLMResponse(
                    success=True,
                    answer=answer_text,
                    model=model_name,
                    status_code=res.status_code,
                )
            except (KeyError, IndexError, TypeError) as parse_err:
                return LLMResponse(
                    success=False,
                    error=f"Failed to parse Gemini response payload: {parse_err}",
                    model=model_name,
                    status_code=res.status_code,
                )
        elif res.status_code in (400, 401, 403):
            return LLMResponse(
                success=False,
                error="Authentication error: Invalid or unauthorized Gemini API key.",
                model=model_name,
                status_code=res.status_code,
            )
        elif res.status_code == 429:
            return LLMResponse(
                success=False,
                error="Rate limit exceeded. Please wait a moment before trying again.",
                model=model_name,
                status_code=res.status_code,
            )
        else:
            return LLMResponse(
                success=False,
                error=f"Gemini API error (HTTP {res.status_code}): {res.text[:200]}",
                model=model_name,
                status_code=res.status_code,
            )

    def _call_openai_compatible(self, question: str, config: LLMConfig) -> LLMResponse:
        """Execute request against OpenAI or Groq chat completions API."""
        if config.provider == "groq":
            url = "https://api.groq.com/openai/v1/chat/completions"
        else:
            url = "https://api.openai.com/v1/chat/completions"

        headers = {
            "Authorization": f"Bearer {config.api_key}",
            "Content-Type": "application/json",
        }
        payload = {
            "model": config.model,
            "messages": [
                {"role": "system", "content": config.system_instruction},
                {"role": "user", "content": question},
            ],
            "temperature": config.temperature,
            "max_tokens": config.max_output_tokens,
        }

        res = requests.post(url, headers=headers, json=payload, timeout=config.timeout_seconds)

        if res.status_code == 200:
            data = res.json()
            try:
                choices = data.get("choices", [])
                if not choices:
                    return LLMResponse(
                        success=False,
                        error="LLM returned no response choices.",
                        model=config.model,
                        status_code=res.status_code,
                    )
                answer_text = choices[0]["message"]["content"].strip()
                return LLMResponse(
                    success=True,
                    answer=answer_text,
                    model=config.model,
                    status_code=res.status_code,
                )
            except (KeyError, IndexError, TypeError) as parse_err:
                return LLMResponse(
                    success=False,
                    error=f"Failed to parse chat completion response: {parse_err}",
                    model=config.model,
                    status_code=res.status_code,
                )
        elif res.status_code in (401, 403):
            return LLMResponse(
                success=False,
                error=f"Authentication error: Invalid or unauthorized {config.provider.title()} API key.",
                model=config.model,
                status_code=res.status_code,
            )
        elif res.status_code == 429:
            return LLMResponse(
                success=False,
                error="Rate limit exceeded. Please wait a moment before trying again.",
                model=config.model,
                status_code=res.status_code,
            )
        else:
            return LLMResponse(
                success=False,
                error=f"{config.provider.title()} API error (HTTP {res.status_code}): {res.text[:200]}",
                model=config.model,
                status_code=res.status_code,
            )


def answer_question(question: str, config: Optional[LLMConfig] = None) -> LLMResponse:
    """Convenience function to initialize client and answer a question string."""
    client = LLMClient(config=config)
    return client.answer_question(question)


def _log_request(config: LLMConfig, question: str) -> None:
    """Format and record outgoing LLM request diagnostics."""
    logger.debug(
        "\n========================================\n"
        "LLM REQUEST\n"
        "========================================\n"
        "Provider: %s\n"
        "Model: %s\n"
        "API Key: %s\n"
        "Question length: %d chars\n"
        "========================================",
        config.provider,
        config.model,
        mask_secret(config.api_key),
        len(question),
    )


def _log_response(response: LLMResponse) -> None:
    """Format and record incoming LLM response diagnostics."""
    ans_len = len(response.answer) if response.answer else 0
    status_str = "SUCCESS" if response.success else f"FAILED ({response.error})"
    logger.debug(
        "\n========================================\n"
        "LLM RESPONSE\n"
        "========================================\n"
        "Status: %s\n"
        "Model: %s\n"
        "Latency: %.2f seconds\n"
        "Response length: %d chars\n"
        "========================================",
        status_str,
        response.model,
        response.latency_seconds,
        ans_len,
    )

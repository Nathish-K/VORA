"""Configuration management for LLM API integration in VoiceForAll."""

from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path
from typing import Optional

DEFAULT_SYSTEM_INSTRUCTION = (
    "You are a helpful, friendly voice assistant called 'Voice for All'. "
    "Provide clear, accurate, and concise answers suitable for spoken communication. "
    "Explain technical concepts in simple, beginner-friendly terms. "
    "Keep responses focused and avoid unnecessarily long prose. "
    "If you do not know something or if a request is ambiguous, admit it honestly. "
    "Do not pretend to perform physical actions or execute commands."
)


def mask_secret(secret: Optional[str]) -> str:
    """Safely mask sensitive credentials for logging (e.g. '********abcd')."""
    if not secret:
        return "<NOT CONFIGURED>"
    if len(secret) <= 8:
        return "********"
    return f"{'*' * (len(secret) - 4)}{secret[-4:]}"


def load_env_file(env_path: Optional[Path | str] = None) -> dict[str, str]:
    """Parse a .env file into a dictionary without requiring external packages."""
    if env_path is None:
        env_path = Path(".env")
    else:
        env_path = Path(env_path)

    env_vars: dict[str, str] = {}
    if not env_path.is_file():
        return env_vars

    with open(env_path, "r", encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if not line or line.startswith("#"):
                continue
            if "=" in line:
                key, val = line.split("=", 1)
                key = key.strip()
                val = val.strip().strip("'\"")
                env_vars[key] = val
                # Populate os.environ if not already set by system
                if key not in os.environ:
                    os.environ[key] = val

    return env_vars


@dataclass
class LLMConfig:
    """Holds configuration parameters for LLM client requests."""

    provider: str = "gemini"
    api_key: Optional[str] = None
    model: str = "gemini-3.5-flash-lite"
    timeout_seconds: float = 15.0
    max_output_tokens: int = 512
    temperature: float = 0.7
    system_instruction: str = DEFAULT_SYSTEM_INSTRUCTION

    @classmethod
    def from_env(cls, env_file: Optional[str | Path] = None) -> LLMConfig:
        """Load LLM configuration from environment variables and .env file."""
        load_env_file(env_file)

        provider = os.getenv("LLM_PROVIDER", "gemini").strip().lower()

        # Check provider-specific API keys with fallback to generic LLM_API_KEY
        api_key = None
        if provider == "gemini":
            api_key = os.getenv("GEMINI_API_KEY") or os.getenv("LLM_API_KEY")
            default_model = "gemini-3.5-flash-lite"
        elif provider == "openai":
            api_key = os.getenv("OPENAI_API_KEY") or os.getenv("LLM_API_KEY")
            default_model = "gpt-4o-mini"
        elif provider == "groq":
            api_key = os.getenv("GROQ_API_KEY") or os.getenv("LLM_API_KEY")
            default_model = "llama-3.3-70b-versatile"
        else:
            api_key = os.getenv("LLM_API_KEY")
            default_model = "gemini-3.5-flash-lite"

        # Clean API key
        if api_key:
            api_key = api_key.strip()
            if not api_key:
                api_key = None

        model = os.getenv("LLM_MODEL", default_model).strip()

        try:
            timeout_seconds = float(os.getenv("LLM_TIMEOUT_SECONDS", "15.0"))
        except ValueError:
            timeout_seconds = 15.0

        try:
            max_output_tokens = int(os.getenv("LLM_MAX_OUTPUT_TOKENS", "512"))
        except ValueError:
            max_output_tokens = 512

        try:
            temperature = float(os.getenv("LLM_TEMPERATURE", "0.7"))
        except ValueError:
            temperature = 0.7

        return cls(
            provider=provider,
            api_key=api_key,
            model=model,
            timeout_seconds=timeout_seconds,
            max_output_tokens=max_output_tokens,
            temperature=temperature,
        )

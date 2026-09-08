"""
Command Interpreter Module (Phase 13.1)
--------------------------------------
Analyzes transcribed text produced by Whisper and deterministically classifies it into:
1. "command": Supported device commands (open_app, flashlight_on, flashlight_off).
2. "question": General knowledge queries and informational prompts.
3. "unknown": Ambiguous, incomplete, or unsupported inputs.

Design Constraints:
- Pure Python standard library.
- Fast, offline, deterministic pattern matching.
- Independent of Android, Whisper, Gemini, and HTTP networking.
"""

from __future__ import annotations

import re
from typing import Any, Dict, Optional, Tuple


class CommandInterpreter:
    """
    Interprets natural language text and extracts structured intents
    and device command payloads.
    """

    # Supported application keys and alias patterns (sorted for precise matching)
    SUPPORTED_APPS: Dict[str, list[str]] = {
        "maps": [
            r"\bgoogle\s*maps?\b",
            r"\bgooglemap\b",
            r"\bgooglemaps\b",
            r"\bgmaps?\b",
            r"\bmaps?\b",
        ],
        "chrome": [
            r"\bgoogle\s+chrome\b",
            r"\bchrome\b",
        ],
        "google": [
            r"\bgoogle\s+search\b",
            r"\bgoogle\s+app\b",
            r"\bgoogle\b",
        ],
        "spotify": [
            r"\bspotify\b",
        ],
        "youtube": [
            r"\byoutube\b",
            r"\byou\s+tube\b",
        ],
        "whatsapp": [
            r"\bwhatsapp\b",
            r"\bwhats\s+app\b",
        ],
    }

    # Conversational filler prefixes
    _CONVERSATIONAL_PREFIXES = (
        r"^(?:(?:hey|hi|hello|ok|okay|please|kindly|can\s+you(?:\s+please)?|"
        r"could\s+you(?:\s+please)?|would\s+you(?:\s+please)?|will\s+you(?:\s+please)?|"
        r"i\s+want\s+you\s+to|help\s+me(?:\s+to)?|go\s+ahead\s+and)\s+)+"
    )

    # Conversational filler suffixes
    _CONVERSATIONAL_SUFFIXES = (
        r"(?:\s+(?:please|for\s+me|now|quickly|thanks|thank\s+you))+$"
    )

    # Open app verb triggers
    _OPEN_VERBS = r"(?:open(?:\s+up)?|launch|start|run)"

    # Flashlight state ON regex patterns
    _FLASHLIGHT_ON_PATTERNS = [
        re.compile(r"\b(?:turn|switch)\s+on\s+(?:the\s+)?(?:flashlight|torch|flash\s*light)\b", re.IGNORECASE),
        re.compile(r"\b(?:turn|switch)\s+(?:the\s+)?(?:flashlight|torch|flash\s*light)\s+on\b", re.IGNORECASE),
        re.compile(r"\b(?:enable|activate)\s+(?:the\s+)?(?:flashlight|torch|flash\s*light)\b", re.IGNORECASE),
        re.compile(r"\b(?:flashlight|torch|flash\s*light)\s+on\b", re.IGNORECASE),
    ]

    # Flashlight state OFF regex patterns
    _FLASHLIGHT_OFF_PATTERNS = [
        re.compile(r"\b(?:turn|switch)\s+off\s+(?:the\s+)?(?:flashlight|torch|flash\s*light)\b", re.IGNORECASE),
        re.compile(r"\b(?:turn|switch)\s+(?:the\s+)?(?:flashlight|torch|flash\s*light)\s+off\b", re.IGNORECASE),
        re.compile(r"\b(?:disable|deactivate)\s+(?:the\s+)?(?:flashlight|torch|flash\s*light)\b", re.IGNORECASE),
        re.compile(r"\b(?:flashlight|torch|flash\s*light)\s+off\b", re.IGNORECASE),
    ]

    # Interrogative Wh- question starters
    _WH_QUESTION_STARTERS = re.compile(
        r"^(?:what(?:'s|s)?|who(?:'s|s)?|where(?:'s|s)?|when(?:'s|s)?|why(?:'s|s)?|"
        r"how(?:'s|s)?|which|whose|whom)\b",
        re.IGNORECASE,
    )

    # Informational / explanation request verbs
    _EXPLANATION_STARTERS = re.compile(
        r"^(?:explain|describe|define|summarize|meaning\s+of|tell\s+me(?:\s+about)?|"
        r"give\s+me\s+(?:information|details|an\s+explanation|examples?)\s+(?:on|about)?)\b",
        re.IGNORECASE,
    )

    # Auxiliary verb question patterns (Auxiliary + Subject pronoun/noun)
    _AUXILIARY_QUESTION_STARTERS = re.compile(
        r"^(?:(?:is|are|was|were|am)\s+(?:you|he|she|it|we|they|there|this|that|these|those|[a-z]+)\b|"
        r"(?:do|does|did)\s+(?:you|he|she|it|we|they|there|this|that|[a-z]+\s+[a-z]+)\b|"
        r"(?:have|has|had)\s+(?:you|he|she|it|we|they|there)\b|"
        r"(?:can|could|will|would|shall|should|may|might|must)\s+(?:you|he|she|it|we|they|there)\b)",
        re.IGNORECASE,
    )

    def interpret(self, text: Any) -> Dict[str, Any]:
        """
        Interprets input text and returns a structured dictionary classification.

        Args:
            text: Raw input string from speech recognition or user input.

        Returns:
            Dict[str, Any]: Structured dictionary with classification:
                - Command: {"type": "command", "action": "...", ["app": "..."]}
                - Question: {"type": "question", "text": "..."}
                - Unknown: {"type": "unknown", "text": "..."}
        """
        # 1. Safe handling for None, non-string, or empty/whitespace input
        if text is None or not isinstance(text, str):
            return {"type": "unknown", "text": ""}

        clean_text = text.strip()
        if not clean_text:
            return {"type": "unknown", "text": ""}

        # 2. Check for supported commands FIRST (Commands take priority over questions)
        cmd_result = self._match_command(clean_text)
        if cmd_result is not None:
            return cmd_result

        # 3. Check for questions
        if self._is_question(clean_text):
            return {
                "type": "question",
                "text": clean_text,
            }

        # 4. Fallback to unknown
        return {
            "type": "unknown",
            "text": clean_text,
        }

    def _normalize_for_matching(self, text: str) -> str:
        """
        Strips surrounding punctuation, collapses whitespace, and lowercases text.
        """
        # Collapse multiple whitespace
        collapsed = re.sub(r"\s+", " ", text).strip().lower()
        # Strip outer punctuation (?, !, ., etc.)
        stripped = re.sub(r"^[^\w]+|[^\w]+$", "", collapsed)
        return stripped

    def _match_command(self, raw_text: str) -> Optional[Dict[str, Any]]:
        """
        Matches text against supported device command patterns.
        """
        norm = self._normalize_for_matching(raw_text)
        if not norm:
            return None

        # Check Flashlight commands
        # 1. Flashlight OFF (check first to avoid 'off' colliding with other tokens)
        for pattern in self._FLASHLIGHT_OFF_PATTERNS:
            if pattern.search(norm):
                return {
                    "type": "command",
                    "action": "flashlight_off",
                }

        # 2. Flashlight ON
        for pattern in self._FLASHLIGHT_ON_PATTERNS:
            if pattern.search(norm):
                return {
                    "type": "command",
                    "action": "flashlight_on",
                }

        # Check Call Contact command (call_contact)
        call_match = self._match_call_contact(norm)
        if call_match is not None:
            return call_match

        # Check Search / Media Play commands (google_search, spotify_play, youtube_play)
        search_media_match = self._match_search_or_play(norm)
        if search_media_match is not None:
            return search_media_match

        # Check Open App command
        app_match = self._match_open_app(norm)
        if app_match is not None:
            return {
                "type": "command",
                "action": "open_app",
                "app": app_match,
            }

        return None

    def _match_call_contact(self, norm_text: str) -> Optional[Dict[str, Any]]:
        """
        Determines if normalized text represents a call contact command
        (call_contact).
        """
        stripped = norm_text
        stripped = re.sub(self._CONVERSATIONAL_PREFIXES, "", stripped, flags=re.IGNORECASE).strip()
        stripped = re.sub(self._CONVERSATIONAL_SUFFIXES, "", stripped, flags=re.IGNORECASE).strip()

        if not stripped:
            return None

        # 1. "make a (phone) call to <contact>" / "place a call to <contact>"
        m = re.search(r"^(?:make|place)\s+(?:a\s+)?(?:phone\s+)?call\s+to\s+(.+)$", stripped, re.IGNORECASE)
        if m and m.group(1).strip():
            return {"type": "command", "action": "call_contact", "contact": m.group(1).strip()}

        # 2. "call <contact>" or "phone <contact>" or "dial <contact>"
        m = re.search(r"^(?:call|phone|dial)\s+(.+)$", stripped, re.IGNORECASE)
        if m and m.group(1).strip():
            contact = m.group(1).strip()
            if not contact.startswith("off "):
                return {"type": "command", "action": "call_contact", "contact": contact}

        return None

    def _match_search_or_play(self, norm_text: str) -> Optional[Dict[str, Any]]:
        """
        Determines if normalized text represents a search or media play command
        (google_search, spotify_play, youtube_play).
        """
        stripped = norm_text
        stripped = re.sub(self._CONVERSATIONAL_PREFIXES, "", stripped, flags=re.IGNORECASE).strip()
        stripped = re.sub(self._CONVERSATIONAL_SUFFIXES, "", stripped, flags=re.IGNORECASE).strip()

        if not stripped:
            return None

        # Spotify Play / Search
        m = re.search(r"^(?:play|search)\s+(.*?)\s+on\s+spotify$", stripped, re.IGNORECASE)
        if m and m.group(1).strip():
            return {"type": "command", "action": "spotify_play", "query": m.group(1).strip()}

        m = re.search(r"^search\s+spotify\s+for\s+(.*?)$", stripped, re.IGNORECASE)
        if m and m.group(1).strip():
            return {"type": "command", "action": "spotify_play", "query": m.group(1).strip()}

        # YouTube Play / Search
        m = re.search(r"^(?:play|search)\s+(.*?)\s+on\s+youtube$", stripped, re.IGNORECASE)
        if m and m.group(1).strip():
            return {"type": "command", "action": "youtube_play", "query": m.group(1).strip()}

        m = re.search(r"^search\s+youtube\s+for\s+(.*?)$", stripped, re.IGNORECASE)
        if m and m.group(1).strip():
            return {"type": "command", "action": "youtube_play", "query": m.group(1).strip()}

        # Google Search
        m = re.search(r"^search\s+google\s+for\s+(.*?)$", stripped, re.IGNORECASE)
        if m and m.group(1).strip():
            return {"type": "command", "action": "google_search", "query": m.group(1).strip()}

        m = re.search(r"^google\s+search\s+(.*?)$", stripped, re.IGNORECASE)
        if m and m.group(1).strip():
            return {"type": "command", "action": "google_search", "query": m.group(1).strip()}

        m = re.search(r"^search\s+(?:for\s+)?(.*?)\s+on\s+google$", stripped, re.IGNORECASE)
        if m and m.group(1).strip():
            return {"type": "command", "action": "google_search", "query": m.group(1).strip()}

        return None

    def _match_open_app(self, norm_text: str) -> Optional[str]:
        """
        Determines if the normalized text represents a valid open_app command
        for a supported application.
        """
        # Strip conversational prefix and suffix
        stripped = norm_text
        stripped = re.sub(self._CONVERSATIONAL_PREFIXES, "", stripped, flags=re.IGNORECASE).strip()
        stripped = re.sub(self._CONVERSATIONAL_SUFFIXES, "", stripped, flags=re.IGNORECASE).strip()

        if not stripped:
            return None

        # Identify which supported app is referenced (if any)
        detected_app: Optional[str] = None
        matched_span: Optional[Tuple[int, int]] = None

        for app_name, patterns in self.SUPPORTED_APPS.items():
            for pat in patterns:
                m = re.search(pat, stripped, re.IGNORECASE)
                if m:
                    detected_app = app_name
                    matched_span = m.span()
                    break
            if detected_app:
                break

        if not detected_app or matched_span is None:
            return None

        # Examine the text structure around the app name
        before_app = stripped[:matched_span[0]].strip()
        after_app = stripped[matched_span[1]:].strip()

        # Clean trailing app/application qualifiers (e.g. "spotify app" -> "")
        after_app = re.sub(r"^(?:the\s+)?app(?:lication)?\b", "", after_app, flags=re.IGNORECASE).strip()
        after_app = re.sub(self._CONVERSATIONAL_SUFFIXES, "", after_app, flags=re.IGNORECASE).strip()

        # Clean leading article from before_app (e.g. "open the spotify" -> before_app="open the")
        before_clean = re.sub(r"\b(?:the|an|a)\s*$", "", before_app, flags=re.IGNORECASE).strip()

        # Case A: Explicit open action verb before the app ("open", "launch", "start", "run")
        if re.search(rf"^{self._OPEN_VERBS}$", before_clean, re.IGNORECASE):
            # Only valid if there's no unexpected trailing text after the app name/app qualifier
            if not after_app:
                return detected_app

        # Case B: Isolated app name or app alias utterance (e.g., "Spotify", "Spotify app", "Google Maps")
        if not before_clean and not after_app:
            return detected_app

        # Case C: Conversational "open the <app> app" with remaining phrasing
        if re.search(rf"\b{self._OPEN_VERBS}\b", before_clean, re.IGNORECASE) and not after_app:
            return detected_app

        return None

    def _is_question(self, text: str) -> bool:
        """
        Determines whether the text constitutes a general question or knowledge inquiry.
        """
        norm = self._normalize_for_matching(text)
        if not norm:
            return False

        # Ends with question mark in original text
        if text.strip().endswith("?"):
            return True

        # Strip conversational prefix to inspect main intent
        stripped = re.sub(self._CONVERSATIONAL_PREFIXES, "", norm, flags=re.IGNORECASE).strip()

        # Check for interrogative starters or explanation request verbs
        if (
            self._WH_QUESTION_STARTERS.search(stripped)
            or self._WH_QUESTION_STARTERS.search(norm)
            or self._EXPLANATION_STARTERS.search(stripped)
            or self._EXPLANATION_STARTERS.search(norm)
            or self._AUXILIARY_QUESTION_STARTERS.search(stripped)
            or self._AUXILIARY_QUESTION_STARTERS.search(norm)
        ):
            return True

        return False


def interpret(text: Any) -> Dict[str, Any]:
    """
    Convenience function to interpret text using a default CommandInterpreter instance.
    """
    interpreter = CommandInterpreter()
    return interpreter.interpret(text)

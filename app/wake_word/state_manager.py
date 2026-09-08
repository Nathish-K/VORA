"""
Wake Word State Manager Module
------------------------------
Manages state transitions, timeouts, and duplicate wake word suppression
for the "Hey Jarvis" activation lifecycle.
"""

from __future__ import annotations

from enum import Enum, unique
import time
from typing import Optional


@unique
class WakeWordState(str, Enum):
    """Canonical lifecycle states for wake-word activated assistant."""
    WAKE_WORD_WAITING = "WAKE_WORD_WAITING"
    WAKE_WORD_DETECTED = "WAKE_WORD_DETECTED"
    ACKNOWLEDGING = "ACKNOWLEDGING"
    LISTENING_FOR_REQUEST = "LISTENING_FOR_REQUEST"
    PROCESSING = "PROCESSING"
    SPEAKING = "SPEAKING"
    ERROR = "ERROR"


class WakeWordStat
eManager:
    """
    State machine coordinating wake word detection, acknowledgement,
    request listening window, and return to waiting mode.
    """

    DEFAULT_REQUEST_TIMEOUT_SECONDS: float = 8.0

    def __init__(self, request_timeout: float = DEFAULT_REQUEST_TIMEOUT_SECONDS) -> None:
        self.state: WakeWordState = WakeWordState.WAKE_WORD_WAITING
        self.request_timeout: float = request_timeout
        self._state_start_time: float = time.time()
        self.acknowledgement_text: str = "Yes boss, how can I help you?"

    def transition_to(self, new_state: WakeWordState) -> None:
        """Transitions state machine to a new state and resets state timer."""
        self.state = new_state
        self._state_start_time = time.time()

    def handle_wake_word_detected(self) -> bool:
        """
        Processes a wake word detection event.
        Ignores duplicate wake words while the assistant is already active.

        Returns:
            bool: True if wake word successfully activated the assistant; False if ignored.
        """
        if self.state != WakeWordState.WAKE_WORD_WAITING:
            # Ignore duplicate wake words while acknowledging, listening, processing, or speaking
            return False

        self.transition_to(WakeWordState.WAKE_WORD_DETECTED)
        return True

    def start_acknowledging(self) -> str:
        """Transitions to ACKNOWLEDGING state and returns the canonical response string."""
        self.transition_to(WakeWordState.ACKNOWLEDGING)
        return self.acknowledgement_text

    def start_listening_for_request(self) -> None:
        """Transitions to LISTENING_FOR_REQUEST after acknowledgement completes."""
        self.transition_to(WakeWordState.LISTENING_FOR_REQUEST)

    def start_processing(self) -> None:
        """Transitions to PROCESSING state while NLP/Gemini/DeviceClient runs."""
        self.transition_to(WakeWordState.PROCESSING)

    def start_speaking(self) -> None:
        """Transitions to SPEAKING state while assistant delivers speech answer."""
        self.transition_to(WakeWordState.SPEAKING)

    def return_to_waiting(self) -> None:
        """Returns to passive WAKE_WORD_WAITING mode."""
        self.transition_to(WakeWordState.WAKE_WORD_WAITING)

    def is_request_timed_out(self) -> bool:
        """Checks if the request listening window has exceeded the 8-second limit."""
        if self.state != WakeWordState.LISTENING_FOR_REQUEST:
            return False
        return (time.time() - self._state_start_time) > self.request_timeout

    def is_active(self) -> bool:
        """Returns True if the assistant is currently in an active conversation cycle."""
        return self.state != WakeWordState.WAKE_WORD_WAITING

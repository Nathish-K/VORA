"""
Pytest Suite for Command Interpreter (Phase 13.1)
-----------------------------------------------
Integrates CommandInterpreter tests directly into the tests/ suite.
"""

import pytest
from app.nlp.command_interpreter import CommandInterpreter


class TestCommandInterpreterSuite:
    """Pytest test suite for CommandInterpreter."""

    @pytest.fixture(autouse=True)
    def setup_interpreter(self) -> None:
        self.interpreter = CommandInterpreter()

    # --- Group 1: Open App ---
    def test_open_spotify(self) -> None:
        result = self.interpreter.interpret("Open Spotify")
        assert result == {"type": "command", "action": "open_app", "app": "spotify"}

    def test_launch_youtube(self) -> None:
        result = self.interpreter.interpret("Launch YouTube")
        assert result == {"type": "command", "action": "open_app", "app": "youtube"}

    def test_please_open_whatsapp(self) -> None:
        result = self.interpreter.interpret("Please open WhatsApp")
        assert result == {"type": "command", "action": "open_app", "app": "whatsapp"}

    def test_open_google_maps(self) -> None:
        result = self.interpreter.interpret("Open Google Maps")
        assert result == {"type": "command", "action": "open_app", "app": "maps"}

    def test_open_spotify_app_variation(self) -> None:
        result = self.interpreter.interpret("Open the Spotify app")
        assert result == {"type": "command", "action": "open_app", "app": "spotify"}

    def test_start_spotify(self) -> None:
        result = self.interpreter.interpret("Start Spotify")
        assert result == {"type": "command", "action": "open_app", "app": "spotify"}

    # --- Group 2: Flashlight ---
    def test_flashlight_on(self) -> None:
        result = self.interpreter.interpret("Turn on the flashlight")
        assert result == {"type": "command", "action": "flashlight_on"}

    def test_flashlight_off(self) -> None:
        result = self.interpreter.interpret("Switch off the flashlight")
        assert result == {"type": "command", "action": "flashlight_off"}

    def test_torch_on(self) -> None:
        result = self.interpreter.interpret("Turn the torch on")
        assert result == {"type": "command", "action": "flashlight_on"}

    def test_torch_off(self) -> None:
        result = self.interpreter.interpret("Turn the torch off")
        assert result == {"type": "command", "action": "flashlight_off"}

    def test_enable_flashlight(self) -> None:
        result = self.interpreter.interpret("Enable flashlight")
        assert result == {"type": "command", "action": "flashlight_on"}

    def test_disable_flashlight(self) -> None:
        result = self.interpreter.interpret("Disable flashlight")
        assert result == {"type": "command", "action": "flashlight_off"}

    # --- Group 3: Questions ---
    def test_question_python(self) -> None:
        result = self.interpreter.interpret("What is Python?")
        assert result == {"type": "question", "text": "What is Python?"}

    def test_question_machine_learning(self) -> None:
        result = self.interpreter.interpret("How does machine learning work?")
        assert result == {"type": "question", "text": "How does machine learning work?"}

    def test_question_recursion(self) -> None:
        result = self.interpreter.interpret("Explain recursion")
        assert result == {"type": "question", "text": "Explain recursion"}

    def test_question_einstein(self) -> None:
        result = self.interpreter.interpret("Who is Albert Einstein?")
        assert result == {"type": "question", "text": "Who is Albert Einstein?"}

    def test_question_why_sky_blue(self) -> None:
        result = self.interpreter.interpret("Why is the sky blue?")
        assert result == {"type": "question", "text": "Why is the sky blue?"}

    # --- Group 4: Normalization ---
    def test_normalization_caps_spaces_spotify(self) -> None:
        result = self.interpreter.interpret(" OPEN SPOTIFY ")
        assert result == {"type": "command", "action": "open_app", "app": "spotify"}

    def test_normalization_all_caps_youtube(self) -> None:
        result = self.interpreter.interpret("OPEN YOUTUBE")
        assert result == {"type": "command", "action": "open_app", "app": "youtube"}

    def test_normalization_caps_flashlight(self) -> None:
        result = self.interpreter.interpret("  Turn ON the flashlight  ")
        assert result == {"type": "command", "action": "flashlight_on"}

    # --- Group 5: Unknown / Ambiguous ---
    def test_unknown_hello(self) -> None:
        result = self.interpreter.interpret("Hello")
        assert result == {"type": "unknown", "text": "Hello"}

    def test_unknown_do_something(self) -> None:
        result = self.interpreter.interpret("Do something")
        assert result == {"type": "unknown", "text": "Do something"}

    def test_missing_app_open(self) -> None:
        result = self.interpreter.interpret("Open")
        assert result == {"type": "unknown", "text": "Open"}

    def test_missing_app_launch_the_app(self) -> None:
        result = self.interpreter.interpret("Launch the app")
        assert result == {"type": "unknown", "text": "Launch the app"}

    def test_empty_string(self) -> None:
        result = self.interpreter.interpret("")
        assert result == {"type": "unknown", "text": ""}

    def test_whitespace_string(self) -> None:
        result = self.interpreter.interpret("   ")
        assert result == {"type": "unknown", "text": ""}

    def test_none_input(self) -> None:
        result = self.interpreter.interpret(None)
        assert result == {"type": "unknown", "text": ""}

    # --- Group 7: Call Contact ---
    def test_call_mom(self) -> None:
        result = self.interpreter.interpret("Call Mom")
        assert result == {"type": "command", "action": "call_contact", "contact": "mom"}

    def test_call_john_doe(self) -> None:
        result = self.interpreter.interpret("Call John Doe")
        assert result == {"type": "command", "action": "call_contact", "contact": "john doe"}

    def test_make_a_call_to_alice(self) -> None:
        result = self.interpreter.interpret("Please make a phone call to Alice")
        assert result == {"type": "command", "action": "call_contact", "contact": "alice"}

    def test_dial_phone_number(self) -> None:
        result = self.interpreter.interpret("Dial +1234567890")
        assert result == {"type": "command", "action": "call_contact", "contact": "+1234567890"}

    def test_phone_bob_please(self) -> None:
        result = self.interpreter.interpret("Phone Bob please")
        assert result == {"type": "command", "action": "call_contact", "contact": "bob"}


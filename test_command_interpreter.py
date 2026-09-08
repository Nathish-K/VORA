"""
Standalone Test Suite for Command Interpreter (Phase 13.1)
---------------------------------------------------------
Executes deterministic validation tests across all required groups:
1. Open App commands and alias mapping
2. Flashlight & Torch ON/OFF commands
3. Knowledge question queries
4. Normalization and case insensitivity
5. Unknown / ambiguous / incomplete inputs
6. Conversational phrasing and priority
"""

import sys
from typing import Any, Dict, List, Tuple
from app.nlp.command_interpreter import CommandInterpreter


def run_standalone_tests() -> int:
    """Executes all test groups and prints a formatted report."""
    interpreter = CommandInterpreter()

    test_cases: List[Tuple[str, Any, Dict[str, Any]]] = [
        # Group 1: Open App
        ("Open Spotify", "Open Spotify", {"type": "command", "action": "open_app", "app": "spotify"}),
        ("Launch YouTube", "Launch YouTube", {"type": "command", "action": "open_app", "app": "youtube"}),
        ("Open WhatsApp", "Please open WhatsApp", {"type": "command", "action": "open_app", "app": "whatsapp"}),
        ("Open Google Maps", "Open Google Maps", {"type": "command", "action": "open_app", "app": "maps"}),
        ("Open Googlemap", "Open googlemap", {"type": "command", "action": "open_app", "app": "maps"}),
        ("Open Google", "Open Google", {"type": "command", "action": "open_app", "app": "google"}),
        ("Launch Google Chrome", "Launch Google Chrome", {"type": "command", "action": "open_app", "app": "chrome"}),
        ("Open Spotify App", "Open the Spotify app", {"type": "command", "action": "open_app", "app": "spotify"}),
        ("Start Spotify", "Start Spotify", {"type": "command", "action": "open_app", "app": "spotify"}),

        # Group 2: Flashlight & Torch
        ("Flashlight ON", "Turn on the flashlight", {"type": "command", "action": "flashlight_on"}),
        ("Flashlight OFF", "Switch off the flashlight", {"type": "command", "action": "flashlight_off"}),
        ("Torch ON", "Turn the torch on", {"type": "command", "action": "flashlight_on"}),
        ("Torch OFF", "Turn the torch off", {"type": "command", "action": "flashlight_off"}),
        ("Enable Flashlight", "Enable flashlight", {"type": "command", "action": "flashlight_on"}),
        ("Disable Flashlight", "Disable flashlight", {"type": "command", "action": "flashlight_off"}),
        ("Direct Torch ON", "Torch on", {"type": "command", "action": "flashlight_on"}),
        ("Direct Torch OFF", "Torch off", {"type": "command", "action": "flashlight_off"}),

        # Group 3: Questions
        ("Python question", "What is Python?", {"type": "question", "text": "What is Python?"}),
        ("Machine learning question", "How does machine learning work?", {"type": "question", "text": "How does machine learning work?"}),
        ("Recursion question", "Explain recursion", {"type": "question", "text": "Explain recursion"}),
        ("Einstein question", "Who is Albert Einstein?", {"type": "question", "text": "Who is Albert Einstein?"}),
        ("Capital question", "What is the capital of India?", {"type": "question", "text": "What is the capital of India?"}),
        ("Sky blue question", "Why is the sky blue?", {"type": "question", "text": "Why is the sky blue?"}),

        # Group 4: Normalization
        ("Action normalization (Spotify caps/spaces)", " OPEN SPOTIFY ", {"type": "command", "action": "open_app", "app": "spotify"}),
        ("Action normalization (YouTube all-caps)", "OPEN YOUTUBE", {"type": "command", "action": "open_app", "app": "youtube"}),
        ("Action normalization (Flashlight ON spaces/caps)", "  Turn ON the flashlight  ", {"type": "command", "action": "flashlight_on"}),

        # Group 5: Unknown / Ambiguous / Incomplete
        ("Unknown input (Hello)", "Hello", {"type": "unknown", "text": "Hello"}),
        ("Unknown input (Do something)", "Do something", {"type": "unknown", "text": "Do something"}),
        ("Missing app (Open)", "Open", {"type": "unknown", "text": "Open"}),
        ("Missing app (Launch the app)", "Launch the app", {"type": "unknown", "text": "Launch the app"}),
        ("Empty string", "", {"type": "unknown", "text": ""}),
        ("Whitespace only", "   ", {"type": "unknown", "text": ""}),
        ("None input", None, {"type": "unknown", "text": ""}),

        # Group 6: Search & Media Play Commands
        ("Google Search", "Search Google for Python tutorials", {"type": "command", "action": "google_search", "query": "python tutorials"}),
        ("Spotify Play", "Play Believer on Spotify", {"type": "command", "action": "spotify_play", "query": "believer"}),
        ("YouTube Play", "Play Python tutorial on YouTube", {"type": "command", "action": "youtube_play", "query": "python tutorial"}),

        # Group 7: Call Contact Commands
        ("Call Mom", "Call Mom", {"type": "command", "action": "call_contact", "contact": "mom"}),
        ("Call John Doe", "Call John Doe", {"type": "command", "action": "call_contact", "contact": "john doe"}),
        ("Phone call to Alice", "Please make a phone call to Alice", {"type": "command", "action": "call_contact", "contact": "alice"}),
        ("Dial Number", "Dial +1234567890", {"type": "command", "action": "call_contact", "contact": "+1234567890"}),
        ("Phone Bob please", "Phone Bob please", {"type": "command", "action": "call_contact", "contact": "bob"}),

        # Group 8: Conversational Commands
        ("Conversational command (Can you open Spotify?)", "Can you open Spotify?", {"type": "command", "action": "open_app", "app": "spotify"}),
        ("Conversational command (Could you turn on the flashlight?)", "Could you turn on the flashlight?", {"type": "command", "action": "flashlight_on"}),
        ("Conversational command (Please launch YouTube for me)", "Please launch YouTube for me", {"type": "command", "action": "open_app", "app": "youtube"}),
    ]

    print("==================================================")
    print("VOICE FOR ALL -- COMMAND INTERPRETER TEST")
    print("==================================================")

    passed = 0
    failed = 0

    for name, input_val, expected in test_cases:
        actual = interpreter.interpret(input_val)
        if actual == expected:
            print(f"[PASS] {name}")
            passed += 1
        else:
            print(f"[FAIL] {name}")
            print(f"       Input:    {input_val!r}")
            print(f"       Expected: {expected}")
            print(f"       Actual:   {actual}")
            failed += 1

    print("\n------------------------------------------")
    print("RESULT")
    print("------------------------------------------")
    print(f"Passed: {passed}")
    print(f"Failed: {failed}\n")

    if failed == 0:
        print("ALL TESTS PASSED")
    else:
        print(f"TESTS FAILED: {failed} failed")
    print("==================================================")

    return 0 if failed == 0 else 1


# -------------------------------------------------------------------------
# Pytest Test Suite
# -------------------------------------------------------------------------

class TestCommandInterpreter:
    """Pytest suite for CommandInterpreter."""

    def setup_method(self) -> None:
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

    def test_open_googlemap(self) -> None:
        result = self.interpreter.interpret("Open googlemap")
        assert result == {"type": "command", "action": "open_app", "app": "maps"}

    def test_open_google(self) -> None:
        result = self.interpreter.interpret("Open Google")
        assert result == {"type": "command", "action": "open_app", "app": "google"}

    def test_open_google_chrome(self) -> None:
        result = self.interpreter.interpret("Launch Google Chrome")
        assert result == {"type": "command", "action": "open_app", "app": "chrome"}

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


if __name__ == "__main__":
    sys.exit(run_standalone_tests())

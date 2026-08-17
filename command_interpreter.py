"""
Command Interpreter Wrapper (Root-level convenience module)
----------------------------------------------------------
Re-exports CommandInterpreter and interpret from app.nlp.command_interpreter.
"""

from app.nlp.command_interpreter import CommandInterpreter, interpret

__all__ = ["CommandInterpreter", "interpret"]


if __name__ == "__main__":
    import json
    import sys

    interpreter = CommandInterpreter()
    print("=" * 50)
    print("VOICE FOR ALL — COMMAND INTERPRETER (INTERACTIVE)")
    print("=" * 50)
    print("Type input text and press Enter (or Ctrl+C to exit):\n")

    try:
        while True:
            text = input("Input > ").strip()
            result = interpreter.interpret(text)
            print(json.dumps(result, indent=2))
            print("-" * 50)
    except (KeyboardInterrupt, EOFError):
        print("\nExiting.")
        sys.exit(0)

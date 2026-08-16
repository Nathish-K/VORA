import sys
import os
from pathlib import Path

# Add project root to sys.path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import logging
from app.llm import answer_question, LLMConfig, mask_secret

# Configure logging for demonstration
logging.basicConfig(level=logging.INFO, format="%(message)s")


def run_manual_test():
    print("=" * 60)
    print(" [PHASE 2] - LLM API INTEGRATION TEST")
    print("=" * 60)

    config = LLMConfig.from_env()
    print(f"Provider : {config.provider}")
    print(f"Model    : {config.model}")
    print(f"API Key  : {mask_secret(config.api_key)}")
    print(f"Timeout  : {config.timeout_seconds}s")
    print("=" * 60)

    if not config.api_key:
        print("\n[!] NOTICE: No API key found in .env file.")
        print("To test real API calls:")
        print("  1. Open .env file")
        print("  2. Add your GEMINI_API_KEY=... or OPENAI_API_KEY=...")
        print("  3. Re-run: python scripts/test_llm.py\n")

    test_questions = [
        "What is 2 + 2?",
        "What is machine learning?",
        "What is a stack in data structures?",
    ]

    for q in test_questions:
        print(f"\nQuestion : {q}")
        response = answer_question(q, config=config)
        
        if response.success:
            print(f"Status   : SUCCESS")
            print(f"Model    : {response.model}")
            print(f"Latency  : {response.latency_seconds:.2f} seconds")
            print(f"Answer   :\n{response.answer}\n")
        else:
            print(f"Status   : FAILED")
            print(f"Latency  : {response.latency_seconds:.2f} seconds")
            print(f"Error    : {response.error}\n")
        print("-" * 60)


def run_interactive_mode():
    config = LLMConfig.from_env()
    print("=" * 60)
    print(" [PHASE 2] - LLM LIVE INTERACTIVE TEST")
    print(f" Model: {config.model} | Provider: {config.provider}")
    print("=" * 60)
    print("Type your question and press Enter (or press Ctrl+C to exit):\n")

    try:
        while True:
            q = input("Question: ").strip()
            if not q:
                continue
            print("Thinking...")
            res = answer_question(q, config=config)
            print("-" * 60)
            if res.success:
                print(f"Answer ({res.latency_seconds:.2f}s):\n{res.answer}")
            else:
                print(f"Error ({res.latency_seconds:.2f}s):\n{res.error}")
            print("=" * 60 + "\n")
    except (KeyboardInterrupt, EOFError):
        print("\nExiting interactive mode.")


if __name__ == "__main__":
    if len(sys.argv) > 1 and sys.argv[1] == "-i":
        run_interactive_mode()
    else:
        run_manual_test()

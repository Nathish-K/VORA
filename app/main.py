"""Voice For All - End-to-End Voice Question Answering System.

Pipeline:
Microphone Audio -> Noise Reduction -> Whisper STT -> Question Processor -> LLM API -> Answer.
"""

from datetime import datetime
from pathlib import Path
import sys
import time

if sys.stdout and hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
if sys.stderr and hasattr(sys.stderr, "reconfigure"):
    sys.stderr.reconfigure(encoding="utf-8", errors="replace")

PROJECT_ROOT = Path(__file__).resolve().parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from app.audio.analyzer import AudioAnalyzer
from app.audio.noise_reducer import NoiseReducer
from app.audio.recorder import AudioRecorder
from app.llm import LLMConfig, answer_question, mask_secret
from app.question.answerer import PipelineStageTiming, VoiceQAPipeline, VoiceQAResult
from app.speech.whisper_model import WhisperTranscriber, calculate_wer


def print_banner() -> None:
    """Prints application header banner."""
    print("=" * 60)
    print("                 VOICE FOR ALL")
    print("             Voice Q&A Assistant")
    print("=" * 60)


def get_user_duration(default: float = 5.0) -> float:
    """Prompts user for recording duration with input validation."""
    while True:
        user_input = input(f"\nEnter recording duration in seconds [default: {default}s]: ").strip()
        if not user_input:
            return default
        try:
            val = float(user_input)
            if val <= 0:
                print("[!] Duration must be greater than 0 seconds.")
                continue
            if val > 60:
                print("[!] For voice questions, keep duration to 60 seconds or less.")
                continue
            return val
        except ValueError:
            print("[!] Invalid number. Please enter a valid number (e.g. 3, 5, 8.5).")


def get_model_size_choice() -> str:
    """Prompts user to select Whisper model tier."""
    print("\nSelect Whisper Model Tier:")
    print(" 1. Base English (base.en, ~74M params, fast & accurate)")
    print(" 2. Tiny English (tiny.en, ~39M params, fastest)")
    print(" 3. Small English (small.en, ~244M params, highest accuracy)")
    choice = input("Enter option (1-3) [default: 1]: ").strip()
    models = {"1": "base.en", "2": "tiny.en", "3": "small.en"}
    return models.get(choice, "base.en")


def run_voice_qa_session() -> None:
    """Executes the interactive voice question answering session."""
    llm_cfg = LLMConfig.from_env()
    model_size = get_model_size_choice()
    duration = get_user_duration(default=5.0)

    pipeline = VoiceQAPipeline(whisper_model_size=model_size)

    try:
        device_info = pipeline.recorder.check_input_device()
        print(f"\n[Hardware] Microphone: '{device_info.get('name', 'Default Microphone')}'")
    except RuntimeError as exc:
        print(f"\n[X] Microphone error: {exc}")
        return

    print("\n" + "=" * 60)
    print("                 VOICE FOR ALL")
    print("             Voice Q&A Assistant")
    print("=" * 60)

    # 3-second countdown
    for i in range(3, 0, -1):
        print(f"Starting in {i}...", end="\r", flush=True)
        time.sleep(1)

    print("\n[*] Listening... Speak your question clearly into the microphone!")

    def on_stage(stage_name: str, message: str) -> None:
        if stage_name == "recording":
            pass
        elif stage_name == "noise_reduction":
            print("[*] Recording complete.")
            print("[*] Removing background noise...")
        elif stage_name == "transcription":
            print("[*] Transcribing speech with Whisper...")
        elif stage_name == "command_interpretation":
            print("[*] Interpreting intent with Command Interpreter...")
        elif stage_name == "device_execution":
            print("[*] Sending command to Android...")
        elif stage_name == "question_processing":
            print("[*] Processing and validating question...")
        elif stage_name == "llm_answering":
            print("[*] Generating answer with LLM...")

    result: VoiceQAResult = pipeline.run_from_microphone(
        duration=duration,
        noise_tag="voice_question",
        use_noise_reduction=True,
        on_stage_start=on_stage,
    )

    print("\n" + "-" * 60)
    if result.raw_transcription is not None:
        print(f"Transcription:\n\"{result.raw_transcription}\"\n")

    if result.command:
        import json
        print(f"Command Interpretation:\n{json.dumps(result.command, indent=4)}\n")

    if result.command and result.command.get("type") == "command":
        action = result.command.get("action", "")
        app_name = result.command.get("app", "")
        print("[COMMAND DETECTED]")
        print(f"Action: {action}")
        if app_name:
            print(f"App: {app_name}")

        print("\nSending command to Android...")
        dev_res = result.device_response or {}
        if dev_res.get("success"):
            print("Android response:")
            print("SUCCESS\n")
            if action == "open_app":
                print(f"{app_name.capitalize()} launched successfully.")
            elif action == "flashlight_on":
                print("Flashlight turned ON.")
            elif action == "flashlight_off":
                print("Flashlight turned OFF.")
        else:
            print("Android response:")
            print("FAILED")
            err = dev_res.get("error", "Unknown error")
            print(f"[!] {err}")
    elif result.clean_question is not None:
        print(f"Question:\n\"{result.clean_question}\"\n")
        if result.success and result.answer:
            print("=" * 60)
            print(f"Answer (Model: {result.model_used}):")
            print(result.answer)
            print("=" * 60)
        else:
            print("[X] Pipeline Failed:")
            print(f"Stage : {result.stage_failed}")
            print(f"Reason: {result.error_message}")
    else:
        if not result.success:
            print("[X] Pipeline Failed:")
            print(f"Stage : {result.stage_failed}")
            print(f"Reason: {result.error_message}")

    print("\n" + result.timings.summary())
    if result.raw_audio_path:
        print(f"\nRaw Audio File    : {result.raw_audio_path.name}")
    if result.cleaned_audio_path:
        print(f"Cleaned Audio File: {result.cleaned_audio_path.name}")


def run_text_qa_session() -> None:
    """Executes a typed text question or command through the pipeline."""
    print("\n" + "=" * 60)
    print("             TEXT Q&A INTERACTION")
    print("=" * 60)
    q = input("\nEnter your question or command: ").strip()
    if not q:
        print("[!] Empty input provided.")
        return

    from app.device.device_client import DeviceClient
    from app.nlp import CommandInterpreter
    from app.question.processor import process_question
    import json

    interpreter = CommandInterpreter()
    interpretation = interpreter.interpret(q)
    print(f"\nCommand Interpretation:\n{json.dumps(interpretation, indent=4)}\n")

    if interpretation.get("type") == "command":
        action = interpretation.get("action", "")
        app_name = interpretation.get("app", "")
        print("[COMMAND DETECTED]")
        print(f"Action: {action}")
        if app_name:
            print(f"App: {app_name}")

        print("\nSending command to Android...")
        client = DeviceClient()
        device_cmd = {k: v for k, v in interpretation.items() if k not in ("type", "text")}
        dev_res = client.send_command(device_cmd)

        if dev_res.get("success"):
            print("Android response:")
            print("SUCCESS\n")
            if action == "open_app":
                print(f"{app_name.capitalize()} launched successfully.")
            elif action == "flashlight_on":
                print("Flashlight turned ON.")
            elif action == "flashlight_off":
                print("Flashlight turned OFF.")
        else:
            print("Android response:")
            print("FAILED")
            err = dev_res.get("error", "Unknown error")
            print(f"[!] {err}")
        return


    qp_res = process_question(q)
    print(f"Processed Question: \"{qp_res.question}\"")
    if not qp_res.valid:
        print(f"[X] Invalid Question: {qp_res.reason}")
        return

    print("[*] Generating answer with LLM...")
    llm_res = answer_question(qp_res.question)
    if llm_res.success:
        print("\n" + "=" * 60)
        print(f"Answer (Model: {llm_res.model}, Latency: {llm_res.latency_seconds:.2f}s):")
        print(llm_res.answer)
        print("=" * 60)
    else:
        print(f"[X] LLM Error: {llm_res.error}")



def run_diagnostics_level1_to_4() -> None:
    """Runs Level 1-4 audio and Whisper comparison diagnostics."""
    print("\n" + "=" * 60)
    print("       LEVEL 1-4 AUDIO & WHISPER DIAGNOSTICS")
    print("=" * 60)
    recorder = AudioRecorder(sample_rate=16000, channels=1)
    analyzer = AudioAnalyzer()
    reducer = NoiseReducer()
    transcriber = WhisperTranscriber(model_size="base.en")

    raw_dir = PROJECT_ROOT / "audio_samples" / "raw"
    raw_files = sorted(list(raw_dir.glob("*.wav")), key=lambda p: p.stat().st_mtime, reverse=True) if raw_dir.exists() else []

    if not raw_files:
        print("[!] No recorded audio files found in audio_samples/raw/")
        return

    latest_raw = raw_files[0]
    cleaned_path = PROJECT_ROOT / "audio_samples" / "cleaned" / f"{latest_raw.stem}_cleaned.wav"

    if not cleaned_path.exists():
        print(f"Generating cleaned audio for {latest_raw.name}...")
        reducer.clean_audio_file(latest_raw, cleaned_path)

    print(f"Analyzing latest file: {latest_raw.name}...")
    raw_res = transcriber.transcribe(latest_raw)
    clean_res = transcriber.transcribe(cleaned_path)

    print("\n" + "=" * 60)
    print(f"Raw Audio Transcription    : \"{raw_res.text}\" ({raw_res.inference_time_sec:.2f}s)")
    print(f"Cleaned Audio Transcription: \"{clean_res.text}\" ({clean_res.inference_time_sec:.2f}s)")
    print("=" * 60)


def main() -> None:
    """Main CLI entry point."""
    print_banner()

    llm_cfg = LLMConfig.from_env()
    print(f"LLM Provider : {llm_cfg.provider} ({llm_cfg.model})")
    print(f"API Key      : {mask_secret(llm_cfg.api_key)}")

    while True:
        print("\nSelect an action:")
        print(" 1. 🎙️  Ask a Question using Microphone (Full End-to-End Voice Pipeline)")
        print(" 2. 💬 Type a Question (Question Processor → LLM Pipeline)")
        print(" 3. 🔬 Run Audio & Whisper Diagnostics (Level 1 to 4)")
        print(" 4. 🚪 Exit")

        choice = input("\nEnter choice (1-4) [default: 1]: ").strip()
        if not choice or choice == "1":
            try:
                run_voice_qa_session()
            except KeyboardInterrupt:
                print("\n[!] Session cancelled by user.")
        elif choice == "2":
            run_text_qa_session()
        elif choice == "3":
            run_diagnostics_level1_to_4()
        elif choice == "4":
            print("\nGoodbye!")
            break
        else:
            print("[!] Invalid option. Please enter 1, 2, 3, or 4.")


if __name__ == "__main__":
    main()

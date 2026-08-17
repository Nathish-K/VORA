# 🎙️ Voice for All (VORA) — Autonomous Voice Assistant & Device Controller

**Voice for All** is an end-to-end multimodal voice assistant and local IoT/device controller. It combines high-fidelity audio signal processing, noise reduction, automatic speech recognition (Whisper ASR), local NLP intent classification, Large Language Model reasoning (Gemini / OpenAI), and real-time Android device control over a local Wi-Fi/Hotspot network.

---

## 🌟 System Architecture

```text
                                  🎙️ User Speech + Ambient Noise
                                                │
                                                ▼
                                    Level 1: Audio Capture
                                    (16 kHz Mono WAV Buffer)
                                                │
                                                ▼
                                   Level 2: Signal Analysis
                                 (RMS, Peak, Waveform & Spectrogram)
                                                │
                                                ▼
                                 Level 3: Noise Reduction
                              (Spectral Gating & SNR Profiling)
                                                │
                                                ▼
                                Level 4: Whisper ASR Model
                               (Cleaned Audio Transcription)
                                                │
                                                ▼
                              Level 5: NLP Command Interpreter
                                                │
                     ┌──────────────────────────┴──────────────────────────┐
                     │                                                     │
        [Device Command Detected]                             [General Knowledge Query]
                     │                                                     │
                     ▼                                                     ▼
     Level 8: Device HTTP Client                           Level 6: Question Processor
  (Dispatches to Android Port 8080)                                        │
                     │                                                     ▼
                     ▼                                     Level 7: Gemini / LLM Client
       📱 Redmi K50i Controller                                            │
  (NanoHTTPD + Camera2 + App Launcher)                                     ▼
         ┌───────────┴───────────┐                               💬 Answer Generation
         │                       │                                         │
         ▼                       ▼                                         ▼
   🔦 Flashlight ON/OFF    🚀 App Launch                          🔊 Voice Response Audio
                           (Spotify, YouTube,
                            Google, Maps, etc.)
```

---

## 📂 Project Structure

```text
VoiceForAll/
├── android/
│   └── VoiceForAllDevice/              # Standalone Android Application (Kotlin)
│       ├── app/src/main/
│       │   ├── AndroidManifest.xml     # Permissions, Cleartext & Package Visibility
│       │   ├── java/com/voiceforall/device/
│       │   │   ├── MainActivity.kt     # Dashboard UI, Server Lifecycle, Loopback Test
│       │   │   ├── network/
│       │   │   │   └── LocalHttpServer.kt  # NanoHTTPD Embedded Server (Port 8080)
│       │   │   ├── device/
│       │   │   │   ├── FlashlightController.kt # Camera2 Torch API Controller
│       │   │   │   ├── AppController.kt        # App Alias & Package Resolution
│       │   │   │   ├── AppLauncher.kt          # Dynamic PackageManager Launch Engine
│       │   │   │   └── CommandRouter.kt        # Unified Action Dispatcher
│       │   │   └── utils/
│       │   │       └── NetworkUtils.kt # Active Local IPv4 Displayer
│       │   └── res/layout/activity_main.xml
│       └── build.gradle.kts
│
├── app/
│   ├── audio/
│   │   ├── recorder.py                 # Level 1: SoundDevice 16 kHz capture
│   │   ├── analyzer.py                 # Level 2: Signal metrics & Spectrograms
│   │   └── noise_reducer.py            # Level 3: Non-destructive Spectral Gating
│   │
│   ├── speech/
│   │   └── whisper_model.py            # Level 4: OpenAI Whisper Transcriber & WER
│   │
│   ├── question/
│   │   ├── processor.py                # Level 5: Question normalization & cleaning
│   │   └── answerer.py                 # Level 5: Direct Q&A synthesis
│   │
│   ├── llm/
│   │   └── client.py                   # Level 6: Google Gemini & OpenAI API Client
│   │
│   ├── nlp/
│   │   ├── command_interpreter.py      # Level 7: Fast deterministic intent parser
│   │   ├── intent_definitions.py       # Intent enums & schemas
│   │   └── entity_extractor.py         # Entity & argument extraction
│   │
│   ├── device/
│   │   └── device_client.py            # Level 8: Android Device HTTP Bridge
│   │
│   ├── server.py                       # FastAPI Web Backend (REST & WebSocket)
│   └── main.py                         # Interactive Terminal Voice Pipeline CLI
│
├── frontend/                           # Cyberpunk Real-Time React + Vite Frontend
│   ├── src/
│   │   ├── components/                 # Audio Visualizer, HUD, Control Panels
│   │   └── hooks/                      # WebSocket & Audio recording state hooks
│   └── package.json
│
├── tests/                              # Comprehensive Automated Test Suite (139+ Tests)
│   ├── test_recorder.py
│   ├── test_analyzer.py
│   ├── test_noise_reducer.py
│   ├── test_whisper_model.py
│   ├── test_question_processor.py
│   ├── test_llm_client.py
│   ├── test_voice_qa_pipeline.py
│   ├── test_device_client.py
│   └── test_command_interpreter.py
│
├── command_interpreter.py              # Root convenience runner for NLP testing
├── device_client.py                    # Root interactive CLI client for Android control
├── requirements.txt
└── README.md
```

---

## ⚡ Key Features

### 1. 🔇 Non-Destructive Audio Pipeline
- **Smart Spectral Gating**: Isolates background hums and stationary noise without clipping speech harmonics or distorting Whisper recognition.
- **Diagnostics**: Real-time RMS, signal-to-noise ratio (SNR) estimation, spectrogram generation, and Word Error Rate (WER) evaluation.

### 2. 🧠 NLP Intent Routing
- **Deterministic Intent Classification**: Distinguishes voice commands (`open_app`, `flashlight_on`, `flashlight_off`) from general knowledge questions (`"What is quantum computing?"`) in sub-millisecond time.
- **Conversational Tolerance**: Strips conversational fillers (*"Could you please..."*, *"Can you go ahead and..."*).

### 3. 📱 Android Device Controller
- **Embedded Lightweight Server**: Powered by **NanoHTTPD** listening on `0.0.0.0:8080` over the local hotspot network without requiring internet routing or third-party cloud services.
- **Camera2 Flashlight Integration**: Instant torch toggle using `CameraManager.setTorchMode()`.
- **App Launch Engine**: Launches applications via package identifiers with alias normalization and fallback matching:
  - **Google Search**: `google`, `google search`, `google_search` ➔ `com.google.android.googlequicksearchbox`
  - **Google Maps**: `maps`, `google maps`, `googlemap`, `googlemaps` ➔ `com.google.android.apps.maps`
  - **Spotify**: `spotify`, `music` ➔ `com.spotify.music`
  - **YouTube**: `youtube`, `yt` ➔ `com.google.android.youtube`
  - **WhatsApp**: `whatsapp` ➔ `com.whatsapp`
  - **Chrome**: `chrome`, `google chrome`, `browser` ➔ `com.android.chrome`
  - **Settings & Camera**: Native system app launch.

---

## 🚀 Quickstart & Setup Guide

### 1. Python Environment Setup
```powershell
# Create & activate virtual environment
python -m venv venv
.\venv\Scripts\Activate.ps1

# Install dependencies
pip install -r requirements.txt
```

### 2. Environment Configuration
Create a `.env` file in the root directory:
```ini
GEMINI_API_KEY=your_gemini_api_key_here
ANDROID_BASE_URL=http://10.170.111.133:8080
```

---

## 🧪 Testing & Verification

### Running Automated Test Suite (139+ Tests)
```powershell
# Run full unit and integration test suite
pytest -v tests/
```

### Testing NLP Command Interpreter
```powershell
python test_command_interpreter.py
```

### Testing Android Device Client (Mocked & Live)
```powershell
# Mocked unit tests
python test_device_client.py

# Interactive live test against connected phone
python device_client.py
```

---

## 📱 Android Device Setup

1. Open **Android Studio**.
2. Open the project at:
   ```text
   VoiceForAll/android/VoiceForAllDevice
   ```
3. Build & install on your device:
   ```powershell
   cd android\VoiceForAllDevice
   .\gradlew.bat assembleDebug
   .\gradlew.bat installDebug
   ```
4. Connect the phone to the hotspot / Wi-Fi network and verify the UI displays `🟢 SERVER ONLINE`.

---

## 🌐 Android API Endpoints (Port 8080)

| Method | Endpoint | Description | Payload Example |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/status` | Heartbeat & device status | *None* |
| `POST` | `/api/flashlight/on` | Turn device flashlight ON | *None* |
| `POST` | `/api/flashlight/off` | Turn device flashlight OFF | *None* |
| `POST` | `/api/apps/open` | Open application by name | `{"app": "spotify"}` |
| `POST` | `/api/command` | Unified action dispatcher | `{"action": "open_app", "app": "google"}` |

---

## 🛡️ License
Built for research, accessibility, and offline voice automation.

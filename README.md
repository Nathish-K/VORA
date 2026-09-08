# 🎙️ Voice for All (VORA) — Autonomous Voice Assistant & Device Controller

**Voice for All (VORA)** is an end-to-end multimodal voice assistant and local IoT/device controller. It combines high-fidelity audio signal capture, spectral noise reduction, automatic speech recognition (Whisper ASR), local NLP intent classification, Large Language Model reasoning (Gemini / OpenAI), and real-time Android device automation over local Wi-Fi / Hotspot networks using an embedded NanoHTTPD server and Foreground Service architecture.

---

## 🌟 Architecture Overview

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
  (Dispatches POST /api/command to 8080)                                  │
                     │                                                     ▼
                     ▼                                     Level 7: Gemini / LLM Client
       📱 Android Phone Controller                                         │
  (VoiceForAllService + NanoHTTPD + Camera2)                               ▼
         ┌───────────┼───────────┐                             💬 Answer Generation
         │           │           │                                         │
         ▼           ▼           ▼                                         ▼
   🔦 Flashlight  🚀 App     🔍 Media & Web Search                     🔊 Response
     ON / OFF     Launch      (Spotify, YouTube,                           Audio / HUD
                   Engine       Google Search)
```

---

## 🛠️ Technology Stack

### 1. 🐍 Python Backend Pipeline
* **Core Runtime**: Python 3.11 / 3.14+
* **REST & WebSocket API**: FastAPI, Uvicorn, Starlette TestClient
* **Automatic Speech Recognition (ASR)**: OpenAI Whisper (`tiny.en`, `base.en`, `small.en`) with Levenshtein Word Error Rate (WER) evaluation
* **Audio Signal Processing**: SoundDevice (16 kHz Mono WAV buffer capture), SciPy (Signal metrics, RMS, SNR estimation, Spectrogram generation), NumPy
* **Noise Reduction**: Custom non-destructive Spectral Gating & stationary noise estimation
* **LLM Reasoning**: Google Gemini API (`google-genai`), OpenAI API integration
* **Testing & Quality Assurance**: Pytest (106+ passing unit and integration tests)

### 2. 📱 Android Device Controller (`VoiceForAllDevice`)
* **Language & Runtime**: Kotlin (JVM Target 17), Android SDK (Min API 24, Target SDK 35)
* **Architecture**: Foreground Service (`VoiceForAllService`) with persistent status notification
* **Embedded Web Server**: NanoHTTPD (`org.nanohttpd:nanohttpd:2.3.1`) listening on `0.0.0.0:8080`
* **Network Management**: Dynamic `ConnectivityManager` & `NetworkCallback` IP detection for automatic network handoffs (Wi-Fi / Hotspot switching)
* **Hardware Integration**: Camera2 API (`CameraManager.setTorchMode()`) for instant flashlight toggle
* **App Launch & Search Engine**: Android Intent & Package Manager dispatcher with fallback resolution (`com.spotify.music`, `com.google.android.youtube`, `com.google.android.apps.maps`, `com.whatsapp`, `com.android.chrome`, `com.google.android.googlequicksearchbox`)

### 3. 🌐 Frontend Dashboard & Web UI
* **Framework**: React 18 + Vite
* **Styling & Aesthetics**: Vanilla CSS with Cyberpunk / Holographic theme, Glassmorphism, Dynamic Micro-animations
* **Visualizers**: Web Audio API Canvas Spectrogram & Real-time Waveform HUD
* **Real-Time Data**: WebSocket streaming & REST API client hooks

---

## 🔄 System Workflows

### 🎙️ Workflow 1: Voice Command Execution Flow
1. **Audio Capture**: 16 kHz Mono WAV audio captured via microphone or web browser.
2. **Noise Reduction**: Non-destructive Spectral Gating removes stationary background noise while preserving vocal harmonics.
3. **Whisper STT**: OpenAI Whisper transcribes audio into clean text.
4. **NLP Intent Classification**: Fast deterministic parser checks if the query matches a device action (`open_app`, `flashlight_on`, `flashlight_off`, `spotify_play`, `google_search`, `youtube_play`).
5. **HTTP Dispatch**: Python `DeviceClient` dispatches a JSON command to the phone (`POST http://PHONE_IP:8080/api/command`).
6. **Android Action**: `CommandRouter` routes to `FlashlightController`, `AppController`, or `SearchController`, launching the target application or toggling torch hardware.

### 💬 Workflow 2: General Knowledge Question Answering Flow
1. **Audio Capture & STT**: Voice input transcribed to text via Whisper.
2. **Intent Parser**: Evaluates query as general knowledge (e.g., *"What is quantum computing?"*).
3. **Question Normalization**: Cleans punctuation, handles contractions, removes conversational filler words.
4. **LLM Synthesis**: Calls Google Gemini API (`gemini-3.5-flash-lite`) to generate concise answers.
5. **Response Delivery**: Text and audio feedback returned to CLI or React Web HUD.

### 💻 Workflow 3: Autonomous J.A.R.V.I.S. HUD & Continuous Voice Conversation Loop
1. **Hands-Free Wake Word**: User says *"Hey Jarvis"* (or *"Hey Vora"*) detected via Web Speech API in background standby.
2. **Autonomous Greeting & Session Activation**: Jarvis responds with wake greeting and activates a continuous conversational session (`isConversationActive = true`).
3. **Auto-Mic Engagement**: 350ms after the greeting finishes, the microphone automatically opens without touching any buttons.
4. **Real-Time Visuals**: Web Audio API drives the multi-ring J.A.R.V.I.S. Arc Reactor Orbit and Canvas FFT spectrum visualizer.
5. **Continuous Follow-Up Loop**: After delivering each answer/device action, Jarvis automatically resumes listening for the next query.
6. **Graceful "Thank You" Exit**: Saying *"Thank you"*, *"Thanks Jarvis"*, or *"That's all"* triggers a polite persona farewell and gracefully returns the system to idle standby.
7. **Reverse Proxy Routing**: Vite dev server proxies `/api/*` directly to `127.0.0.1:8000`, eliminating CORS, Private Network Access blocks, and Windows IPv6 DNS timeouts.

### 📱 Workflow 4: Autonomous Android Foreground Service & Network Lifecycle
1. **Service Startup**: `MainActivity` starts `VoiceForAllService` using `ContextCompat.startForegroundService()`.
2. **Foreground Notification**: Displays persistent status notification (`VoiceForAll Device Controller`).
3. **Socket Binding**: NanoHTTPD binds to `0.0.0.0:8080`, running independently of `MainActivity`.
4. **Dynamic Network Detection**: `ConnectivityManager.NetworkCallback` automatically updates the displayed device IP whenever the phone switches Wi-Fi networks or mobile hotspots.

---

## 🌐 Unified Android API Specification (`POST /api/command`)

| Endpoint | Method | Action | Required Payload | Description |
| :--- | :--- | :--- | :--- | :--- |
| `/api/status` | `GET` | *None* | *None* | Heartbeat & device status |
| `/api/command` | `POST` | `flashlight_on` | `{"action":"flashlight_on"}` | Turns phone torch ON |
| `/api/command` | `POST` | `flashlight_off` | `{"action":"flashlight_off"}` | Turns phone torch OFF |
| `/api/command` | `POST` | `spotify_play` | `{"action":"spotify_play", "query":"Believer"}` | Opens Spotify pre-searched with query |
| `/api/command` | `POST` | `google_search` | `{"action":"google_search", "query":"how to learn Python"}` | Launches Google web search in browser |
| `/api/command` | `POST` | `youtube_play` | `{"action":"youtube_play", "query":"Python tutorial"}` | Launches YouTube app or browser fallback |
| `/api/command` | `POST` | `open_app` | `{"action":"open_app", "app":"spotify"}` | Opens app by alias (`spotify`, `youtube`, `whatsapp`, `maps`, `chrome`, etc.) |

---

## 📂 Project Structure

```text
VoiceForAll/
├── android/
│   └── VoiceForAllDevice/              # Standalone Android Application (Kotlin)
│       ├── app/src/main/
│       │   ├── AndroidManifest.xml     # Permissions, Foreground Service & Intent Queries
│       │   ├── java/com/voiceforall/device/
│       │   │   ├── MainActivity.kt     # Dashboard UI, NetworkCallback & Service Launcher
│       │   │   ├── VoiceForAllService.kt # Foreground Service hosting NanoHTTPD
│       │   │   ├── network/
│       │   │   │   └── LocalHttpServer.kt  # NanoHTTPD Embedded Server (Port 8080)
│       │   │   ├── device/
│       │   │   │   ├── FlashlightController.kt # Camera2 Torch API Controller
│       │   │   │   ├── AppController.kt        # App Alias & Package Resolution
│       │   │   │   ├── SearchController.kt     # Spotify, YouTube & Google Intent Dispatcher
│       │   │   │   ├── AppLauncher.kt          # Dynamic PackageManager Launch Engine
│       │   │   │   └── CommandRouter.kt        # Unified Action Router & Input Validator
│       │   │   └── utils/
│       │   │       └── NetworkUtils.kt         # Dynamic IPv4 Detection & Interface Query
│       │   └── res/layout/activity_main.xml
│       ├── build_app.bat
│       └── build.gradle
│
├── app/
│   ├── audio/
│   │   ├── recorder.py                 # 16 kHz Mono WAV SoundDevice capture
│   │   ├── analyzer.py                 # Signal metrics, RMS, SNR & Spectrograms
│   │   └── noise_reducer.py            # Non-destructive Spectral Gating
│   │
│   ├── speech/
│   │   └── whisper_model.py            # OpenAI Whisper Transcriber & WER evaluation
│   │
│   ├── question/
│   │   ├── processor.py                # Question normalization & sanitization
│   │   └── answerer.py                 # Direct Q&A synthesis pipeline
│   │
│   ├── llm/
│   │   └── client.py                   # Google Gemini & OpenAI API Client
│   │
│   ├── nlp/
│   │   ├── command_interpreter.py      # Sub-millisecond deterministic intent parser
│   │   ├── intent_definitions.py       # Intent schemas
│   │   └── entity_extractor.py         # Entity & argument extraction
│   │
│   ├── device/
│   │   └── device_client.py            # Android HTTP Command Bridge Client
│   │
│   ├── server.py                       # FastAPI Web Backend (REST & WebSocket)
│   └── main.py                         # Interactive Terminal Voice Assistant CLI
│
├── frontend/                           # Cyberpunk Real-Time React + Vite Web App
│   ├── src/
│   │   ├── components/                 # Visualizer, Holographic HUD, Control Panel
│   │   └── hooks/                      # Audio recording & WebSocket hooks
│   └── package.json
│
├── tests/                              # Pytest Automated Test Suite (106+ Passing Tests)
├── device_client.py                    # Standalone interactive Android CLI test script
├── requirements.txt
└── README.md
```

---

## 🚀 Quickstart & Setup Guide

### 1. Install & Launch Android VoiceForAllDevice (Phone)
1. Build and install `VoiceForAllDevice` APK on your Redmi K50i device.
2. Open `VoiceForAllDevice` on the phone (starts background service and NanoHTTPD on port 8080).
3. Connect your phone and laptop to the same Wi-Fi / Hotspot network.
4. Note the displayed IP address on the phone HUD (e.g. `10.170.111.133`).

### 2. Environment Configuration (`.env`)
Configure `.env` in the root directory:
```ini
GEMINI_API_KEY=your_gemini_api_key_here
ANDROID_BASE_URL=http://10.170.111.133:8080
```
*(Note: If your phone changes IP address when switching Wi-Fi/hotspot networks, update `ANDROID_BASE_URL` in `.env`).*

### 3. Launch VoiceForAll System (One-Command Startup)
From the `VoiceForAll` project root directory:
```powershell
.\start_vora.ps1
```
This script:
- Verifies Python, Virtual Environment, Node.js, and npm.
- Launches FastAPI backend (`http://localhost:8000`) and Vite React frontend (`http://localhost:5173`) concurrently.
- Opens `http://localhost:5173` automatically in your browser.
- Manages clean process termination upon pressing `Ctrl+C`.

### 4. Running Automated Tests (106 Passed)
```powershell
.\venv\Scripts\python.exe -m pytest -v tests/
```

---

## 🛡️ License & Acknowledgments
Built for research, accessibility, offline device automation, and multimodal voice interaction.

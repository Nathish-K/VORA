# ⚡ VORA Console — Next-Gen Voice HUD & Autonomous AI Frontend

**VORA Console** is a cybernetic, futuristic Head-Up Display (HUD) and continuous voice command interface built for **Voice for All (VORA)**. Designed with inspiration from Iron Man's **J.A.R.V.I.S.**, it delivers a hands-free, continuous conversational loop with live audio visualizers, multi-persona AI switching, and direct real-time telemetry for connected Android devices.

---

## 🌟 Visual & Architectural Overview

```text
┌─────────────────────────────────────────────────────────────────────────────┐
│                            TOP BAR TELEMETRY HUD                            │
│  [● ONLINE] [Redmi K50i Connected]   [SFX: ON] [Wake: ON]   [PERSONA: JARVIS]│
└──────────────────────────────────────┬──────────────────────────────────────┘
                                       │
                                       ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                          CENTRAL CONSOLE STAGE                              │
│                                                                             │
│   ┌───────────────────┐    ┌───────────────────┐    ┌───────────────────┐   │
│   │  LEFT TELEMETRY   │    │  ARC REACTOR HUD  │    │  RIGHT CONTROLS   │   │
│   │  • Device Status  │    │  • 3D Orbit Rings │    │  • Quick Actions  │   │
│   │  • Battery & IP   │ ◄─►│  • Live Web Audio │◄─► │  • App Launchers  │   │
│   │  • Port 8080      │    │  • Audio Visualizer│   │  • Flashlight I/O │   │
│   └───────────────────┘    └───────────────────┘    └───────────────────┘   │
│                                                                             │
│                  [CONTINUOUS CONVERSATION ACTIVE BADGE]                     │
│                  [FLOATING RESPONSE & DEVICE STATUS CARD]                   │
└──────────────────────────────────────┬──────────────────────────────────────┘
                                       │
                    ┌──────────────────┴──────────────────┐
                    ▼                                     ▼
        ┌───────────────────────┐             ┌───────────────────────┐
        │  DIAGNOSTICS DRAWER   │             │   CONVERSATION MEMORY │
        │  • Event Pipeline Logs│             │   • Interactive Cards │
        │  • Latency & Timings  │             │   • Audio TTS Replay  │
        │  • Network Telemetry  │             │   • Query History     │
        └───────────────────────┘             └───────────────────────┘
```

---

## 🔄 End-to-End Conversation Workflow

The frontend implements a continuous, conversational state machine designed for natural, zero-touch interaction:

```mermaid
stateDiagram-v2
    [*] --> Idle: Browser Launched
    Idle --> WakeWordDetected: User says "Hey Jarvis"
    WakeWordDetected --> SpeakingGreeting: Jarvis replies with Wake Greeting
    SpeakingGreeting --> Listening: Automatic Transition (350ms delay)
    
    state "Continuous Conversation Session" as Session {
        Listening --> Processing: User finishes speaking (or 4.5s timeout)
        Processing --> Answering: Backend returns Answer / Device Action
        Answering --> SpeakingAnswer: Speech Synthesis plays Answer
        SpeakingAnswer --> Listening: Auto-resumes listening for next query
        
        Listening --> ThankYouExit: User says "Thank you" / "Thanks Jarvis"
        Processing --> ThankYouExit: Text query matches Exit phrase
    }

    ThankYouExit --> SpeakingFarewell: Jarvis speaks closing farewell
    SpeakingFarewell --> Idle: Returns to Standby & Wake-word listener
```

### Workflow Steps in Detail:

1. **Passive Wake-Word Standby (`IDLE`)**:
   - Low-overhead Web Speech API listener continuously monitors for trigger phrases:
     `"Hey Jarvis"`, `"Jarvis"`, `"Hey Vora"`, `"Vora"`, `"Travis"`, etc.
   - Microphone indicator remains in ready standby.

2. **Session Ignition**:
   - The user says *"Hey Jarvis"*.
   - The system detects the trigger, cancels any residual audio, and sets `isConversationActive = true`.
   - The active persona responds with its signature greeting (e.g. *"JARVIS online, sir. What’s our next move?"*).

3. **Autonomous Microphone Engagement**:
   - The moment speech synthesis finishes, a calibrated 350ms hardware cooldown elapses (preventing microphone echo feedback).
   - The microphone activates **automatically without touching any button**.
   - The Arc Reactor begins pulsing and the FFT spectrum visualizer lights up in real time.

4. **Speech-to-Intent Pipeline**:
   - Audio is captured in uncompressed 16 kHz Mono WAV format via Web Audio API.
   - Dispatched to the backend (`/api/voice-qa` via Vite reverse proxy).
   - Backend runs Spectral Gating Noise Reduction $\rightarrow$ Whisper ASR $\rightarrow$ Command Interpreter / Gemini LLM.

5. **Answer Delivery & Follow-Up Loop**:
   - Jarvis displays structured response cards, updates Android device telemetry, and speaks the answer.
   - Because the session is active, **Jarvis automatically re-opens the microphone after speaking**.
   - You can immediately ask your next question, issue device commands, or query system status without repeating *"Hey Jarvis"*.

6. **Polite Graceful Exit**:
   - When finished, say:
     - *"Thank you"* / *"Thanks"*
     - *"Thank you Jarvis"* / *"Thanks a lot"*
     - *"That's all, thank you"* / *"Goodbye"* / *"Stop listening"*
   - Jarvis recognizes the exit intent, replies with a persona-tailored sign-off (e.g. *"You are most welcome, sir. Standing by whenever you need me."*), and gracefully returns to **IDLE standby**.
   - The wake-word listener reactivates so you can start a new session anytime by saying *"Hey Jarvis"*.

---

## 🎨 Multimodal Persona System

Switch personas on the fly via the top bar HUD. Each persona dynamically updates the color palette, voice synthesis parameters, wake greetings, and farewell sign-offs:

| Persona | Name | Role | Theme | Voice Rate / Pitch | Wake Greeting | Farewell Sign-Off |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **JARVIS** | J.A.R.V.I.S. | Stark Tactical AI | **Cyan & Gold** (`#00e5ff`) | Rate: `1.05`, Pitch: `0.95` | *"JARVIS online, sir. What’s our next move?"* | *"You are most welcome, sir. Standing by whenever you need me."* |
| **FRIDAY** | F.R.I.D.A.Y. | Adaptive Defense AI | **Emerald & Silver** (`#10b981`) | Rate: `1.10`, Pitch: `1.15` | *"FRIDAY online, boss. Ready for orders."* | *"Always a pleasure, boss. Going on standby."* |
| **EDITH** | E.D.I.T.H. | Orbital Defense Network | **Cobalt & Stark Red** (`#3b82f6`) | Rate: `1.00`, Pitch: `1.00` | *"EDITH online. Systems nominal, awaiting commands."* | *"Acknowledged. Standing by for future commands."* |

---

## 🛠️ Architecture & Component Hierarchy

```text
frontend/src/
├── components/
│   ├── Console/
│   │   ├── TopBar.jsx                  # Header with Persona switcher, SFX, Wake word & drawer toggles
│   │   ├── CentralConsole.jsx          # Hero stage containing Arc Reactor & status indicators
│   │   ├── JarvisArcOrbit.jsx          # Multi-layer SVG/Canvas Arc Reactor with audio reactivity
│   │   ├── DeviceTelemetryCards.jsx    # Left (Device Telemetry) & Right (Quick Action Pad)
│   │   ├── FloatingResponseCard.jsx    # HUD card displaying questions, answers, and device payloads
│   │   ├── DebugDrawer.jsx             # Live diagnostic event log feed & latency metrics
│   │   └── ConversationMemoryDrawer.jsx# Searchable, timestamped session history with TTS replay
│   │
│   └── VoiceCore/
│       ├── VoiceCore.jsx               # Autonomous interactive core visualizer
│       └── AudioVisualizer.jsx         # Canvas-based real-time FFT frequency spectrum bars
│
├── hooks/
│   ├── useVoiceState.js                # Core finite state machine (IDLE, LISTENING, PROCESSING, etc.)
│   ├── useAudioVisualizer.js           # AudioContext, AnalyserNode, FFT data, and PCM WAV recorder
│   ├── useSpeechSynthesis.js           # Browser SpeechSynthesis API with pitch/rate/voice controls
│   └── useWakeWord.js                  # Continuous background SpeechRecognition for hands-free wake phrases
│
├── services/
│   └── voiceService.js                 # API abstraction communicating with backend via Vite /api proxy
│
├── config/
│   └── personas.js                     # Themes, color tokens, voice profiles, greetings & farewells
│
├── utils/
│   ├── AudioAnalyzer.js                # Audio metrics & fallback simulation generators
│   ├── sfxAudio.js                     # Synthesized futuristic Sci-Fi UI sound effects (Web Audio API)
│   └── wavEncoder.js                   # 16-bit Linear PCM WAV encoder
│
├── pages/
│   └── VoiceAssistant.jsx              # Main application orchestrator managing all state and lifecycle
│
├── App.jsx                             # Root view container
├── index.css                           # Cyberpunk scanlines, vignettes, and holographic glows
└── vite.config.js                      # Vite server with integrated /api reverse proxy
```

---

## 🌐 Reverse Proxy & Networking

To prevent cross-origin issues, Private Network Access blocks, and Windows IPv6 DNS timeouts (`[::1]` resolution on `localhost:8000`), Vite includes a built-in reverse proxy in `vite.config.js`:

```javascript
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    host: true,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
    },
  },
});
```

- **Frontend Origin**: `http://localhost:5173` (or local IP like `http://192.168.x.x:5173`)
- **Backend Origin**: `http://127.0.0.1:8000`
- **Result**: All API calls (`/api/voice-qa`, `/api/text-qa`, `/api/device/status`) route transparently on the same origin without CORS or DNS conflicts.

---

## ⌨️ Keyboard & Interaction Shortcuts

| Key / Action | Function |
| :--- | :--- |
| **"Hey Jarvis"** / **"Hey Vora"** | Activates Hands-Free Continuous Conversation Session |
| **"Thank you"** / **"Thanks"** | Ends Continuous Session & Returns to Standby |
| **Spacebar** *(anywhere outside inputs)* | Toggles Voice Recording / Core Interaction |
| **Escape** | Immediately silences speech, cancels processing, and resets to IDLE |
| **Click Arc Reactor Core** | Manually triggers listening or stops playback |
| **Command Quick Pads** | Dispatches instant device commands (Torch, Maps, Spotify, etc.) |

---

## 🚀 Running the Frontend

### Prerequisite
Ensure the Python backend is running on `http://127.0.0.1:8000` (or use the root `start_vora.ps1` to launch both backend and frontend together).

### Development Mode
```bash
cd frontend
npm install
npm run dev
```
Open **`http://localhost:5173`** in Google Chrome or Microsoft Edge (recommended for Web Speech API and Wake-Word support).

### Production Build
```bash
npm run build
```
Generates an optimized bundle in `frontend/dist/`.

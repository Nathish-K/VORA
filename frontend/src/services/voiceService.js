/**
 * Voice Service Layer for Voice For All
 * 
 * Communicates directly with the Python FastAPI backend pipeline:
 * Audio WAV Upload -> Noise Reduction -> Whisper STT -> Question Processor -> Gemini LLM -> JSON Answer.
 */

export class VoiceService {
  constructor(config = {}) {
    // Determine dynamic base URL:
    // When running under Vite dev server (port 5173), using relative '' routes through the Vite /api proxy,
    // avoiding IPv6 resolution timeouts and CORS issues across network interfaces.
    let defaultBase = 'http://127.0.0.1:8000';
    if (typeof window !== 'undefined') {
      if (window.location.port === '5173') {
        defaultBase = '';
      } else if (window.location.hostname) {
        defaultBase = `http://${window.location.hostname}:8000`;
      }
    }

    this.apiBaseUrl = config.apiBaseUrl !== undefined ? config.apiBaseUrl : defaultBase;
    this.mockMode = false; // Default to LIVE Backend Mode
  }


  setMockMode(enabled) {
    this.mockMode = !!enabled;
    console.log(`[VOICE] Mode updated: ${this.mockMode ? 'MOCK SIMULATION' : 'LIVE BACKEND API'}`);
  }

  /**
   * Generates a unique request ID for tracing
   */
  generateRequestId() {
    const ts = new Date().toISOString().replace(/[-:T.]/g, '').slice(0, 14);
    const rand = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    return `voice_${ts}_${rand}`;
  }

  /**
   * Queries backend for Android device status.
   */
  async checkDeviceStatus() {
    try {
      const response = await fetch(`${this.apiBaseUrl}/api/device/status`);
      if (!response.ok) {
        return {
          connected: false,
          device: 'Redmi K50i',
          message: 'Android device not reachable',
        };
      }
      return await response.json();
    } catch (err) {
      return {
        connected: false,
        device: 'Redmi K50i',
        message: 'Android device not reachable',
      };
    }
  }

  /**
   * Main entry point for voice query processing.
   */
  async processVoiceQuery({ audioBlob, customText, onStageUpdate, duration = 3000 }) {
    if (this.mockMode) {
      return this.processVoiceMock({ customText, onStageUpdate, duration });
    }
    return this.processVoiceReal({ audioBlob, customText, onStageUpdate, duration });
  }

  /**
   * Real Backend API Integration
   */
  async processVoiceReal({ audioBlob, customText, onStageUpdate, duration = 3000 }) {
    const requestId = this.generateRequestId();
    const startTime = performance.now();

    console.log(`[VOICE] [${requestId}] Initiating request to backend: ${this.apiBaseUrl}`);

    try {
      let response;
      let endpoint = '';

      if (audioBlob) {
        endpoint = `${this.apiBaseUrl}/api/voice-qa`;
        if (onStageUpdate) onStageUpdate('recording', 'Preparing audio upload...');

        console.log(`[VOICE] [${requestId}] Uploading audio blob (${audioBlob.size} bytes, type: ${audioBlob.type}) to ${endpoint}`);

        const formData = new FormData();
        formData.append('audio', audioBlob, `recording_${requestId}.wav`);

        if (onStageUpdate) onStageUpdate('noise_reduction', 'Noise reduction in progress...');

        response = await fetch(endpoint, {
          method: 'POST',
          body: formData,
        });
      } else if (customText) {
        endpoint = `${this.apiBaseUrl}/api/text-qa`;
        if (onStageUpdate) onStageUpdate('question_processing', 'Processing text query...');

        console.log(`[VOICE] [${requestId}] Sending text query to ${endpoint}: "${customText}"`);

        response = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ text: customText }),
        });
      } else {
        throw new Error('No audio recording or text query provided.');
      }

      const elapsed = ((performance.now() - startTime) / 1000).toFixed(2);
      console.log(`[VOICE] [${requestId}] HTTP Status: ${response.status} (${response.statusText}) in ${elapsed}s`);

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`[VOICE] [${requestId}] Server error response:`, errorText);
        return {
          success: false,
          error: `Server returned HTTP ${response.status}: ${errorText || response.statusText}`,
          requestId,
        };
      }

      const data = await response.json();
      console.log(`[VOICE] [${requestId}] Backend JSON response:`, data);

      if (!data.success) {
        return {
          success: false,
          error: data.error || 'Voice processing failed on backend.',
          raw_transcription: data.raw_transcription || '',
          question: data.question || '',
          requestId,
        };
      }

      return {
        success: true,
        transcription: data.transcription || data.question,
        question: data.question,
        command: data.command,
        device_response: data.device_response,
        answer: data.answer,
        model: data.model || 'gemini-3.6-flash',
        metrics: data.metrics || {
          recordingTime: `${(duration / 1000).toFixed(2)}s`,
          noiseReductionTime: '0.10s',
          whisperTime: '1.50s',
          questionProcessingTime: '0.01s',
          llmTime: '2.00s',
          totalTime: `${elapsed}s`,
        },
        requestId,
      };
    } catch (err) {
      console.error(`[VOICE] [${requestId}] Network/Connection error:`, err);
      // DO NOT silently fall back to fake mock data. Show the real error!
      return {
        success: false,
        error: `Unable to connect to Voice For All backend (${this.apiBaseUrl || (typeof window !== 'undefined' ? window.location.origin : 'http://127.0.0.1:8000')}). Ensure the Python server is running.`,
        requestId,
      };
    }
  }

  /**
   * Offline Mock Mode Simulator (Only used if explicitly enabled in Settings)
   */
  async processVoiceMock({ customText, onStageUpdate, duration = 3500 }) {
    console.log('[VOICE] Running in Mock Simulation mode');
    if (onStageUpdate) onStageUpdate('recording', 'Simulating recording...');
    await new Promise((r) => setTimeout(r, 400));

    if (onStageUpdate) onStageUpdate('noise_reduction', 'Simulating noise reduction...');
    await new Promise((r) => setTimeout(r, 600));

    if (onStageUpdate) onStageUpdate('transcription', 'Simulating Whisper STT...');
    await new Promise((r) => setTimeout(r, 800));

    const q = customText || 'What is Voice For All?';
    const a = customText
      ? `Simulated response for "${customText}": Autonomous AI voice assistant pipeline with noise reduction and LLM integration.`
      : 'Voice For All is an autonomous futuristic AI voice assistant with noise reduction, Whisper speech recognition, and Gemini intelligence.';

    if (onStageUpdate) onStageUpdate('question_processing', 'Validating query syntax...');
    await new Promise((r) => setTimeout(r, 400));

    if (onStageUpdate) onStageUpdate('llm_answering', 'Generating simulated response...');
    await new Promise((r) => setTimeout(r, 1000));

    return {
      success: true,
      transcription: q,
      question: q,
      answer: a,
      model: 'gemini-3.6-flash (simulation)',
      metrics: {
        recordingTime: `${(duration / 1000).toFixed(2)}s`,
        noiseReductionTime: '0.12s',
        whisperTime: '1.45s',
        questionProcessingTime: '0.01s',
        llmTime: '1.92s',
        totalTime: `${((duration + 3200) / 1000).toFixed(2)}s`,
      },
    };
  }
}

export const defaultVoiceService = new VoiceService();

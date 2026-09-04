/**
 * sfxAudio.js
 * Sci-Fi Web Audio SFX Engine with Custom Audio Support for VoiceForAll / J.A.R.V.I.S.
 * Supports zero-latency Web Audio API synthesis & boosted custom audio playback.
 */

class SoundEffectsEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.volume = 0.45; // Master SFX volume
    this.customAudioUrl = '/sounds/jarvis_chime.mp3';
    this.customAudioBuffer = null;
    this.isLoadingBuffer = false;

    // Active nodes for persistent drones
    this.processingNodes = null;

    // Preload custom audio
    if (typeof window !== 'undefined') {
      this.preloadCustomSound();
    }
  }

  /**
   * Lazy-initialize AudioContext upon user gesture
   */
  getAudioContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  /**
   * Preload and decode the custom user MP3 audio
   */
  async preloadCustomSound() {
    if (this.customAudioBuffer || this.isLoadingBuffer) return;
    this.isLoadingBuffer = true;
    try {
      const res = await fetch(this.customAudioUrl);
      if (!res.ok) throw new Error('Failed to fetch custom audio');
      const arrayBuffer = await res.arrayBuffer();
      const ctx = this.getAudioContext();
      if (ctx) {
        this.customAudioBuffer = await ctx.decodeAudioData(arrayBuffer);
      }
    } catch (err) {
      // Will fallback to HTML5 Audio if decode fails
    } finally {
      this.isLoadingBuffer = false;
    }
  }

  isMuted() {
    return this.muted;
  }

  setMuted(isMuted) {
    this.muted = isMuted;
    if (isMuted) {
      this.stopProcessingHum();
    }
  }

  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  /**
   * Play the custom audio with Web Audio API volume boosting
   * @param {number} boost - Multiplier for sound boost (default 2.8x)
   */
  async playCustomChime(boost = 2.8) {
    if (this.muted) return;
    const ctx = this.getAudioContext();
    if (!ctx) return;

    try {
      if (!this.customAudioBuffer) {
        await this.preloadCustomSound();
      }

      if (this.customAudioBuffer) {
        const source = ctx.createBufferSource();
        source.buffer = this.customAudioBuffer;

        // Boost gain node
        const gainNode = ctx.createGain();
        gainNode.gain.setValueAtTime(this.volume * boost, ctx.currentTime);

        source.connect(gainNode);
        gainNode.connect(ctx.destination);
        source.start(0);
        return;
      }

      // Fallback HTML5 Audio with standard volume
      const audio = new Audio(this.customAudioUrl);
      audio.volume = Math.min(1.0, this.volume * boost);
      audio.play().catch(() => {});
    } catch (err) {
      // Fallback to procedural activation chime if audio loading is blocked
      this.playProceduralActivate();
    }
  }

  /**
   * 1. Mic Click Activation (Uses boosted custom user sound)
   */
  playActivate() {
    this.playCustomChime(2.8);
  }

  /**
   * 2. After Speech Finished Playback (Uses boosted custom user sound)
   */
  playSpeechFinished() {
    this.playCustomChime(2.8);
  }

  /**
   * Fallback procedural rising chime
   */
  playProceduralActivate() {
    if (this.muted) return;
    const ctx = this.getAudioContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.001, now);
      masterGain.gain.exponentialRampToValueAtTime(this.volume * 0.7, now + 0.02);
      masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);
      masterGain.connect(ctx.destination);

      const osc1 = ctx.createOscillator();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(480, now);
      osc1.frequency.exponentialRampToValueAtTime(960, now + 0.12);
      osc1.frequency.exponentialRampToValueAtTime(1440, now + 0.28);

      const osc2 = ctx.createOscillator();
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(960, now);
      osc2.frequency.exponentialRampToValueAtTime(1920, now + 0.16);

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1200, now);
      filter.Q.setValueAtTime(2.0, now);

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(masterGain);

      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + 0.35);
      osc2.stop(now + 0.35);
    } catch (err) {}
  }

  /**
   * 3. Processing / Thinking Ambient Harmonic Hum
   */
  startProcessingHum() {
    if (this.muted || this.processingNodes) return;
    const ctx = this.getAudioContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;

      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.001, now);
      masterGain.gain.linearRampToValueAtTime(this.volume * 0.15, now + 0.18);
      masterGain.connect(ctx.destination);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(320, now);
      filter.Q.setValueAtTime(3.5, now);
      filter.connect(masterGain);

      const oscLow = ctx.createOscillator();
      oscLow.type = 'sine';
      oscLow.frequency.setValueAtTime(146.83, now);
      oscLow.connect(filter);

      const oscHigh = ctx.createOscillator();
      oscHigh.type = 'triangle';
      oscHigh.frequency.setValueAtTime(220.0, now);
      oscHigh.connect(filter);

      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.setValueAtTime(3.0, now);
      lfoGain.gain.setValueAtTime(90, now);
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);

      oscLow.start(now);
      oscHigh.start(now);
      lfo.start(now);

      this.processingNodes = {
        ctx,
        masterGain,
        oscillators: [oscLow, oscHigh, lfo],
      };
    } catch (err) {}
  }

  stopProcessingHum() {
    if (!this.processingNodes) return;
    try {
      const { ctx, masterGain, oscillators } = this.processingNodes;
      const now = ctx.currentTime;
      masterGain.gain.setValueAtTime(masterGain.gain.value, now);
      masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.12);

      setTimeout(() => {
        oscillators.forEach((osc) => {
          try {
            osc.stop();
            osc.disconnect();
          } catch (e) {}
        });
      }, 140);
    } catch (err) {}
    this.processingNodes = null;
  }

  /**
   * 4. Crisp Telemetry Confirmation Beep (Command Executed)
   */
  playConfirm() {
    if (this.muted) return;
    const ctx = this.getAudioContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;

      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(this.volume * 0.4, now);
      masterGain.connect(ctx.destination);

      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(880, now);
      osc1.frequency.exponentialRampToValueAtTime(1760, now + 0.04);
      gain1.gain.setValueAtTime(0.001, now);
      gain1.gain.exponentialRampToValueAtTime(1.0, now + 0.01);
      gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

      osc1.connect(gain1);
      gain1.connect(masterGain);
      osc1.start(now);
      osc1.stop(now + 0.06);

      const t2 = now + 0.065;
      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(1320, t2);
      osc2.frequency.exponentialRampToValueAtTime(2640, t2 + 0.06);
      gain2.gain.setValueAtTime(0.001, t2);
      gain2.gain.exponentialRampToValueAtTime(1.0, t2 + 0.01);
      gain2.gain.exponentialRampToValueAtTime(0.0001, t2 + 0.18);

      osc2.connect(gain2);
      gain2.connect(masterGain);
      osc2.start(t2);
      osc2.stop(t2 + 0.20);
    } catch (err) {}
  }

  /**
   * 5. Deactivation / Cancel Sweep
   */
  playDeactivate() {
    if (this.muted) return;
    const ctx = this.getAudioContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.001, now);
      masterGain.gain.exponentialRampToValueAtTime(this.volume * 0.35, now + 0.02);
      masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.20);
      masterGain.connect(ctx.destination);

      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(780, now);
      osc.frequency.exponentialRampToValueAtTime(320, now + 0.18);

      osc.connect(masterGain);
      osc.start(now);
      osc.stop(now + 0.22);
    } catch (err) {}
  }

  /**
   * 6. Warning / Error Cautionary Tone
   */
  playError() {
    if (this.muted) return;
    const ctx = this.getAudioContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.001, now);
      masterGain.gain.exponentialRampToValueAtTime(this.volume * 0.4, now + 0.02);
      masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
      masterGain.connect(ctx.destination);

      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(140, now + 0.22);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(350, now);

      osc.connect(filter);
      filter.connect(masterGain);

      osc.start(now);
      osc.stop(now + 0.26);
    } catch (err) {}
  }
}

export const sfx = new SoundEffectsEngine();

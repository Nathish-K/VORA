/**
 * AudioAnalyzer Utility
 * Extracts normalized metrics (volume, bass, mid, treble, frequencyAverage, isSpeaking)
 * from FFT frequency data and amplitude without creating a second microphone stream.
 */

export function createDefaultAudioData() {
  return {
    volume: 0,
    bass: 0,
    mid: 0,
    treble: 0,
    frequencyAverage: 0,
    isSpeaking: false,
    bins: new Array(32).fill(0),
  };
}

export function extractAudioMetrics(frequencyData, amplitude = 0, targetRef = null, smoothingFactor = 0.2) {
  const defaultBins = new Array(32).fill(0);
  if (!frequencyData || frequencyData.length === 0) {
    const fallback = createDefaultAudioData();
    if (amplitude > 0.05) {
      fallback.volume = amplitude;
      fallback.isSpeaking = true;
      // Generate synthetic vocal formant bins for TTS speaking
      for (let i = 0; i < 32; i++) {
        const formant = Math.sin((i / 32) * Math.PI) * amplitude * (0.6 + 0.4 * Math.sin(i * 1.5 + Date.now() / 150));
        fallback.bins[i] = Math.max(0, Math.min(1.0, formant));
      }
    }
    if (targetRef) {
      targetRef.current = fallback;
    }
    return fallback;
  }

  const len = frequencyData.length;
  const bins = new Array(Math.min(32, len));
  for (let i = 0; i < bins.length; i++) {
    bins[i] = frequencyData[i] / 255.0;
  }

  // Split FFT bins into Bass (20-250Hz), Mid (250-4000Hz), Treble (4000-20000Hz)
  const bassEnd = Math.max(1, Math.floor(len * 0.15));
  const midEnd = Math.max(bassEnd + 1, Math.floor(len * 0.60));

  let bassSum = 0;
  for (let i = 0; i < bassEnd; i++) {
    bassSum += frequencyData[i];
  }
  const rawBass = Math.min(1.0, bassSum / (bassEnd * 255));

  let midSum = 0;
  for (let i = bassEnd; i < midEnd; i++) {
    midSum += frequencyData[i];
  }
  const rawMid = Math.min(1.0, midSum / ((midEnd - bassEnd) * 255));

  let trebleSum = 0;
  for (let i = midEnd; i < len; i++) {
    trebleSum += frequencyData[i];
  }
  const rawTreble = Math.min(1.0, trebleSum / ((len - midEnd) * 255));

  let totalSum = 0;
  for (let i = 0; i < len; i++) {
    totalSum += frequencyData[i];
  }
  const rawAvg = Math.min(1.0, totalSum / (len * 255));
  const rawVolume = Math.min(1.0, Math.max(amplitude, rawAvg));

  const isSpeaking = rawVolume > 0.06;

  // Smooth audio data using exponential LERP
  if (targetRef && targetRef.current) {
    const cur = targetRef.current;
    cur.volume += (rawVolume - cur.volume) * smoothingFactor;
    cur.bass += (rawBass - cur.bass) * smoothingFactor;
    cur.mid += (rawMid - cur.mid) * smoothingFactor;
    cur.treble += (rawTreble - cur.treble) * smoothingFactor;
    cur.frequencyAverage += (rawAvg - cur.frequencyAverage) * smoothingFactor;
    cur.isSpeaking = isSpeaking;
    if (!cur.bins) cur.bins = new Array(bins.length).fill(0);
    for (let i = 0; i < bins.length; i++) {
      cur.bins[i] = (cur.bins[i] || 0) + (bins[i] - (cur.bins[i] || 0)) * smoothingFactor;
    }
    return { ...cur };
  }

  return {
    volume: rawVolume,
    bass: rawBass,
    mid: rawMid,
    treble: rawTreble,
    frequencyAverage: rawAvg,
    isSpeaking,
    bins,
  };
}

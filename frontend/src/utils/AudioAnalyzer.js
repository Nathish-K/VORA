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
  };
}

export function extractAudioMetrics(frequencyData, amplitude = 0, targetRef = null, smoothingFactor = 0.15) {
  if (!frequencyData || frequencyData.length === 0) {
    const fallback = createDefaultAudioData();
    if (targetRef) {
      targetRef.current = fallback;
    }
    return fallback;
  }

  const len = frequencyData.length;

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

  const isSpeaking = rawVolume > 0.08;

  // Smooth audio data using exponential LERP
  if (targetRef && targetRef.current) {
    const cur = targetRef.current;
    cur.volume += (rawVolume - cur.volume) * smoothingFactor;
    cur.bass += (rawBass - cur.bass) * smoothingFactor;
    cur.mid += (rawMid - cur.mid) * smoothingFactor;
    cur.treble += (rawTreble - cur.treble) * smoothingFactor;
    cur.frequencyAverage += (rawAvg - cur.frequencyAverage) * smoothingFactor;
    cur.isSpeaking = isSpeaking;
    return { ...cur };
  }

  return {
    volume: rawVolume,
    bass: rawBass,
    mid: rawMid,
    treble: rawTreble,
    frequencyAverage: rawAvg,
    isSpeaking,
  };
}

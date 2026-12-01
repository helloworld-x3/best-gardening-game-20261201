// Sunpatch Garden — procedural Web Audio effects. No audio files, no network:
// every sound is a small oscillator or filtered-noise phrase, built on first use.

let audioContext = null;
let muted = false;

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

/** Create (or resume) the context from a user gesture; silent when unavailable. */
export function ensureAudio() {
  if (muted) return null;
  try {
    if (!audioContext) {
      const Ctor = window.AudioContext ?? window.webkitAudioContext;
      if (!Ctor) return null;
      audioContext = new Ctor();
    }
    if (audioContext.state === 'suspended') void audioContext.resume();
    return audioContext;
  } catch {
    return null;
  }
}

function tone(freq, startAt, length, type, volume) {
  const ctx = ensureAudio();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime + startAt);
  gain.gain.setValueAtTime(0.0001, ctx.currentTime + startAt);
  gain.gain.exponentialRampToValueAtTime(volume, ctx.currentTime + startAt + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + startAt + length);
  osc.connect(gain).connect(ctx.destination);
  osc.start(ctx.currentTime + startAt);
  osc.stop(ctx.currentTime + startAt + length + 0.05);
}

function noiseBurst(startAt, length, volume, lowpass) {
  const ctx = ensureAudio();
  if (!ctx) return;
  const size = Math.floor(ctx.sampleRate * length);
  const buffer = ctx.createBuffer(1, size, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < size; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / size);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass;
  const gain = ctx.createGain();
  gain.gain.value = volume;
  source.connect(filter).connect(gain).connect(ctx.destination);
  source.start(ctx.currentTime + startAt);
}

export function playPlantSound() {
  tone(220, 0, 0.12, 'triangle', 0.12);
  tone(330, 0.07, 0.14, 'triangle', 0.1);
}

export function playWaterSound() {
  noiseBurst(0, 0.35, 0.14, 1400);
  tone(520, 0.05, 0.2, 'sine', 0.05);
  tone(660, 0.16, 0.18, 'sine', 0.04);
}

export function playHarvestSound() {
  tone(523, 0, 0.1, 'triangle', 0.12);
  tone(659, 0.08, 0.1, 'triangle', 0.12);
  tone(784, 0.16, 0.18, 'triangle', 0.12);
}

export function playCoinSound() {
  tone(988, 0, 0.09, 'sine', 0.1);
  tone(1319, 0.07, 0.16, 'sine', 0.09);
}

export function playErrorSound() {
  tone(160, 0, 0.14, 'square', 0.05);
}

export function playDaySound() {
  tone(392, 0, 0.14, 'triangle', 0.1);
  tone(523, 0.12, 0.14, 'triangle', 0.1);
  tone(659, 0.24, 0.22, 'triangle', 0.1);
}

export function playClickSound() {
  tone(700, 0, 0.05, 'sine', 0.06);
}

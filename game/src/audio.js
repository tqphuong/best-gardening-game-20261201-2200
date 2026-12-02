// Tiny WebAudio synth for Sunny Hollow: every sound is generated, no audio files.
// All sounds are original blips and chimes made from oscillators and filtered noise.
let audioCtx = null;
let muted = false;

export function setMuted(value) {
  muted = value;
}

function context() {
  if (audioCtx === null) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    audioCtx = new AC();
  }
  if (audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}

function tone(freq, startAt, length, type, volume) {
  const ctx = context();
  if (!ctx || muted) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0, ctx.currentTime + startAt);
  gain.gain.linearRampToValueAtTime(volume, ctx.currentTime + startAt + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + startAt + length);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(ctx.currentTime + startAt);
  osc.stop(ctx.currentTime + startAt + length + 0.05);
}

function noiseBurst(startAt, length, volume) {
  const ctx = context();
  if (!ctx || muted) return;
  const size = Math.floor(ctx.sampleRate * length);
  const buffer = ctx.createBuffer(1, size, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < size; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / size);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 1800;
  const gain = ctx.createGain();
  gain.gain.value = volume;
  source.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  source.start(ctx.currentTime + startAt);
}

export const sounds = {
  plant() { tone(420, 0, 0.12, 'triangle', 0.18); tone(640, 0.07, 0.14, 'triangle', 0.14); },
  water() { noiseBurst(0, 0.35, 0.22); tone(300, 0.05, 0.2, 'sine', 0.08); },
  harvest() { tone(523, 0, 0.12, 'sine', 0.2); tone(659, 0.08, 0.12, 'sine', 0.2); tone(784, 0.16, 0.2, 'sine', 0.2); },
  coin() { tone(988, 0, 0.1, 'square', 0.08); tone(1319, 0.08, 0.18, 'square', 0.08); },
  weed() { noiseBurst(0, 0.12, 0.15); },
  error() { tone(160, 0, 0.18, 'sawtooth', 0.1); },
  click() { tone(700, 0, 0.06, 'triangle', 0.1); },
  day() { tone(392, 0, 0.15, 'sine', 0.15); tone(523, 0.12, 0.15, 'sine', 0.15); tone(659, 0.24, 0.25, 'sine', 0.15); },
  win() {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.13, 0.25, 'triangle', 0.18));
  },
};

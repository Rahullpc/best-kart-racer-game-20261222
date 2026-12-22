// TILTYARD audio: fully procedural WebAudio, no assets, no network.
// Engine hum follows speed; pickups, hits and the finish fanfare are
// short oscillator phrases in the Gazette's brass-and-paper key.

let ctx = null;
let engine = null;
let muted = false;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  engine = ctx.createOscillator();
  const gain = ctx.createGain();
  engine.type = 'sawtooth';
  engine.frequency.value = 55;
  gain.gain.value = 0;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  engine.connect(filter).connect(gain).connect(ctx.destination);
  engine.start();
  engine.gainNode = gain;
  return ctx;
}

export function setMuted(value) {
  muted = value;
  if (engine) engine.gainNode.gain.value = 0;
  return muted;
}
export function isMuted() { return muted; }

export function engineSound(speedRatio, racing) {
  if (!ctx || !engine || muted) return;
  const t = ctx.currentTime;
  engine.frequency.setTargetAtTime(52 + speedRatio * 118, t, 0.08);
  engine.gainNode.gain.setTargetAtTime(racing ? 0.028 + speedRatio * 0.03 : 0, t, 0.12);
}

function tone(freq, at, dur, type = 'triangle', vol = 0.12) {
  if (!ctx || muted) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(vol, ctx.currentTime + at);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + at + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(ctx.currentTime + at);
  osc.stop(ctx.currentTime + at + dur + 0.02);
}

export function pickupSound() { tone(880, 0, 0.12); tone(1318, 0.07, 0.16); }
export function useSound() { tone(523, 0, 0.1, 'square', 0.06); tone(784, 0.06, 0.14, 'square', 0.06); }
export function hitSound() { tone(160, 0, 0.22, 'sawtooth', 0.1); tone(110, 0.05, 0.26, 'sawtooth', 0.08); }
export function lapSound() { tone(659, 0, 0.14); tone(988, 0.1, 0.2); }
export function countSound(final) { tone(final ? 1046 : 440, 0, final ? 0.4 : 0.16, 'square', 0.07); }
export function fanfareSound() {
  [523, 659, 784, 1046, 784, 1046].forEach((f, i) => tone(f, i * 0.13, 0.3, 'triangle', 0.13));
}

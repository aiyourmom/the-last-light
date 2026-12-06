// Sound, all synthesized with WebAudio — no audio files, no network.
// A soft click for footsteps and buttons, a chime for picking things up,
// a warm swell when the lamp lights, and a low wind that never stops.
let ctx = null;
let windGain = null;
let muted = false;

function ensureContext() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  ctx = new AudioCtx();
  startWind();
  return ctx;
}

function startWind() {
  const length = ctx.sampleRate * 2;
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < length; i += 1) {
    const white = Math.random() * 2 - 1;
    last = last * 0.97 + white * 0.03;
    data[i] = last * 2.2;
  }
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  windGain = ctx.createGain();
  windGain.gain.value = muted ? 0 : 0.05;
  source.connect(filter);
  filter.connect(windGain);
  windGain.connect(ctx.destination);
  source.start();
}

function tone(freq, dur, type, gainValue, when = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.value = freq;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(gainValue, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

export function unlockAudio() {
  ensureContext();
}

export function setMuted(value) {
  muted = value;
  if (windGain) windGain.gain.value = muted ? 0 : 0.05;
}

export function isMuted() {
  return muted;
}

export function playClick() {
  ensureContext();
  tone(620, 0.07, 'triangle', 0.12);
}

export function playStep() {
  if (!ctx || muted) return;
  tone(180, 0.05, 'sine', 0.05);
}

export function playPickup() {
  ensureContext();
  tone(880, 0.12, 'sine', 0.14);
  tone(1318, 0.18, 'sine', 0.12, 0.07);
}

export function playSuccess() {
  ensureContext();
  tone(523, 0.25, 'sine', 0.14);
  tone(659, 0.25, 'sine', 0.14, 0.1);
  tone(784, 0.4, 'sine', 0.16, 0.2);
}

export function playDoor() {
  ensureContext();
  tone(220, 0.18, 'triangle', 0.1);
  tone(165, 0.22, 'triangle', 0.1, 0.09);
}

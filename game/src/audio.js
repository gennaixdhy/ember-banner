// Ember Banner sound: every effect and the war-drum loop are synthesized
// with WebAudio — the game ships no audio files and loads nothing.

let ctx = null;
let master = null;
let musicTimer = null;
let step = 0;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
  } catch (e) { ctx = null; }
}

function tone(freq, dur, type, vol, slideTo, delay) {
  if (!ctx) return;
  const t0 = ctx.currentTime + (delay || 0);
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  gain.gain.setValueAtTime(vol || 0.15, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(gain).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise(dur, vol, filterFreq, delay) {
  if (!ctx) return;
  const t0 = ctx.currentTime + (delay || 0);
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq || 1200;
  const gain = ctx.createGain();
  gain.gain.value = vol || 0.2;
  src.connect(filter).connect(gain).connect(master);
  src.start(t0);
}

export const sfx = {
  select() { tone(660, 0.07, 'triangle', 0.08); },
  move() { noise(0.12, 0.05, 700); tone(220, 0.1, 'sine', 0.04, 180); },
  sword() { noise(0.16, 0.16, 3200); tone(880, 0.12, 'sawtooth', 0.05, 220); },
  bow() { tone(1200, 0.14, 'sine', 0.07, 500); noise(0.08, 0.06, 2400); },
  fire() { noise(0.45, 0.22, 900); tone(140, 0.4, 'sawtooth', 0.08, 60); },
  heal() { [523, 659, 784].forEach((f, i) => tone(f, 0.22, 'sine', 0.09, null, i * 0.09)); },
  hurt() { tone(180, 0.16, 'square', 0.07, 90); },
  die() { tone(320, 0.5, 'triangle', 0.12, 55); noise(0.35, 0.1, 500); },
  turn() { tone(440, 0.1, 'triangle', 0.07); tone(587, 0.12, 'triangle', 0.07, null, 0.09); },
  error() { tone(160, 0.14, 'square', 0.06, 130); },
  victory() { [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, 0.34, 'triangle', 0.11, null, i * 0.13)); },
  defeat() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.4, 'triangle', 0.1, null, i * 0.17)); },
};

// A slow war-drum and low-string loop in D minor, quiet under the battle.
const BASS = [73.4, 0, 73.4, 87.3, 0, 73.4, 65.4, 0, 73.4, 0, 73.4, 98, 87.3, 0, 82.4, 0];
export function startMusic() {
  if (!ctx || musicTimer) return;
  musicTimer = setInterval(() => {
    if (!ctx) return;
    const i = step++ % 16;
    if (i % 4 === 0) { tone(58, 0.32, 'sine', 0.24, 38); noise(0.1, 0.05, 400); }
    if (i % 8 === 6) noise(0.07, 0.045, 1800);
    const bass = BASS[i];
    if (bass) tone(bass, 0.42, 'triangle', 0.1);
    if (i === 0) tone(293.7, 1.6, 'sine', 0.028);
    if (i === 8) tone(349.2, 1.6, 'sine', 0.024);
  }, 300);
}

export function setMuted(muted) {
  if (master) master.gain.value = muted ? 0 : 0.5;
}

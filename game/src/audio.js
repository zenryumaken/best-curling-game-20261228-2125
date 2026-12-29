// Procedural sound, no files: granite clicks, the low rumble of a
// stone on pebbled ice, brush strokes while sweeping, and a soft
// chime when an end is scored. Everything is synthesised so the
// game folder stays self-contained and silent until first input.

let ctx = null;
let muted = false;
let rumble = null;

export function setMuted(value) { muted = value; if (muted) stopRumble(); }
export function isMuted() { return muted; }

function ensure() {
  if (muted) return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function noiseBuffer(seconds) {
  const buf = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buf;
}

export function stoneClick(power) {
  const ac = ensure(); if (!ac) return;
  const t = ac.currentTime;
  const src = ac.createBufferSource(); src.buffer = noiseBuffer(0.09);
  const filter = ac.createBiquadFilter(); filter.type = 'bandpass';
  filter.frequency.value = 1900 + Math.min(1400, power * 3);
  filter.Q.value = 7;
  const gain = ac.createGain();
  const level = Math.min(0.5, 0.08 + power / 700);
  gain.gain.setValueAtTime(level, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
  src.connect(filter).connect(gain).connect(ac.destination);
  src.start(t);
}

export function brushStroke(intensity) {
  const ac = ensure(); if (!ac || intensity < 0.15) return;
  const t = ac.currentTime;
  const src = ac.createBufferSource(); src.buffer = noiseBuffer(0.16);
  const filter = ac.createBiquadFilter(); filter.type = 'highpass';
  filter.frequency.value = 2600;
  const gain = ac.createGain();
  gain.gain.setValueAtTime(0.05 * intensity, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
  src.connect(filter).connect(gain).connect(ac.destination);
  src.start(t);
}

export function startRumble() {
  const ac = ensure(); if (!ac || rumble) return;
  const src = ac.createBufferSource(); src.buffer = noiseBuffer(2); src.loop = true;
  const filter = ac.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 320;
  const gain = ac.createGain(); gain.gain.value = 0.0;
  src.connect(filter).connect(gain).connect(ac.destination);
  src.start();
  rumble = { src, gain, filter };
}

export function setRumble(speed) {
  if (!rumble || !ctx) return;
  const t = ctx.currentTime;
  rumble.gain.gain.setTargetAtTime(Math.min(0.14, speed / 2600), t, 0.08);
  rumble.filter.frequency.setTargetAtTime(240 + speed * 0.7, t, 0.08);
}

export function stopRumble() {
  if (!rumble || !ctx) { rumble = null; return; }
  const { src, gain } = rumble;
  gain.gain.setTargetAtTime(0, ctx.currentTime, 0.06);
  setTimeout(() => { try { src.stop(); } catch { /* already stopped */ } }, 240);
  rumble = null;
}

export function scoreChime(points) {
  const ac = ensure(); if (!ac) return;
  const notes = [523.25, 659.25, 783.99, 1046.5];
  for (let i = 0; i < Math.min(4, Math.max(1, points)); i++) {
    const t = ac.currentTime + i * 0.13;
    const osc = ac.createOscillator(); osc.type = 'sine';
    osc.frequency.value = notes[i];
    const gain = ac.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.12, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
    osc.connect(gain).connect(ac.destination);
    osc.start(t); osc.stop(t + 0.6);
  }
}

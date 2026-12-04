// ASTRAL DRIFT — procedural sound. No audio files: every blip is a
// small WebAudio oscillator shaped in code. Mute with M.

function newAudio() {
  return { ctx: null, muted: false, hum: null, humGain: null, started: false };
}

function audioUnlock(A) {
  if (A.started) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    A.ctx = new AC();
    A.started = true;
    // A low thruster hum that the game loop bends with thrust.
    const osc = A.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.value = 52;
    const filt = A.ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.value = 240;
    const gain = A.ctx.createGain();
    gain.gain.value = 0;
    osc.connect(filt); filt.connect(gain); gain.connect(A.ctx.destination);
    osc.start();
    A.hum = osc; A.humGain = gain;
  } catch (e) { /* sound is optional; the game plays on silently */ }
}

function audioSetThrust(A, on) {
  if (!A.ctx || !A.humGain) return;
  const target = (!A.muted && on) ? 0.045 : 0;
  A.humGain.gain.setTargetAtTime(target, A.ctx.currentTime, 0.12);
}

function audioBlip(A, freq, dur, type, vol, slideTo) {
  if (!A.ctx || A.muted) return;
  try {
    const t = A.ctx.currentTime;
    const osc = A.ctx.createOscillator();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    const gain = A.ctx.createGain();
    gain.gain.setValueAtTime(vol || 0.12, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain); gain.connect(A.ctx.destination);
    osc.start(t); osc.stop(t + dur + 0.02);
  } catch (e) { /* ignore */ }
}

const SFX = {
  pickup(A) { audioBlip(A, 660, 0.16, 'sine', 0.12, 990); },
  survey(A) { audioBlip(A, 440, 0.5, 'triangle', 0.12, 880); audioBlip(A, 880, 0.4, 'sine', 0.08, 1320); },
  scan(A) { audioBlip(A, 1200, 0.3, 'sine', 0.07, 700); },
  dock(A) { audioBlip(A, 520, 0.2, 'triangle', 0.12); setTimeout(() => audioBlip(A, 780, 0.3, 'triangle', 0.12), 140); },
  buy(A) { audioBlip(A, 700, 0.12, 'square', 0.06, 940); },
  mission(A) { audioBlip(A, 523, 0.18, 'triangle', 0.12); setTimeout(() => audioBlip(A, 659, 0.18, 'triangle', 0.12), 130); setTimeout(() => audioBlip(A, 784, 0.3, 'triangle', 0.12), 260); },
  alarm(A) { audioBlip(A, 220, 0.4, 'sawtooth', 0.09, 180); },
  wormhole(A) { audioBlip(A, 300, 0.7, 'sine', 0.12, 1400); },
  deny(A) { audioBlip(A, 160, 0.18, 'square', 0.07, 120); },
};

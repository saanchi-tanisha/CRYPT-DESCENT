// ============================================================
// sound.js: sound effects made in code (no files needed)
// ============================================================

let audioCtx = null;

// Browsers only allow sound after a key press or click
function unlockAudio() {
  if (!audioCtx) {
    try {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    } catch (err) {
      audioCtx = null;
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
}

function tone(freq, dur, type = 'square', vol = 0.07, when = 0, slideTo = null) {
  if (!audioCtx || state.muted) return;
  const t0 = audioCtx.currentTime + when;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

const SFX = {
  hit:     () => tone(180, 0.08, 'square', 0.07, 0, 90),
  hurt:    () => tone(120, 0.18, 'sawtooth', 0.09, 0, 60),
  kill:    () => { tone(300, 0.1, 'triangle', 0.08); tone(200, 0.15, 'triangle', 0.08, 0.08); },
  coin:    () => { tone(880, 0.06, 'sine', 0.06); tone(1320, 0.08, 'sine', 0.06, 0.05); },
  pickup:  () => tone(660, 0.09, 'sine', 0.07),
  heal:    () => { tone(440, 0.1, 'sine', 0.07); tone(660, 0.12, 'sine', 0.07, 0.09); },
  levelup: () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.16, 'triangle', 0.08, i * 0.1)); },
  descend: () => tone(250, 0.5, 'sawtooth', 0.05, 0, 600),
  death:   () => tone(220, 1.0, 'sawtooth', 0.1, 0, 40),
};

function sfx(name) {
  if (SFX[name]) SFX[name]();
}
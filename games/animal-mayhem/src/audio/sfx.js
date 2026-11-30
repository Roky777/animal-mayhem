/** Small synthesized interaction accents (Web Audio); generated animal voices/music live in asset_map.json. */
let ctx = null;
let volume = 0.8;

export function setSfxVolume(v) { volume = Math.max(0, Math.min(1, v)); }

function ac() {
  if (!ctx) {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    ctx = new C();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', slideTo = null, gain = 0.25, delay = 0) {
  const c = ac();
  if (!c || volume <= 0) return;
  const t = c.currentTime + delay;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain * volume, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination);
  o.start(t);
  o.stop(t + dur + 0.05);
}

export const sfx = {
  unlock() { ac(); },
  rustle() { tone(420, 0.12, 'triangle', 260, 0.15); },
  plop() { tone(520, 0.12, 'sine', 180, 0.3); },
  pick() { tone(600, 0.08, 'sine', 900, 0.2); },
  chomp() { tone(220, 0.07, 'square', 120, 0.15); tone(240, 0.07, 'square', 130, 0.15, 0.12); },
  yay() { [523, 659, 784].forEach((f, i) => tone(f, 0.18, 'triangle', null, 0.18, i * 0.08)); },
  chime(step = 0) { const notes = [523, 587, 659, 784, 880]; tone(notes[step % notes.length], 0.22, 'sine', null, 0.2); },
  pop() { tone(440, 0.09, 'sine', 680, 0.22); },
  burp() { tone(130, 0.45, 'sawtooth', 70, 0.18); },
  nope() { tone(330, 0.14, 'sine', 290, 0.1); }, // soft gentle wood-tap, never a harsh buzzer
};

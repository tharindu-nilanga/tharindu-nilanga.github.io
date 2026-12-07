/**
 * Synthesised micro-feedback (§10). Muted by default, never autoplays before
 * a user gesture, and the COMMIT cue is identical for right and wrong answers —
 * a commit sound that differed by outcome would leak the verdict (§3.1).
 */
import { getSettings } from './storage.js';

let ctx = null;
let master = null;

function ensure() {
  if (!ctx && typeof AudioContext !== 'undefined') {
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = 0.35;
    const comp = ctx.createDynamicsCompressor();
    master.connect(comp).connect(ctx.destination);
  }
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

function tone({ freq, to, type = 'sine', dur = 0.12, gain = 0.3, delay = 0 }) {
  const c = ensure();
  if (!c) return;
  const t0 = c.currentTime + delay;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (to) osc.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

const CUES = {
  select: () => tone({ freq: 880, type: 'sine', dur: 0.03, gain: 0.18 }),
  // one neutral tick — the same whether the answer was right or wrong
  commit: () => tone({ freq: 620, type: 'triangle', dur: 0.07, gain: 0.22 }),
  correct: () => {
    tone({ freq: 659, dur: 0.09, gain: 0.24 });
    tone({ freq: 880, dur: 0.11, gain: 0.22, delay: 0.09 });
  },
  wrong: () => tone({ freq: 220, type: 'sine', dur: 0.14, gain: 0.2 }),
  tick: () => tone({ freq: 1000, type: 'square', dur: 0.015, gain: 0.08 }),
  'callout:good': () => tone({ freq: 784, to: 1046, dur: 0.14, gain: 0.22 }),
  'callout:bad': () => tone({ freq: 233, to: 196, dur: 0.16, gain: 0.2 }),
  'callout:warn': () => tone({ freq: 880, to: 1174, dur: 0.13, gain: 0.2 }),
  'callout:clutch': () => tone({ freq: 1318, dur: 0.1, gain: 0.24 }),
  'callout:sweep': () => {
    [784, 988, 1318].forEach((f, i) => tone({ freq: f, dur: 0.1, gain: 0.2, delay: i * 0.07 }));
  },
};

export function play(name) {
  const s = getSettings();
  if (!s.sound) return;
  const cue = CUES[name];
  if (cue) cue();
}

export function primeAudio() {
  ensure();
}

export function setSound(on) {
  if (on) ensure();
  return on;
}

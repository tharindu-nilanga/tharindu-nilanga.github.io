/** Web Audio micro-feedback. Muted by default; created lazily on first gesture. */

let ctx = null;
let muted = true;

function ensureCtx() {
  if (!ctx && typeof AudioContext !== 'undefined') {
    ctx = new AudioContext();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

const RECIPES = {
  select: { f: 440, type: 'sine', dur: 0.05, gain: 0.05 },
  commit: { f: 620, type: 'triangle', dur: 0.09, gain: 0.07 },
  correct: { f: 880, type: 'sine', dur: 0.16, gain: 0.08, slide: 1180 },
  wrong: { f: 200, type: 'square', dur: 0.16, gain: 0.06, slide: 130 },
  tick: { f: 1200, type: 'sine', dur: 0.03, gain: 0.035 },
};

export function play(name) {
  if (muted) return;
  const c = ensureCtx();
  if (!c) return;
  const recipe = RECIPES[name];
  if (!recipe) return;

  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = recipe.type;
  osc.frequency.setValueAtTime(recipe.f, c.currentTime);
  if (recipe.slide) osc.frequency.exponentialRampToValueAtTime(recipe.slide, c.currentTime + recipe.dur);

  gain.gain.setValueAtTime(recipe.gain, c.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + recipe.dur);

  osc.connect(gain).connect(c.destination);
  osc.start();
  osc.stop(c.currentTime + recipe.dur + 0.02);
}

export function toggleMute() {
  muted = !muted;
  if (!muted) {
    ensureCtx();
    play('select');
  }
  return muted;
}

export function isMuted() {
  return muted;
}

/** Unlock audio on the first real user gesture (browsers require one). */
export function primeAudio() {
  ensureCtx();
}

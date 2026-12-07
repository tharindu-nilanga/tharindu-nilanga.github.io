/**
 * Deterministic PRNG + shareable codes.
 * Same seed must always produce the same question order and the same option order,
 * on both clients, in any browser.
 */

const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'; // 32 chars, no 0/O/1/I
const CODE_LEN = 5;

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function seedFromCode(code) {
  const clean = String(code || '').toUpperCase().replace(/[^0-9A-Z]/g, '');
  let seed = 0x9e3779b9;
  for (const ch of clean) {
    const idx = ALPHABET.indexOf(ch);
    seed = (Math.imul(seed ^ (idx < 0 ? 31 : idx), 0x85ebca6b) >>> 0) || 1;
  }
  return seed >>> 0;
}

export function codeFromSeed(seed) {
  const n = seed >>> 0;
  let out = '';
  for (let i = 0; i < CODE_LEN; i++) out += ALPHABET[(n >>> (i * 5)) & 31];
  return out;
}

export function randomCode() {
  return codeFromSeed((Math.random() * 0xffffffff) >>> 0);
}

/** Fisher–Yates driven by the supplied PRNG. Returns a new array. */
export function shuffleSeeded(arr, rng) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Deterministic permutation of 0..3 for option shuffling — identical for both players. */
export function optionOrder(seed, questionIndex) {
  const rng = mulberry32((seed ^ Math.imul(questionIndex + 1, 0x9e3779b9)) >>> 0);
  return shuffleSeeded([0, 1, 2, 3], rng);
}

/* ---------- replay links (the no-network fallback) ---------- */

function b64encode(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function b64decode(str) {
  const pad = str.length % 4 ? '='.repeat(4 - (str.length % 4)) : '';
  const bin = atob(str.replace(/-/g, '+').replace(/_/g, '/') + pad);
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export function encodeReplay(run) {
  return b64encode(JSON.stringify(run));
}

export function decodeReplay(str) {
  try {
    const run = JSON.parse(b64decode(str));
    if (!run || typeof run.seed !== 'number' || !Array.isArray(run.picks)) return null;
    return run;
  } catch {
    return null;
  }
}

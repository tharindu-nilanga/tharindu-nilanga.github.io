/**
 * Loads the level banks, validates them, and picks seeded question sets.
 * Answer keys live in the JSON — the bank is public by design (open source repo),
 * and a duel never transmits an answer.
 */
import { shuffleSeeded, mulberry32, optionOrder } from '../shared/seed.js';

const FILES = {
  1: 'level-1-foundations.json',
  2: 'level-2-identities.json',
  3: 'level-3-equations-compound.json',
  4: 'level-4-inverse-triangles.json',
  5: 'level-5-advanced-analysis.json',
};

const cache = new Map();
const missing = new Set();

const REQUIRED = ['id', 'level', 'prompt', 'options', 'correctIndex', 'answerExpr', 'explanation'];

export function validateRecord(q) {
  if (!q || typeof q !== 'object') throw new Error('question record is not an object');
  for (const field of REQUIRED) {
    if (q[field] == null) throw new Error(`question ${q.id || '(no id)'} is missing "${field}"`);
  }
  if (!Array.isArray(q.options) || q.options.length !== 4) {
    throw new Error(`question ${q.id} must have exactly 4 options`);
  }
  if (!(q.correctIndex >= 0 && q.correctIndex < 4)) {
    throw new Error(`question ${q.id} has correctIndex out of range`);
  }
  if (new Set(q.options).size !== 4) {
    throw new Error(`question ${q.id} has duplicate options`);
  }
}

export async function loadLevel(level) {
  if (cache.has(level)) return cache.get(level);
  if (missing.has(level)) return [];

  const file = FILES[level];
  if (!file) return [];

  let records = [];
  try {
    const res = await fetch(new URL(`../data/trig/${file}`, import.meta.url));
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    records = await res.json();
  } catch {
    missing.add(level);
    return [];
  }

  if (!Array.isArray(records)) {
    missing.add(level);
    return [];
  }

  const valid = [];
  for (const rec of records) {
    try {
      validateRecord(rec);
      valid.push(rec);
    } catch (err) {
      console.warn('[bank] rejected a record:', err.message);
    }
  }
  cache.set(level, valid);
  return valid;
}

export async function availableLevels() {
  const out = [];
  for (const level of Object.keys(FILES).map(Number)) {
    const list = await loadLevel(level);
    if (list.length) out.push({ level, count: list.length });
  }
  return out;
}

/** Seeded pick, no repeats. Falls back to fewer questions if the bank is small. */
export function pickQuestions(records, { count = 5, seed = 1 } = {}) {
  if (!records.length) return [];
  const rng = mulberry32(seed >>> 0);
  const shuffled = shuffleSeeded(records, rng);
  const n = Math.min(count, shuffled.length);
  return shuffled.slice(0, n);
}

/**
 * Shuffle an option list for display, deterministically per (seed, question index).
 * Returns { prompt, options } with the key moved to wherever it lands.
 */
export function presentQuestion(record, seed, index) {
  const order = optionOrder(seed, index);
  const options = order.map((i) => record.options[i]);

  // Distractor metadata is keyed by the ORIGINAL option index. After shuffling,
  // display index d shows original option order[d] — so the map must be rebuilt
  // against display indices, or every autopsy says "unknown".
  const distractors = {};
  order.forEach((originalIndex, displayIndex) => {
    const meta = (record.distractors || {})[originalIndex];
    if (meta) distractors[displayIndex] = meta;
  });

  return {
    sourceId: record.id,
    prompt: record.prompt,
    options,
    correctIndex: order.indexOf(record.correctIndex),
    explanation: record.explanation,
    working: Array.isArray(record.working) ? record.working : null,
    distractors,
    level: record.level,
    subtopic: record.subtopic,
    timeTargetSec: record.timeTargetSec,
  };
}

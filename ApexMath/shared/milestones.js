/**
 * Milestones — the "what did you just do" layer.
 *
 * Pure functions over a run summary. No network, no timers, no hidden state.
 * `evaluate(run, earned)` returns the ids that should be awarded; the caller
 * writes them into the profile. Awards are idempotent and never revoked.
 */

/**
 * @typedef {object} Run
 * @property {'duel'|'drill'|'gauntlet'|'daily'} mode
 * @property {number} [level]
 * @property {number} attempts            questions attempted
 * @property {number} correct
 * @property {number} streakMax           longest correct streak in the run
 * @property {'win'|'loss'|'draw'|'n/a'} outcome
 * @property {number} [margin]            final score minus opponent (duels)
 * @property {number} [maxDeficit]        most points ever behind at any point (duels)
 * @property {number} [clutchHits]        correct answers with < 15s left
 * @property {number} [fastestSolveMs]    fastest correct solve
 * @property {number} [timeLimitMs]       clock the solve happened against
 * @property {string|null} [opponent]     e.g. 'bot:brutal', 'human'
 * @property {number} [dailyStreak]       consecutive days completed
 * @property {boolean} [firstEverCorrect]
 */

export const MILESTONES = [
  {
    id: 'first-blood',
    name: 'First Blood',
    blurb: 'Your first correct answer. It only happens once.',
    tier: 'bronze',
    test: (r) => !!r.firstEverCorrect || (r.attempts >= 1 && r.correct >= 1),
  },
  {
    id: 'clean-sweep',
    name: 'Clean Sweep',
    blurb: 'Every question right, in one run.',
    tier: 'silver',
    test: (r) => r.attempts >= 5 && r.correct === r.attempts,
  },
  {
    id: 'comeback-king',
    name: 'Comeback King',
    blurb: 'Won a match after being 300 or more behind.',
    tier: 'gold',
    test: (r) => r.outcome === 'win' && (r.maxDeficit || 0) >= 300,
  },
  {
    id: 'clutch-solver',
    name: 'Clutch Solver',
    blurb: 'Three answers inside the final fifteen seconds of a round.',
    tier: 'gold',
    test: (r) => (r.clutchHits || 0) >= 3,
  },
  {
    id: 'paper-finisher',
    name: 'Paper Finisher',
    blurb: 'Committed correctly with under a tenth of the clock left.',
    tier: 'silver',
    test: (r) =>
      r.fastestSolveMs != null &&
      r.timeLimitMs > 0 &&
      r.fastestSolveMs <= r.timeLimitMs * 0.1,
  },
  {
    id: 'photo-finish',
    name: 'Photo Finish',
    blurb: 'Won by fewer than fifty points.',
    tier: 'silver',
    test: (r) => r.outcome === 'win' && r.margin > 0 && r.margin < 50,
  },
  {
    id: 'in-flow',
    name: 'In Flow',
    blurb: 'Reached the top of the streak ladder — 2.0× and holding.',
    tier: 'silver',
    test: (r) => (r.streakMax || 0) >= 4,
  },
  {
    id: 'unbroken',
    name: 'Unbroken',
    blurb: 'Eight correct in a row in a single drill.',
    tier: 'bronze',
    test: (r) => r.mode === 'drill' && (r.streakMax || 0) >= 8,
  },
  {
    id: 'bot-breaker',
    name: 'Bot Breaker',
    blurb: 'Beat the Brutal bot. It does not go easy.',
    tier: 'gold',
    test: (r) => r.outcome === 'win' && r.opponent === 'bot:brutal',
  },
  {
    id: 'daily-habit',
    name: 'Daily Habit',
    blurb: 'Three daily sets in a row.',
    tier: 'bronze',
    test: (r) => (r.dailyStreak || 0) >= 3,
  },
];

export function milestoneById(id) {
  return MILESTONES.find((m) => m.id === id) || null;
}

/**
 * @param {Run} run
 * @param {Record<string, {count:number}>} earned  current profile.milestones
 * @returns {string[]} ids to award now
 */
export function evaluateMilestones(run, earned = {}) {
  const safe = run || {};
  const awards = [];
  for (const m of MILESTONES) {
    if (earned && earned[m.id]) continue; // already held; re-earning is handled by the caller
    let hit = false;
    try {
      hit = !!m.test(safe);
    } catch {
      hit = false; // a milestone must never break a match
    }
    if (hit) awards.push(m.id);
  }
  return awards;
}

/** Apply awards to a store, returning a new store (never mutates). */
export function applyAwards(store = {}, ids = [], now = new Date().toISOString()) {
  const next = { ...store };
  for (const id of ids) {
    const prev = next[id];
    next[id] = prev
      ? { ...prev, count: prev.count + 1, lastAt: now }
      : { count: 1, firstAt: now, lastAt: now };
  }
  return next;
}

export function earnedList(store = {}) {
  return MILESTONES.filter((m) => store[m.id]).map((m) => ({
    ...m,
    count: store[m.id].count,
    firstAt: store[m.id].firstAt,
  }));
}

/**
 * Every tunable in the game lives here and nowhere else.
 * Changing a number here must be the only edit needed to re-tune the economy.
 */

export const BALANCE = {
  speedBonusMaxPct: 0.20,
  wrongPenaltyFactor: 1.0,
  streakMultipliers: [1.0, 1.2, 1.5, 2.0],
  scoreFloor: 0, // display only — raw score is unbounded
  minResponseMs: 300,
  questionCounts: [5, 8, 10],
  elo: { start: 1000, k: 24, kPlacement: 40, placementGames: 10 },
  reconnectGraceMs: 20000,
};

export const LEVELS = {
  1: { basePoints: 150, timeLimitMs: 90000, speedBonusMax: 30, wrongPenalty: 150, name: 'Foundations' },
  2: { basePoints: 180, timeLimitMs: 120000, speedBonusMax: 36, wrongPenalty: 180, name: 'Identities' },
  3: { basePoints: 210, timeLimitMs: 150000, speedBonusMax: 42, wrongPenalty: 210, name: 'Equations & Compound' },
  4: { basePoints: 240, timeLimitMs: 165000, speedBonusMax: 48, wrongPenalty: 240, name: 'Inverse & Triangles' },
  5: { basePoints: 300, timeLimitMs: 180000, speedBonusMax: 60, wrongPenalty: 300, name: 'Advanced Analysis' },
};

export const BOT_PROFILES = {
  steady: { accuracy: 0.55, timeFactor: 1.1, label: 'Steady' },
  sharp: { accuracy: 0.75, timeFactor: 0.9, label: 'Sharp' },
  brutal: { accuracy: 0.90, timeFactor: 0.75, label: 'Brutal' },
};

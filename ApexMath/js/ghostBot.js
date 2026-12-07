/**
 * A simulated opponent. Fires a commit on a right-skewed human timing curve and
 * picks the correct answer at the profile's accuracy.
 *
 * The bot is tick-driven like everything else: it never sets its own timers, so
 * a test can advance time by calling tick(now) with synthetic values.
 */
import { BOT_PROFILES } from '../shared/balance.js';
import { mulberry32 } from '../shared/seed.js';

export function createBot({ profile = 'steady', seed = 1, roundIndex = 0, timeLimitMs = 90000, correctIndex = 0, optionCount = 4, pace = 0.5 } = {}) {
  const cfg = BOT_PROFILES[profile] || BOT_PROFILES.steady;
  const rng = mulberry32((seed ^ Math.imul(roundIndex + 7, 0x9e3779b9)) >>> 0);

  // Right-skewed: mostly 35–70% of the clock, occasionally nearly all of it.
  const u = rng();
  const base = cfg.timeFactor * (0.35 + 0.4 * u);
  const skew = rng() < 0.18 ? 0.35 + 0.5 * rng() : 0; // occasional slow solve
  const fraction = Math.max(0.08, Math.min(0.97, (base + skew) * pace));

  const willBeCorrect = rng() < cfg.accuracy;
  let pick = correctIndex;
  if (!willBeCorrect) {
    const others = [];
    for (let i = 0; i < optionCount; i++) if (i !== correctIndex) others.push(i);
    pick = others[Math.floor(rng() * others.length)];
  }

  return {
    delayMs: Math.round(timeLimitMs * fraction),
    pick,
    correct: willBeCorrect,
    profile,
  };
}

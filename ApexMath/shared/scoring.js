/**
 * Pure scoring + rating. No DOM, no globals, no side effects.
 * Runs identically on the host client, the guest client, the bot and in tests.
 *
 * INVARIANT: Math.max(0, …) appears exactly once in this codebase, in displayScore().
 * Raw score is authoritative and unbounded; display score exists for the HUD only.
 */
import { BALANCE, LEVELS } from './balance.js';

export function levelConfig(level) {
  return LEVELS[level] || LEVELS[3];
}

/** Linear decay over remaining time, capped at speedBonusMaxPct of base. 0 when untimed. */
export function speedBonus(basePoints, timeLeftMs, timeLimitMs) {
  if (!timeLimitMs || timeLimitMs <= 0) return 0;
  const pct = Math.max(0, Math.min(1, timeLeftMs / timeLimitMs));
  return Math.round(basePoints * BALANCE.speedBonusMaxPct * pct);
}

/** streak = number of consecutive correct answers INCLUDING the current one (min 1). */
export function streakMultiplier(streak) {
  const ladder = BALANCE.streakMultipliers;
  if (!ladder.length) return 1;
  const i = Math.min(Math.max(0, (streak | 0) - 1), ladder.length - 1);
  return ladder[i];
}

export function nextStreak(streak, correct) {
  return correct ? (streak | 0) + 1 : 0;
}

/**
 * Signed points for one answered question.
 * streak is the streak AFTER this answer (so a first correct answer scores at 1.0x).
 */
export function questionScore({ basePoints, timeLeftMs, timeLimitMs, streak, correct }) {
  const level = levelConfig(
    Object.keys(LEVELS).find((k) => LEVELS[k].basePoints === basePoints) || 3
  );
  if (correct) {
    const bonus = speedBonus(basePoints, timeLeftMs, timeLimitMs);
    return Math.round((basePoints + bonus) * streakMultiplier(streak || 1));
  }
  const penalty = level.wrongPenalty != null
    ? level.wrongPenalty
    : Math.round(basePoints * BALANCE.wrongPenaltyFactor);
  return -penalty;
}

/** The ONLY place a score is clamped. Display only. */
export function displayScore(raw) {
  return Math.max(BALANCE.scoreFloor, raw || 0);
}

export function accuracy(correct, attempts) {
  return attempts > 0 ? correct / attempts : 0;
}

/**
 * Zero-sum Elo. Both players use the same K so the delta is exactly symmetric;
 * placement K applies only when BOTH are still in placement.
 */
export function eloDelta(ratingA, ratingB, winner, gamesPlayedA = 99, gamesPlayedB = 99) {
  const { k, kPlacement, placementGames } = BALANCE.elo;
  const bothNew = gamesPlayedA < placementGames && gamesPlayedB < placementGames;
  const K = bothNew ? kPlacement : k;
  const expectedA = 1 / (1 + Math.pow(10, (ratingB - ratingA) / 400));
  const scoreA = winner === 'a' ? 1 : winner === 'b' ? 0 : 0.5;
  const deltaA = Math.round(K * (scoreA - expectedA));
  return { a: deltaA, b: -deltaA, k: K, expectedA };
}

export function tierFor(rating) {
  if (rating >= 1800) return 'Apex Grandmaster';
  if (rating >= 1600) return 'Master';
  if (rating >= 1400) return 'Tactician';
  if (rating >= 1250) return 'Solver';
  if (rating >= 1100) return 'Apprentice';
  return 'Initiate';
}

/**
 * Strict order: score → accuracy → solve time on correct answers → draw.
 * a/b: { score, accuracy, time }
 */
export function resolveWinner(a, b) {
  if (a.score !== b.score) return { winner: a.score > b.score ? 'a' : 'b', tieBreak: 'score' };
  if (a.accuracy !== b.accuracy) return { winner: a.accuracy > b.accuracy ? 'a' : 'b', tieBreak: 'accuracy' };
  if (a.time !== b.time) return { winner: a.time < b.time ? 'a' : 'b', tieBreak: 'time' };
  return { winner: 'draw', tieBreak: 'draw' };
}

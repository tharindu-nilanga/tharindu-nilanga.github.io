/**
 * Momentum callouts — the punctuation between rounds.
 *
 * This module only *decides* which callout a round earned and what it says.
 * It renders nothing, plays nothing and never touches scoring. The UI calls
 * `selectCallout()` from the `round_result` handler, so §3.1's rule holds:
 * a callout is a consequence of resolution, never a new information channel.
 */

export const PRIORITY = ['comeback', 'clean-sweep', 'clutch', 'photo-finish', 'lead-taken', 'lead-lost', 'streak', 'broken'];

export const CALLOUTS = {
  comeback: { copy: 'COMEBACK', tone: 'good', blurb: 'from 300 behind' },
  'clean-sweep': { copy: 'CLEAN SWEEP', tone: 'good', blurb: 'not one wrong' },
  clutch: { copy: 'CLUTCH', tone: 'warn', blurb: 'final fifteen seconds' },
  'photo-finish': { copy: 'BY A HAIR', tone: 'good', blurb: 'under fifty points' },
  'lead-taken': { copy: 'LEAD TAKEN', tone: 'good', blurb: '' },
  'lead-lost': { copy: 'THEY PULL AHEAD', tone: 'bad', blurb: '' },
  streak: { copy: 'IN FLOW', tone: 'warn', blurb: 'streak ×1.5' },
  broken: { copy: 'BROKEN', tone: 'bad', blurb: 'streak reset' },
};

export const CALLOUT_MS = 600;

/**
 * @param {object} ctx
 * @param {number} ctx.prevLead      my score minus theirs BEFORE this round
 * @param {number} ctx.lead          my score minus theirs AFTER this round
 * @param {number} ctx.prevMult      streak multiplier before
 * @param {number} ctx.mult          streak multiplier after
 * @param {boolean} ctx.correct      did I answer this round correctly
 * @param {number} ctx.timeLeftMs    time left when I committed
 * @param {number} ctx.timeLimitMs
 * @param {boolean} ctx.isFinalRound
 * @param {number} [ctx.margin]      final margin, only meaningful on the final round
 * @param {number} [ctx.maxDeficit]  deepest deficit reached during the match
 * @param {boolean} [ctx.cleanSweep] every round correct so far and the match is over
 * @returns {{id:string, copy:string, tone:string, blurb:string}|null}
 */
export function selectCallout(ctx = {}) {
  const {
    prevLead = 0,
    lead = 0,
    prevMult = 1,
    mult = 1,
    correct = false,
    timeLeftMs = Infinity,
    timeLimitMs = 0,
    isFinalRound = false,
    margin = 0,
    maxDeficit = 0,
    cleanSweep = false,
  } = ctx;

  const pick = (id) => (CALLOUTS[id] ? { id, ...CALLOUTS[id] } : null);

  if (isFinalRound && correct && lead > 0 && maxDeficit >= 300) return pick('comeback');
  if (isFinalRound && cleanSweep) return pick('clean-sweep');
  if (correct && timeLimitMs > 0 && timeLeftMs <= 15000) return pick('clutch');
  if (isFinalRound && lead > 0 && margin > 0 && margin < 50) return pick('photo-finish');

  const wasAhead = prevLead > 0;
  const isAhead = lead > 0;
  if (isAhead && !wasAhead && lead !== 0) return pick('lead-taken');
  if (!isAhead && wasAhead && lead !== 0) return pick('lead-lost');

  if (correct && mult >= 1.5 && prevMult < 1.5) return pick('streak');
  if (!correct && prevMult >= 1.2) return pick('broken');

  return null;
}

/** Copy for the bar itself: never a bare number. */
export function deltaLabel(lead) {
  if (lead === 0) return 'tied — no lead';
  return lead > 0 ? `+${lead} ahead` : `${lead} behind`;
}

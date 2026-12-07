/**
 * Lockstep duel state machine.
 *
 * Tick-driven: it never calls setTimeout. The UI (or a test) advances it with
 * tick(nowMs). Everything about §3.1 of the spec — coarse opponent state, frozen
 * score, delayed reveal — lives in this file and must not be re-implemented in the UI.
 */
import { questionScore, nextStreak, resolveWinner, accuracy, levelConfig, streakMultiplier } from '../shared/scoring.js';
import { presentQuestion } from './bank.js';
import { createBot } from './ghostBot.js';

const RESOLVE_BUFFER_MS = 400; // both clients render at the same instant
const FLASH_MS = 2600;         // verdict on screen before the next round

export function createDuel({
  role = 'bot',            // 'host' | 'guest' | 'bot'
  config = { level: 1, count: 5 },
  seed = 1,
  records = [],
  profile = 'steady',
  pace = 0.5,
  send = () => {},
  onUpdate = () => {},
} = {}) {
  const level = levelConfig(config.level);
  const limit = level.timeLimitMs;
  const basePoints = level.basePoints;

  const rounds = records.slice(0, config.count).map((rec, i) => presentQuestion(rec, seed, i));

  let clock = Date.now();
  let unsubscribed = false;

  const state = {
    role,
    seed,
    phase: 'idle',            // idle | countdown | open | locked | resolved | ended
    roundIndex: -1,
    totalRounds: rounds.length,
    question: null,           // { prompt, options } — never carries correctIndex to the UI early
    myPick: null,             // committed answer (null until commit)
    selected: null,           // highlighted option before commit — reversible
    opponent: 'working',      // 'working' | 'locked' | 'out_of_time'
    raw: { me: 0, them: 0 },
    display: { me: 0, them: 0 },
    streak: { me: 0, them: 0 },
    stats: { me: { attempts: 0, correct: 0, timeMs: 0 }, them: { attempts: 0, correct: 0, timeMs: 0 } },
    lastResult: null,
    history: [],              // one entry per resolved round: { index, lead, deltaMe, deltaThem }
    lead: 0,                  // raw me − them, current
    maxDeficit: 0,            // deepest the player ever fell behind, for Comeback King
    streakMult: 1,
    pending: null,            // buffered round_result waiting for its resolveAt
    winner: null,
    tieBreak: null,
    reason: null,
    deadline: 0,
    startedAt: 0,
    nextRoundAt: 0,
  };

  /* ---------- internals ---------- */

  let myCommitAt = null;
  let theirPick = null;
  let theirCommitAt = null;
  let botPlan = null;
  let botFired = false;

  function emit() {
    if (unsubscribed) return;
    // The UI only ever sees the public shape. correctIndex is stripped until resolution.
    const view = {
      ...state,
      question: state.question
        ? {
            prompt: state.question.prompt,
            options: state.question.options,
            subtopic: state.question.subtopic,
            working: state.question.working || null,
            // The distractor map names the error behind each wrong option. It carries no
            // answer information, so it can travel before resolution — the autopsy needs it.
            distractors: state.question.distractors || {},
          }
        : null,
    };
    onUpdate(view);
  }

  function beginRound() {
    state.roundIndex += 1;
    if (state.roundIndex >= rounds.length) return endMatch();

    const q = rounds[state.roundIndex];
    state.question = q;
    state.myPick = null;
    state.opponent = 'working';
    state.lastResult = null;
    state.reason = null;
    state.phase = 'open';
    state.startedAt = clock;
    state.deadline = clock + limit;

    myCommitAt = null;
    theirPick = null;
    theirCommitAt = null;
    botPlan = null;
    botFired = false;

    if (role === 'host') {
      send({
        type: 'round_start',
        roundIndex: state.roundIndex,
        prompt: q.prompt,
        options: q.options,
        timeLimitMs: limit,
        startsAt: clock,
      });
    }

    if (role === 'bot') {
      botPlan = createBot({
        profile,
        seed,
        roundIndex: state.roundIndex,
        timeLimitMs: limit,
        correctIndex: q.correctIndex,
        optionCount: q.options.length,
        pace,
      });
      botPlan.fireAt = clock + botPlan.delayMs;
    }

    emit();
  }

  function receiveOpponentPick(pick) {
    if (theirPick != null) return;
    theirPick = pick;
    theirCommitAt = clock;
    state.opponent = 'locked';
    maybeResolve();
    emit();
  }

  function maybeResolve() {
    const iAmReady = state.myPick != null;
    const theyAreReady = theirPick != null;
    if (iAmReady && theyAreReady) resolve('both');
  }

  function scoreFor(side, pick, commitAt) {
    const q = state.question;
    const correct = pick != null && pick === q.correctIndex;
    const timeLeftMs = commitAt == null ? 0 : Math.max(0, state.deadline - commitAt);
    const streak = nextStreak(state.streak[side], correct);
    state.streak[side] = streak;
    const delta = questionScore({ basePoints, timeLeftMs, timeLimitMs: limit, streak, correct });

    state.raw[side] += delta;
    state.display[side] = Math.max(0, state.raw[side]);
    state.stats[side].attempts += 1;
    if (correct) {
      state.stats[side].correct += 1;
      state.stats[side].timeMs += state.deadline - timeLeftMs - state.startedAt;
    }
    return { correct, delta, timeLeftMs };
  }

  function resolve(reason) {
    if (state.phase === 'resolved' || state.phase === 'ended') return;
    const q = state.question;

    if (theirPick == null && state.opponent === 'working') state.opponent = 'out_of_time';

    const mine = scoreFor('me', state.myPick, myCommitAt);
    const theirs = scoreFor('them', theirPick, theirCommitAt);

    const prevLead = state.lead;
    const lead = state.raw.me - state.raw.them;
    state.lead = lead;
    state.maxDeficit = Math.max(state.maxDeficit, Math.max(0, -lead));
    state.streakMult = streakMultiplier(state.streak.me);
    const isFinalRound = state.roundIndex >= rounds.length - 1;
    const cleanSoFar = state.stats.me.correct === state.stats.me.attempts;

    state.history.push({
      index: state.roundIndex,
      lead,
      deltaMe: mine.delta,
      deltaThem: theirs.delta,
    });

    const result = {
      type: 'round_result',
      roundIndex: state.roundIndex,
      resolveAt: clock + RESOLVE_BUFFER_MS,
      reason,
      correctIndex: q.correctIndex,
      explanation: q.explanation,
      working: q.working || null,
      distractors: q.distractors || {},
      myVerdict: mine.correct,
      theirVerdict: theirs.correct,
      deltas: { me: mine.delta, them: theirs.delta },
      scores: { me: state.raw.me, them: state.raw.them },
      display: { me: state.display.me, them: state.display.them },
      // Everything the callout picker needs. Computed here so the UI renders no state of its own.
      callout: {
        prevLead,
        lead,
        prevMult: streakMultiplier(state.streak.me === 0 ? 0 : state.streak.me - 1) || 1,
        mult: state.streakMult,
        correct: mine.correct,
        timeLeftMs: mine.timeLeftMs,
        timeLimitMs: limit,
        isFinalRound,
        margin: lead,
        maxDeficit: state.maxDeficit,
        cleanSweep: isFinalRound && cleanSoFar,
      },
    };

    state.reason = reason;
    state.pending = result;
    state.phase = 'locked';

    if (role === 'host') send({ ...result, type: 'round_result' });
    emit();
  }

  function applyPending() {
    if (!state.pending) return;
    const result = state.pending;
    state.pending = null;

    state.lastResult = result;
    state.raw = { ...result.scores };
    state.display = { ...result.display };
    state.phase = 'resolved';
    state.nextRoundAt = result.resolveAt + FLASH_MS;

    if (state.roundIndex >= rounds.length - 1) state.nextRoundAt = Math.max(state.nextRoundAt, clock);
    emit();
  }

  function endMatch() {
    const pack = (side, raw) => ({
      score: raw,
      accuracy: accuracy(state.stats[side].correct, state.stats[side].attempts),
      time: state.stats[side].timeMs,
      correct: state.stats[side].correct,
      attempts: state.stats[side].attempts,
    });
    const me = pack('me', state.raw.me);
    const them = pack('them', state.raw.them);
    const outcome = resolveWinner(me, them);

    state.phase = 'ended';
    state.winner = outcome.winner;
    state.tieBreak = outcome.tieBreak;
    state.finalStats = { me, them };

    if (role === 'host') {
      send({
        type: 'match_end',
        winner: outcome.winner,
        tieBreak: outcome.tieBreak,
        scores: { me: state.raw.me, them: state.raw.them },
        accuracy: { me: me.accuracy, them: them.accuracy },
      });
    }
    emit();
  }

  /* ---------- public API ---------- */

  function select(optionIndex) {
    if (state.phase !== 'open' || state.myPick != null) return false;
    if (!(optionIndex >= 0 && optionIndex < (state.question?.options.length || 4))) return false;
    state.selected = optionIndex;
    emit();
    return true;
  }

  function start() {
    if (state.phase !== 'idle') return;
    if (!rounds.length) {
      state.phase = 'ended';
      emit();
      return;
    }
    state.phase = 'countdown';
    emit();
    beginRound();
  }

  function commit(optionIndex) {
    if (state.phase !== 'open') return false;
    if (state.myPick != null) return false;
    if (clock - state.startedAt < 300) return false; // sub-300ms commits are input noise
    if (!(optionIndex >= 0 && optionIndex < (state.question?.options.length || 4))) return false;

    state.selected = optionIndex;
    state.myPick = optionIndex;
    myCommitAt = clock;
    state.phase = 'locked';

    // The referee must receive the option in order to score it. It goes straight into
    // the private slot and never enters the public state until the round resolves.
    if (role === 'guest') {
      send({ type: 'round_locked', roundIndex: state.roundIndex, playerId: 'me', optionIndex });
    }
    maybeResolve();
    emit();
    return true;
  }

  function handleMessage(msg) {
    if (!msg || typeof msg.type !== 'string') return;

    if (msg.type === 'round_start' && role === 'guest') {
      state.roundIndex = msg.roundIndex;
      state.question = {
        prompt: msg.prompt,
        options: msg.options,
        correctIndex: null, // never known to the guest before resolution
      };
      state.myPick = null;
      state.opponent = 'working';
      state.phase = 'open';
      state.startedAt = clock;
      state.deadline = clock + msg.timeLimitMs;
      myCommitAt = null;
      theirPick = null;
      theirCommitAt = null;
      emit();
      return;
    }

    if (msg.type === 'round_locked') {
      if (role === 'host') receiveOpponentPick(msg.optionIndex ?? -1);
      return;
    }

    if (msg.type === 'round_result' && role === 'guest') {
      state.pending = msg;
      state.phase = 'locked';
      emit();
      return;
    }

    if (msg.type === 'match_end' && role === 'guest') {
      state.phase = 'ended';
      state.winner = msg.winner;
      state.tieBreak = msg.tieBreak;
      state.raw = { ...msg.scores };
      state.display = { me: Math.max(0, msg.scores.me), them: Math.max(0, msg.scores.them) };
      emit();
    }
  }

  function tick(nowMs) {
    if (typeof nowMs === 'number' && isFinite(nowMs)) clock = nowMs;
    if (state.phase === 'idle' || state.phase === 'ended') return;

    if (botPlan && !botFired && clock >= botPlan.fireAt && (state.phase === 'open' || state.phase === 'locked')) {
      botFired = true;
      receiveOpponentPick(botPlan.pick);
    }

    if ((state.phase === 'open' || state.phase === 'locked') && state.pending == null) {
      if (clock >= state.deadline) {
        const nobody = state.myPick == null && theirPick == null;
        resolve(nobody ? 'both_timeout' : 'timeout');
      }
    }

    if (state.pending && clock >= state.pending.resolveAt) applyPending();

    if (state.phase === 'resolved' && clock >= state.nextRoundAt) {
      if (state.roundIndex + 1 >= rounds.length) endMatch();
      else beginRound();
    }
  }

  function destroy() {
    unsubscribed = true;
  }

  return { start, select, commit, handleMessage, tick, destroy, getState: () => state };
}

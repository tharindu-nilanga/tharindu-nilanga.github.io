import test from 'node:test';
import assert from 'node:assert/strict';

import { BALANCE, LEVELS } from '../shared/balance.js';
import {
  questionScore, displayScore, speedBonus, streakMultiplier, nextStreak,
  eloDelta, resolveWinner, accuracy, tierFor, levelConfig,
} from '../shared/scoring.js';
import { mulberry32, shuffleSeeded, seedFromCode, codeFromSeed, optionOrder, encodeReplay, decodeReplay } from '../shared/seed.js';
import { autopsyText, ERROR_KINDS } from '../shared/errorKinds.js';

/* ---------- economy ---------- */

test('blind 4-way guessing is negative EV; a real 50/50 is break-even', () => {
  const base = LEVELS[3].basePoints; // 210
  const wrong = questionScore({ basePoints: base, correct: false, streak: 0 });
  const right = questionScore({ basePoints: base, correct: true, streak: 1 });

  const evBlind = 0.25 * right + 0.75 * wrong;
  assert.equal(evBlind, -0.5 * base, `blind EV should be -0.5 x base, got ${evBlind}`);
  assert.ok(evBlind < 0, 'blind EV is negative');

  const evFifty = 0.5 * right + 0.5 * wrong;
  assert.equal(evFifty, 0, `50/50 should be break-even at factor 1.0, got ${evFifty}`);
});

test('a wrong answer is negative and resets the streak', () => {
  const s = questionScore({ basePoints: 210, correct: false, streak: 4 });
  assert.ok(s < 0);
  assert.equal(s, -210);
  assert.equal(nextStreak(7, false), 0);
  assert.equal(nextStreak(7, true), 8);
});

test('streak multiplier caps at the top of the ladder', () => {
  const ladder = BALANCE.streakMultipliers;
  assert.equal(streakMultiplier(1), ladder[0]);
  assert.equal(streakMultiplier(2), ladder[1]);
  assert.equal(streakMultiplier(99), ladder[ladder.length - 1]);
  assert.equal(streakMultiplier(0), ladder[0]);
  assert.equal(streakMultiplier(-3), ladder[0]);
});

test('speed bonus never exceeds 20% of base and is zero when untimed', () => {
  for (const lvl of Object.values(LEVELS)) {
    const max = speedBonus(lvl.basePoints, lvl.timeLimitMs, lvl.timeLimitMs);
    assert.ok(max <= Math.round(lvl.basePoints * 0.20) + 1, 'bonus cap');
    assert.equal(speedBonus(lvl.basePoints, 0, lvl.timeLimitMs), 0);
    assert.equal(speedBonus(lvl.basePoints, 1000, 0), 0);
  }
});

test('raw score can go negative but display score cannot', () => {
  let raw = 0;
  for (let i = 0; i < 3; i++) raw += questionScore({ basePoints: 300, correct: false, streak: 0 });
  assert.equal(raw, -900);
  assert.equal(displayScore(raw), 0);
  assert.equal(displayScore(-1), 0);
  assert.equal(displayScore(42), 42);
});

test('the sample curve from the spec reproduces', () => {
  // 8 rounds at level 3, 60% time left each, one miss on round 5.
  // A miss resets the streak, so round 6 restarts the ladder at 1.0x.
  const base = LEVELS[3].basePoints;
  const limit = LEVELS[3].timeLimitMs;
  let raw = 0;
  let streak = 0;
  const curve = [];
  for (let r = 1; r <= 8; r++) {
    const correct = r !== 5;
    streak = nextStreak(streak, correct);
    raw += questionScore({ basePoints: base, timeLeftMs: limit * 0.6, timeLimitMs: limit, streak, correct });
    curve.push(raw);
  }
  assert.deepEqual(curve, [235, 517, 870, 1340, 1130, 1365, 1647, 2000]);
  assert.equal(curve[4], 1340 - 210, 'the miss costs exactly one hit');
});

/* ---------- rating ---------- */

test('elo is zero-sum and symmetric', () => {
  const d = eloDelta(1200, 1200, 'a');
  assert.equal(d.a, -d.b);
  assert.ok(d.a > 0);
  const up = eloDelta(1000, 1400, 'a');
  assert.ok(up.a > 20, 'upset pays more than an even match');
  const even = eloDelta(1400, 1400, 'a');
  assert.equal(even.a, 12, 'K=24 / 2 for an even match');
});

test('placement K only applies when both are new', () => {
  assert.equal(eloDelta(1000, 1000, 'a', 0, 0).k, 40);
  assert.equal(eloDelta(1000, 1000, 'a', 0, 40).k, 24);
  assert.equal(eloDelta(1000, 1000, 'a', 40, 40).k, 24);
});

test('tiers cover the whole range', () => {
  assert.equal(tierFor(1000), 'Initiate');
  assert.equal(tierFor(1099), 'Initiate');
  assert.equal(tierFor(1100), 'Apprentice');
  assert.equal(tierFor(1800), 'Apex Grandmaster');
});

/* ---------- winner ---------- */

test('tie-breaks go score then accuracy then time then draw', () => {
  assert.equal(resolveWinner({ score: 2, accuracy: 0.1, time: 99 }, { score: 1, accuracy: 1, time: 1 }).tieBreak, 'score');
  assert.equal(resolveWinner({ score: 5, accuracy: 0.8, time: 99 }, { score: 5, accuracy: 0.5, time: 1 }).winner, 'a');
  assert.equal(resolveWinner({ score: 5, accuracy: 0.5, time: 10 }, { score: 5, accuracy: 0.5, time: 20 }).winner, 'a');
  assert.equal(resolveWinner({ score: 5, accuracy: 0.5, time: 10 }, { score: 5, accuracy: 0.5, time: 10 }).winner, 'draw');
});

test('accuracy is safe on zero attempts', () => {
  assert.equal(accuracy(0, 0), 0);
});

/* ---------- seeding ---------- */

test('the same seed always produces the same shuffle', () => {
  const a = shuffleSeeded([1, 2, 3, 4, 5, 6, 7, 8], mulberry32(12345));
  const b = shuffleSeeded([1, 2, 3, 4, 5, 6, 7, 8], mulberry32(12345));
  assert.deepEqual(a, b);
  assert.deepEqual(a.slice().sort((x, y) => x - y), [1, 2, 3, 4, 5, 6, 7, 8]);
  const c = shuffleSeeded([1, 2, 3, 4, 5, 6, 7, 8], mulberry32(999));
  assert.notDeepEqual(a, c);
});

test('option order is a permutation and is stable per seed+index', () => {
  const o = optionOrder(4242, 3);
  assert.deepEqual(o.slice().sort(), [0, 1, 2, 3]);
  assert.deepEqual(optionOrder(4242, 3), o);
  assert.notDeepEqual(optionOrder(4242, 4), o);
});

test('room codes round-trip through seeds', () => {
  const seed = seedFromCode('K7M2Q');
  assert.equal(seed, seedFromCode('k7m2q'));
  assert.equal(codeFromSeed(seed).length, 5);
});

test('replay links round-trip and reject junk', () => {
  const run = { seed: 99, picks: [1, 0, 2], scores: [120, 0, 210] };
  assert.deepEqual(decodeReplay(encodeReplay(run)), run);
  assert.equal(decodeReplay('not-a-real-payload'), null);
});

/* ---------- feedback ---------- */

test('autopsy never renders undefined', () => {
  assert.ok(!autopsyText(undefined).includes('undefined'));
  assert.ok(Object.keys(ERROR_KINDS).length >= 9);
  assert.match(autopsyText('sign-flip', 'cos θ is negative in QII'), /sign.*— cos θ/s);
});

test('level config falls back safely', () => {
  assert.equal(levelConfig(3).basePoints, 210);
  assert.ok(levelConfig(99).basePoints > 0);
});

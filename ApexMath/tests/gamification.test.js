import test from 'node:test';
import assert from 'node:assert/strict';

import { MILESTONES, evaluateMilestones, applyAwards, earnedList } from '../shared/milestones.js';
import { selectCallout, deltaLabel, CALLOUTS, CALLOUT_MS } from '../js/momentum.js';

/* ---------- milestones ---------- */

const baseRun = {
  mode: 'duel',
  level: 3,
  attempts: 8,
  correct: 8,
  streakMax: 8,
  outcome: 'win',
  margin: 400,
  maxDeficit: 0,
  clutchHits: 0,
  fastestSolveMs: 20000,
  timeLimitMs: 150000,
  opponent: 'human',
  dailyStreak: 0,
};

test('every milestone has the fields the UI needs', () => {
  assert.ok(MILESTONES.length >= 10);
  for (const m of MILESTONES) {
    assert.ok(m.id && m.name && m.blurb, `${m.id} is missing copy`);
    assert.equal(typeof m.test, 'function');
  }
  const ids = MILESTONES.map((m) => m.id);
  assert.equal(new Set(ids).size, ids.length, 'ids must be unique');
});

test('clean sweep needs five attempts, not three', () => {
  assert.deepEqual(
    evaluateMilestones({ ...baseRun, attempts: 8, correct: 8 }).includes('clean-sweep'),
    true
  );
  assert.deepEqual(
    evaluateMilestones({ ...baseRun, attempts: 3, correct: 3 }).includes('clean-sweep'),
    false
  );
});

test('comeback requires the deficit, not just the win', () => {
  assert.ok(evaluateMilestones({ ...baseRun, maxDeficit: 300 }).includes('comeback-king'));
  assert.ok(!evaluateMilestones({ ...baseRun, maxDeficit: 299 }).includes('comeback-king'));
  assert.ok(!evaluateMilestones({ ...baseRun, outcome: 'loss', maxDeficit: 500 }).includes('comeback-king'));
});

test('photo finish and clutch have hard edges', () => {
  assert.ok(evaluateMilestones({ ...baseRun, margin: 49 }).includes('photo-finish'));
  assert.ok(!evaluateMilestones({ ...baseRun, margin: 50 }).includes('photo-finish'));
  assert.ok(evaluateMilestones({ ...baseRun, clutchHits: 3 }).includes('clutch-solver'));
  assert.ok(!evaluateMilestones({ ...baseRun, clutchHits: 2 }).includes('clutch-solver'));
});

test('paper finisher measures against the clock, not a raw millisecond count', () => {
  const fast = { ...baseRun, fastestSolveMs: 10000, timeLimitMs: 150000 };
  const slow = { ...baseRun, fastestSolveMs: 20000, timeLimitMs: 150000 };
  assert.ok(evaluateMilestones(fast).includes('paper-finisher'));
  assert.ok(!evaluateMilestones(slow).includes('paper-finisher'));
});

test('an already-earned milestone is not re-awarded', () => {
  const earned = { 'clean-sweep': { count: 1 } };
  const awards = evaluateMilestones(baseRun, earned);
  assert.ok(!awards.includes('clean-sweep'));
  assert.ok(awards.includes('in-flow'));
});

test('awards are idempotent and additive, never destructive', () => {
  const first = applyAwards({}, ['clean-sweep'], '2026-12-01T00:00:00Z');
  const second = applyAwards(first, ['clean-sweep'], '2026-12-08T00:00:00Z');
  assert.equal(second['clean-sweep'].count, 2);
  assert.equal(second['clean-sweep'].firstAt, '2026-12-01T00:00:00Z');
  assert.equal(second['clean-sweep'].lastAt, '2026-12-08T00:00:00Z');
});

test('a milestone that throws cannot break a match', () => {
  const awards = evaluateMilestones(null, {});
  assert.ok(Array.isArray(awards));
});

test('earnedList returns definitions joined with counts', () => {
  const store = applyAwards({}, ['in-flow']);
  const list = earnedList(store);
  assert.equal(list.length, 1);
  assert.equal(list[0].name, 'In Flow');
  assert.equal(list[0].count, 1);
});

/* ---------- momentum ---------- */

test('callout copy is short enough to read in 600ms', () => {
  for (const [id, c] of Object.entries(CALLOUTS)) {
    assert.ok(c.copy.length <= 18, `${id} copy is too long: ${c.copy}`);
    assert.ok(['good', 'bad', 'warn'].includes(c.tone), `${id} needs a tone`);
  }
  assert.equal(CALLOUT_MS, 600);
});

test('comeback outranks everything else in the final round', () => {
  const c = selectCallout({
    prevLead: 200, lead: 400, correct: true, isFinalRound: true,
    margin: 400, maxDeficit: 350, cleanSweep: true, prevMult: 1, mult: 2,
  });
  assert.equal(c.id, 'comeback');
});

test('clean sweep beats clutch on the last round', () => {
  const c = selectCallout({
    prevLead: 300, lead: 400, correct: true, isFinalRound: true,
    margin: 400, maxDeficit: 0, cleanSweep: true, timeLeftMs: 5000, timeLimitMs: 150000,
  });
  assert.equal(c.id, 'clean-sweep');
});

test('clutch fires on a late correct answer', () => {
  assert.equal(selectCallout({ correct: true, timeLeftMs: 14000, timeLimitMs: 150000 }).id, 'clutch');
  assert.equal(selectCallout({ correct: true, timeLeftMs: 16000, timeLimitMs: 150000 }), null);
});

test('lead changes are named, not numbered', () => {
  assert.equal(selectCallout({ prevLead: -100, lead: 60 }).id, 'lead-taken');
  assert.equal(selectCallout({ prevLead: 100, lead: -60 }).id, 'lead-lost');
  assert.equal(selectCallout({ prevLead: -100, lead: -40 }), null);
});

test('streak surge fires on the crossing, not while it holds', () => {
  assert.equal(selectCallout({ correct: true, prevMult: 1.2, mult: 1.5 }).id, 'streak');
  assert.equal(selectCallout({ correct: true, prevMult: 1.5, mult: 1.5 }), null);
  assert.equal(selectCallout({ correct: false, prevMult: 1.5, mult: 1 }).id, 'broken');
});

test('delta label never leaks a bare number', () => {
  assert.match(deltaLabel(0), /tied/);
  assert.equal(deltaLabel(180), '+180 ahead');
  assert.equal(deltaLabel(-95), '-95 behind');
});

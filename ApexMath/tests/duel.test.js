import test from 'node:test';
import assert from 'node:assert/strict';

import { createDuel } from '../js/duel.js';
import { LEVELS } from '../shared/balance.js';

const T0 = 1_700_000_000_000;

function records(n = 5) {
  return Array.from({ length: n }, (_, i) => ({
    id: `trig-l1-${String(i + 1).padStart(4, '0')}`,
    schemaVersion: 1,
    topic: 'trigonometry',
    level: 1,
    subtopic: 'exact-values',
    prompt: `Question ${i + 1}: given $\\sin\\theta = \\frac{3}{5}$, find $\\cos\\theta$.`,
    options: ['\\frac{4}{5}', '-\\frac{4}{5}', '\\frac{3}{5}', '-\\frac{3}{5}'],
    correctIndex: 0,
    answerExpr: '4/5',
    distractors: { 1: { kind: 'sign-flip' }, 2: { kind: 'arithmetic' }, 3: { kind: 'sign-flip' } },
    timeTargetSec: 90,
    explanation: 'Quadrant I, so $\\cos\\theta = 4/5$.',
    sourceRef: 'test',
  }));
}

function makeDuel(overrides = {}) {
  const views = [];
  const duel = createDuel({
    role: 'bot',
    config: { level: 1, count: 5 },
    seed: 1234,
    records: records(5),
    profile: 'brutal',
    onUpdate: (v) => views.push(JSON.parse(JSON.stringify(v))),
    ...overrides,
  });
  return { duel, views };
}

test('a full match runs to completion against the bot', () => {
  const { duel } = makeDuel();
  let now = T0;
  duel.tick(now);
  duel.start();

  for (let i = 0; i < 4000 && duel.getState().phase !== 'ended'; i++) {
    now += 500;
    const st = duel.getState();
    if (st.phase === 'open') duel.commit(st.question.options.length ? 0 : 0);
    duel.tick(now);
  }

  const st = duel.getState();
  assert.equal(st.phase, 'ended');
  assert.ok(['a', 'b', 'draw'].includes(st.winner));
  assert.equal(st.stats.me.attempts, 5);
  assert.equal(st.stats.them.attempts, 5);
});

test('while the opponent is locked the score is frozen and nothing leaks', () => {
  const { duel } = makeDuel();
  let now = T0;
  duel.tick(now);
  duel.start();

  let sawLocked = false;
  for (let i = 0; i < 400; i++) {
    now += 1000;
    duel.tick(now);
    const st = duel.getState();
    if (st.opponent === 'locked' && st.myPick == null) {
      sawLocked = true;
      assert.equal(st.raw.me, 0, 'my score must not move before resolution');
      assert.equal(st.raw.them, 0, 'their score must not move before resolution');
      assert.equal(st.lastResult, null, 'no verdict before resolution');
      assert.equal(st.display.me, 0);
      break;
    }
  }
  assert.ok(sawLocked, 'expected to observe the opponent locked while still working');
});

test('the public state never contains the correct answer before resolution', () => {
  const { views, duel } = makeDuel();
  let now = T0;
  duel.tick(now);
  duel.start();
  now += 2000;
  duel.tick(now);

  const open = views.filter((v) => v.phase === 'open' || v.phase === 'locked');
  assert.ok(open.length > 0);
  for (const v of open) {
    assert.equal(v.question.correctIndex, undefined, 'correctIndex must not be published');
    const json = JSON.stringify(v);
    assert.ok(!json.includes('correctIndex'), 'no correctIndex anywhere in the public view');
  }
});

test('a timeout is recorded as a wrong answer, not a skip', () => {
  const { duel } = makeDuel();
  let now = T0;
  duel.tick(now);
  duel.start();

  now += LEVELS[1].timeLimitMs + 50;
  duel.tick(now);
  now += 500;
  duel.tick(now);

  const st = duel.getState();
  assert.equal(st.phase, 'resolved');
  assert.equal(st.lastResult.reason === 'both_timeout' || st.lastResult.reason === 'timeout', true);
  assert.equal(st.stats.me.attempts, 1);
  assert.ok(st.raw.me < 0, 'the miss costs points');
  assert.equal(st.raw.me, -LEVELS[1].wrongPenalty);
});

test('the public view carries distractor kinds but never the answer', () => {
  const { duel, views } = makeDuel();
  const now = T0 + 2000;
  duel.tick(T0);
  duel.start();
  duel.tick(now);

  const open = views.filter((v) => v.phase === 'open' && v.question);
  assert.ok(open.length > 0);
  const q = open[open.length - 1].question;
  assert.equal(q.distractors['1'].kind, 'sign-flip', 'the autopsy data must survive the trip to the UI');
  assert.equal(q.correctIndex, undefined, 'but the key must not');
});

test('committing twice in one round is refused', () => {
  const { duel } = makeDuel();
  let now = T0;
  duel.tick(now);
  duel.start();
  now += 1000;
  duel.tick(now);

  assert.equal(duel.commit(0), true);
  assert.equal(duel.commit(1), false, 'second commit in the same round must be ignored');
});

test('the 300ms response floor rejects noise without scoring it', () => {
  const { duel } = makeDuel();
  duel.tick(T0);
  duel.start();
  assert.equal(duel.commit(0), false, 'commit before the floor is rejected');
  duel.tick(T0 + 400);
  assert.equal(duel.commit(0), true, 'and accepted after it');
});

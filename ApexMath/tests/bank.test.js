import test from 'node:test';
import assert from 'node:assert/strict';

import { presentQuestion, validateRecord, pickQuestions } from '../js/bank.js';
import { optionOrder } from '../shared/seed.js';

const record = {
  id: 'trig-l3-0018',
  schemaVersion: 1,
  level: 3,
  subtopic: 'double-angle-identities',
  prompt: 'Find $\\sin 2\\theta + \\cos 2\\theta$.',
  options: ['-\\frac{17}{25}', '\\frac{31}{25}', '-\\frac{31}{25}', '\\frac{17}{25}'],
  correctIndex: 0,
  answerExpr: '-17/25',
  distractors: { 1: { kind: 'sign-flip' }, 2: { kind: 'arithmetic' }, 3: { kind: 'quadrant-miss', note: 'cos θ is negative in QII' } },
  explanation: 'In QII, cos θ = -4/5 …',
};

test('shuffling moves the key and the distractor metadata together', () => {
  for (const seed of [1, 42, 777, 9001, 123456]) {
    const shown = presentQuestion(record, seed, 0);
    const order = optionOrder(seed, 0);

    // the correct option still points at the right expression
    assert.equal(shown.options[shown.correctIndex], record.options[record.correctIndex]);

    // every distractor tagged on the original option is now tagged on its new slot
    for (const [origIndex, meta] of Object.entries(record.distractors)) {
      const displayIndex = order.indexOf(Number(origIndex));
      assert.deepEqual(shown.distractors[displayIndex], meta,
        `distractor ${origIndex} should land on display slot ${displayIndex} for seed ${seed}`);
    }

    // and nothing is tagged that wasn't tagged before
    assert.equal(Object.keys(shown.distractors).length, Object.keys(record.distractors).length);
    assert.equal(shown.distractors[shown.correctIndex], undefined);
  }
});

test('the correct answer never carries a distractor note after shuffling', () => {
  for (let seed = 1; seed < 200; seed++) {
    const shown = presentQuestion(record, seed, 3);
    assert.equal(shown.distractors[shown.correctIndex], undefined);
    assert.equal(shown.options[shown.correctIndex], record.options[record.correctIndex]);
  }
});

test('a malformed record is rejected with its id in the message', () => {
  assert.throws(() => validateRecord({ ...record, id: 'bad-one', options: ['a', 'b'] }), /bad-one/);
  assert.throws(() => validateRecord({ ...record, correctIndex: 9 }), /trig-l3-0018/);
  assert.throws(() => validateRecord({ ...record, options: ['x', 'x', 'y', 'z'] }), /trig-l3-0018/);
});

test('picking questions is deterministic and never repeats', () => {
  const bank = Array.from({ length: 12 }, (_, i) => ({ ...record, id: `q${i}` }));
  const a = pickQuestions(bank, { count: 5, seed: 99 }).map((q) => q.id);
  const b = pickQuestions(bank, { count: 5, seed: 99 }).map((q) => q.id);
  assert.deepEqual(a, b);
  assert.equal(new Set(a).size, 5);
  assert.notDeepEqual(pickQuestions(bank, { count: 5, seed: 100 }).map((q) => q.id), a);
});

/** Solo drill flow. No timers by default; scoring uses the same pure functions as duels. */
import { h, clear, optionCard, rich, tex } from './ui.js';
import { renderAutopsy } from './feedback.js';
import { questionScore, nextStreak, displayScore, accuracy, levelConfig } from '../shared/scoring.js';
import { presentQuestion } from './bank.js';
import { recordAnswer } from './storage.js';
import { play, primeAudio } from './audio.js';

export function runDrill({ root, records, level, count, seed, onFinish }) {
  const cfg = levelConfig(level);
  const questions = records.slice(0, count).map((rec, i) => presentQuestion(rec, seed, i));

  let index = 0;
  let pick = null;
  let streak = 0;
  let raw = 0;
  let answered = false;

  const results = [];

  const shell = h('div', { class: 'drill-shell' });
  const head = h('div');
  const body = h('div');
  const foot = h('div');
  shell.append(head, body, foot);
  clear(root).appendChild(shell);

  function current() {
    return questions[index];
  }

  function renderHead() {
    clear(head).appendChild(
      h('div', { class: 'section-head', style: 'margin-top:0' },
        h('h2', {}, `Level ${level} · ${cfg.name}`),
        h('span', { class: 'hint num' }, `${index + 1} / ${questions.length}`)
      )
    );
    head.appendChild(
      h('div', { class: 'match-bar' },
        h('div', { class: 'match-side' },
          h('span', { class: 'match-name' }, 'score'),
          h('span', { class: 'match-score num' }, String(displayScore(raw)))
        ),
        h('div', { class: 'match-round' }, 'drill'),
        h('div', { class: 'match-side right' },
          h('span', { class: 'match-score num' }, String(questions.length - index - (answered ? 0 : 1))),
          h('span', { class: 'match-name' }, 'left')
        )
      )
    );
  }

  function render() {
    const q = current();
    renderHead();
    clear(body);

    const card = h('div', { class: 'q-card' },
      h('div', { class: 'q-meta' },
        h('span', { class: 'chip chip-quiet' }, q.subtopic || 'trigonometry'),
        h('span', { class: 'chip chip-quiet num' }, `${cfg.basePoints} pts`)
      ),
      h('div', { class: 'q-prompt' })
    );
    card.querySelector('.q-prompt').appendChild(h('p', {}, rich(q.prompt)));
    body.appendChild(card);

    const grid = h('div', { class: 'options' });
    q.options.forEach((expr, i) => {
      const btn = optionCard({
        index: i,
        expr,
        disabled: answered,
        state: answered ? (i === q.correctIndex ? 'correct' : i === pick ? 'wrong' : 'dim') : null,
        onPick: choose,
      });
      grid.appendChild(btn);
    });
    body.appendChild(grid);

    if (answered) {
      body.appendChild(renderAutopsy(q, pick));
      clear(foot).appendChild(
        h('div', { class: 'actions' },
          h('button', { class: 'btn-primary', onclick: next },
            index + 1 >= questions.length ? 'See results ▸' : 'Next question ▸')
        )
      );
    } else {
      clear(foot).appendChild(
        h('div', { class: 'actions' }, h('span', { class: 'hint' }, 'Press 1–4 to answer'))
      );
    }
  }

  function choose(i) {
    if (answered) return;
    primeAudio();
    const q = current();
    answered = true;
    pick = i;

    const correct = i === q.correctIndex;
    streak = nextStreak(streak, correct);
    const delta = questionScore({ basePoints: cfg.basePoints, timeLeftMs: 0, timeLimitMs: 0, streak, correct });
    raw += delta;

    recordAnswer(correct, streak);
    results.push({ index, correct, pick: i, delta });
    play(correct ? 'correct' : 'wrong');
    render();
  }

  function next() {
    if (!answered) return;
    index += 1;
    if (index >= questions.length) {
      const correct = results.filter((r) => r.correct).length;
      onFinish({
        questions,
        results,
        raw,
        accuracy: accuracy(correct, questions.length),
        correct,
        total: questions.length,
        level,
      });
      return;
    }
    answered = false;
    pick = null;
    render();
  }

  render();

  return {
    onKey(key) {
      if (answered) {
        if (key === 'Enter' || key === ' ') next();
        return;
      }
      if (['1', '2', '3', '4'].includes(key)) choose(Number(key) - 1);
      else if (['a', 'b', 'c', 'd'].includes(key.toLowerCase())) choose('abcd'.indexOf(key.toLowerCase()));
    },
    destroy() {},
  };
}

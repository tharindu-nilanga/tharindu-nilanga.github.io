/** Solo drill: select → lock in → verdict → next (§7.2). */
import { h, clear, optionCard, tex, rich, steps, chip, eyebrow, fmt } from './ui.js';
import { questionScore, nextStreak, displayScore, accuracy, levelConfig } from '../shared/scoring.js';
import { presentQuestion } from './bank.js';
import { recordAnswer } from './storage.js';
import { play, primeAudio } from './audio.js';
import { autopsyText } from '../shared/errorKinds.js';

export function runDrill({ root, records, level, count, seed, onFinish }) {
  const cfg = levelConfig(level);
  const questions = records.slice(0, count).map((rec, i) => presentQuestion(rec, seed, i));

  let index = 0;
  let selected = null;
  let committed = false;
  let streak = 0;
  let maxStreak = 0;
  let raw = 0;
  let startedAt = Date.now();
  const results = [];

  const shell = h('div', { class: 'stack' });
  const head = h('div');
  const body = h('div');
  const bar = h('div', { class: 'commit-bar' });
  shell.append(head, body, bar);
  clear(root).appendChild(shell);
  root.classList.add('play');

  const current = () => questions[index];

  function renderHead() {
    clear(head);
    head.appendChild(
      h('div', { class: 'round-eyebrow', style: 'margin-top:0' },
        eyebrow(`L${level} · ${cfg.name}`),
        eyebrow(`question ${index + 1} / ${questions.length}`)
      )
    );
  }

  function render() {
    const q = current();
    renderHead();
    clear(body);

    body.appendChild(
      h('div', { class: 'q-card' },
        h('div', { class: 'q-sub' }, eyebrow(String(q.subtopic || 'trigonometry').replace(/-/g, ' '))),
        h('div', { class: 'q-prompt ruled' }, h('p', {}, rich(q.prompt)))
      )
    );

    const grid = h('div', { class: 'options' });
    q.options.forEach((expr, i) => {
      let state = 'idle';
      if (committed) {
        if (i === q.correctIndex) state = 'correct';
        else if (i === selected) state = 'wrong';
        else state = 'dimmed';
      } else if (i === selected) {
        state = 'selected';
      }
      grid.appendChild(optionCard({ index: i, expr, state, disabled: committed, onPick: choose }));
    });
    body.appendChild(grid);

    if (committed) body.appendChild(verdictBlock(q));
    renderBar();
  }

  function verdictBlock(q) {
    const correct = selected === q.correctIndex;
    const wrap = h('div', { class: 'verdict' });

    wrap.appendChild(
      h('div', { class: 'result-row' },
        h('span', { class: 'pick' }, `your pick · ${'ABCD'[selected]}`),
        h('span', { class: 'result-word ' + (correct ? 'hit' : 'miss') }, correct ? 'Hit' : 'Miss')
      )
    );

    if (!correct) {
      const meta = (q.distractors || {})[String(selected)] || {};
      wrap.appendChild(
        h('div', { class: 'why' },
          h('div', { class: 'why-head' }, `why ${'ABCD'[selected]} was wrong`),
          h('div', { class: 'why-body' }, autopsyText(meta.kind || 'unknown', meta.note))
        )
      );
    }

    const lines = q.working && q.working.length ? q.working : (q.explanation ? [q.explanation] : []);
    if (lines.length) {
      wrap.appendChild(h('div', { class: 'working' },
        h('div', { class: 'working-head' }, 'working'),
        steps(lines)
      ));
    }
    return wrap;
  }

  function renderBar() {
    clear(bar);
    if (!committed) {
      bar.append(
        h('button', {
          class: 'btn btn-primary',
          disabled: selected == null,
          onclick: commit,
        }, selected == null ? 'Pick an answer' : 'Lock in'),
        h('p', { class: 'microcopy' }, 'A miss costs a hit. One shot, no changes.')
      );
    } else {
      bar.append(h('button', { class: 'btn btn-primary', onclick: next },
        index + 1 >= questions.length ? 'See results' : 'Next question'));
    }
  }

  function choose(i) {
    if (committed) return;
    primeAudio();
    selected = i;
    play('select');
    render();
  }

  function commit() {
    if (committed || selected == null) return;
    const q = current();
    committed = true;
    play('commit');

    const correct = selected === q.correctIndex;
    streak = nextStreak(streak, correct);
    maxStreak = Math.max(maxStreak, streak);
    const delta = questionScore({ basePoints: cfg.basePoints, timeLeftMs: 0, timeLimitMs: 0, streak, correct });
    raw += delta;
    recordAnswer(correct, streak);

    results.push({
      index, correct, pick: selected, delta,
      ms: Date.now() - startedAt,
      prompt: q.prompt, options: q.options, correctIndex: q.correctIndex,
      working: q.working, explanation: q.explanation,
      distractors: q.distractors, subtopic: q.subtopic,
    });

    setTimeout(() => play(correct ? 'correct' : 'wrong'), 40);
    render();
  }

  function next() {
    if (!committed) return;
    index += 1;
    if (index >= questions.length) {
      const correct = results.filter((r) => r.correct).length;
      const totalMs = results.reduce((s, r) => s + r.ms, 0);
      onFinish({
        questions, results, level, raw, correct,
        total: questions.length,
        accuracy: accuracy(correct, questions.length),
        streak: maxStreak,
        avgMs: totalMs / Math.max(1, questions.length),
      });
      return;
    }
    committed = false;
    selected = null;
    startedAt = Date.now();
    render();
  }

  render();

  return {
    onKey(key) {
      const k = key.toLowerCase();
      if (!committed) {
        if (['1', '2', '3', '4'].includes(k)) choose(Number(k) - 1);
        else if (['a', 'b', 'c', 'd'].includes(k)) choose('abcd'.indexOf(k));
        else if (k === 'enter' || k === ' ') commit();
      } else if (k === 'enter' || k === ' ') {
        next();
      }
    },
    destroy() { root.classList.remove('play'); },
  };
}

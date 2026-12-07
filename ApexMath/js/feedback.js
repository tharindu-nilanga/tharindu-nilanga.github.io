/** Renders the post-answer autopsy: what you picked, what was right, and why yours was wrong. */
import { h, tex, steps } from './ui.js';
import { autopsyText } from '../shared/errorKinds.js';

export function renderAutopsy(question, pickedIndex, opts = {}) {
  const correct = pickedIndex === question.correctIndex;
  const head = h('div', { class: 'autopsy-head' }, correct ? 'Correct' : 'Not quite');

  const body = h('div', { class: 'autopsy-body' });
  if (correct) {
    body.appendChild(h('span', {}, 'You locked '));
    body.appendChild(tex(question.options[question.correctIndex], { display: true }));
  } else if (pickedIndex == null) {
    body.appendChild(h('span', {}, 'Out of time — no answer committed. '));
    body.appendChild(h('span', {}, 'The value was '));
    body.appendChild(tex(question.options[question.correctIndex], { display: true }));
  } else {
    body.appendChild(h('span', {}, 'You locked '));
    body.appendChild(tex(question.options[pickedIndex], { display: true }));
    body.appendChild(h('span', {}, ' — the answer is '));
    body.appendChild(tex(question.options[question.correctIndex], { display: true }));
  }

  const node = h('div', { class: 'autopsy ' + (correct ? 'good' : 'bad') }, head, body);

  if (!correct && pickedIndex != null) {
    const meta = (question.distractors || {})[String(pickedIndex)];
    const kind = meta && meta.kind ? meta.kind : 'unknown';
    const note = meta && meta.note ? meta.note : '';
    const why = autopsyText(kind, note);
    if (why) node.appendChild(h('div', { class: 'autopsy-why' }, why));
  }

  if (opts.showExplanation !== false) {
    const lines = (question.working && question.working.length)
      ? question.working
      : (question.explanation ? [question.explanation] : []);
    if (lines.length) {
      const ex = h('div', { class: 'explain' },
        h('div', { class: 'explain-head' }, 'working'));
      ex.appendChild(steps(lines));
      node.appendChild(ex);
    }
  }

  return node;
}

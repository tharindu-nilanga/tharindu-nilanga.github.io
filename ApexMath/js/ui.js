/** Pure rendering helpers. No business logic, no state. */

export function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'dataset') Object.assign(el.dataset, v);
    else if (k === 'html') el.innerHTML = v;
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k in el && k !== 'list') el[k] = v;
    else el.setAttribute(k, v);
  }
  for (const child of children.flat(Infinity)) {
    if (child == null || child === false) continue;
    el.appendChild(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return el;
}

export function clear(node) {
  while (node.firstChild) node.removeChild(node.firstChild);
  return node;
}

function katexLib() {
  return typeof globalThis !== 'undefined' ? globalThis.katex : null;
}

/**
 * Render one TeX expression.
 * `display: true` forces \displaystyle so fractions are full-size instead of
 * shrinking into the baseline — the difference between "readable maths" and
 * "a caption pretending to be an equation".
 */
export function tex(expr, opts = {}) {
  const span = document.createElement('span');
  if (opts.display) span.className = 'tex-display';
  const lib = katexLib();
  const source = String(expr ?? '');
  if (!lib) {
    span.textContent = source;
    return span;
  }
  const rendered = opts.display ? `\\displaystyle ${source}` : source;
  try {
    lib.render(rendered, span, { throwOnError: false, output: 'html', strict: 'ignore' });
  } catch {
    span.textContent = source;
  }
  return span;
}

/** Render a string containing $...$ math segments. */
export function rich(text, opts = {}) {
  const frag = document.createDocumentFragment();
  const parts = String(text ?? '').split('$');
  parts.forEach((part, i) => {
    if (!part) return;
    frag.appendChild(i % 2 === 1 ? tex(part, opts) : document.createTextNode(part));
  });
  return frag;
}

/** One working step per line. Never let two derivations share a line. */
export function steps(lines) {
  const wrap = document.createElement('div');
  wrap.className = 'steps';
  for (const line of lines) {
    if (!line || !String(line).trim()) continue;
    const row = document.createElement('div');
    row.className = 'step';
    row.appendChild(rich(line, { display: true }));
    wrap.appendChild(row);
  }
  return wrap;
}

export const KEYS = ['1', '2', '3', '4'];
export const LETTERS = ['A', 'B', 'C', 'D'];

export function optionCard({ index, expr, state = null, disabled = false, onPick }) {
  const label = h('span', { class: 'option-key' }, LETTERS[index]);
  const body = h('span', { class: 'option-body' }, tex(expr, { display: true }));
  const btn = h(
    'button',
    {
      class: 'option' + (state ? ' ' + state : ''),
      type: 'button',
      disabled,
      'data-index': index,
      onclick: () => onPick && onPick(index),
    },
    label,
    body
  );
  return btn;
}

export function setOptionState(btn, state) {
  btn.classList.remove('picked', 'correct', 'wrong', 'dim');
  if (state) btn.classList.add(state);
}

export function tugBar({ me = 0, them = 0 }) {
  const a = Math.max(0, me);
  const b = Math.max(0, them);
  const spread = a + b;
  const pct = spread === 0 ? 50 : (a / spread) * 100;
  const left = Math.max(3, Math.min(97, pct));
  const delta = Math.round(me - them);

  const fill = h('div', { class: 'tug-fill', style: `width:${left}%` });
  const marker = h('div', { class: 'tug-marker', style: `left:${left}%` });
  const label = h(
    'div',
    { class: 'tug-delta ' + (delta > 0 ? 'ahead' : delta < 0 ? 'behind' : '') },
    delta === 0 ? 'tied — no lead' : `${delta > 0 ? '+' : ''}${delta} ${delta > 0 ? 'ahead' : 'behind'}`
  );

  return h('div', { class: 'tug-wrap' }, h('div', { class: 'tug' }, fill, marker), label);
}

export function opponentStrip(state) {
  const text =
    state === 'locked' ? 'opponent locked in'
    : state === 'out_of_time' ? 'opponent out of time'
    : 'opponent working';
  return h('div', { class: 'opp-strip' }, h('span', { class: 'opp-dot ' + state }), text);
}

export function timerBlock({ remainingMs, limitMs }) {
  const pct = Math.max(0, Math.min(1, limitMs ? remainingMs / limitMs : 0));
  const cls = pct <= 0.08 ? 'timer crit' : pct <= 0.25 ? 'timer warn' : 'timer';
  const secs = Math.max(0, Math.ceil(remainingMs / 1000));
  const clock = `${String(Math.floor(secs / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}`;
  return h(
    'div',
    { class: cls },
    h('div', { class: 'timer-row' }, h('span', {}, 'time left'), h('span', { class: 'timer-clock num' }, clock)),
    h('div', { class: 'timer-track' }, h('div', { class: 'timer-fill', style: `width:${pct * 100}%` }))
  );
}

let toastTimer = null;
export function toast(message) {
  let node = document.querySelector('.toast');
  if (!node) {
    node = h('div', { class: 'toast' });
    document.body.appendChild(node);
  }
  node.textContent = message;
  node.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => node.classList.remove('show'), 2600);
}

export function fmt(n) {
  return new Intl.NumberFormat().format(n);
}

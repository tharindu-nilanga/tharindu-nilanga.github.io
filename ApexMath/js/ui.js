/** Rendering helpers — design system v2. No business logic, no state. */

export function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'dataset') Object.assign(el.dataset, v);
    else if (k === 'html') el.innerHTML = v;
    else if (k === 'text') el.textContent = v;
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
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

const NS = 'http://www.w3.org/2000/svg';

export function icon(name, cls = 'i') {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', cls);
  svg.setAttribute('aria-hidden', 'true');
  const use = document.createElementNS(NS, 'use');
  use.setAttribute('href', `#${name}`);
  svg.appendChild(use);
  return svg;
}

/* ---------------- maths ---------------- */

export function tex(expr, opts = {}) {
  const span = document.createElement('span');
  const lib = typeof globalThis !== 'undefined' ? globalThis.katex : null;
  const source = String(expr ?? '');
  if (!lib) { span.textContent = source; return span; }
  try {
    lib.render(opts.display ? `\\displaystyle ${source}` : source, span,
      { throwOnError: false, output: 'htmlAndMathml', strict: 'ignore' });
  } catch { span.textContent = source; }
  return span;
}

export function rich(text, opts = {}) {
  const frag = document.createDocumentFragment();
  String(text ?? '').split('$').forEach((part, i) => {
    if (!part) return;
    frag.appendChild(i % 2 === 1 ? tex(part, opts) : document.createTextNode(part));
  });
  return frag;
}

export function steps(lines) {
  const wrap = h('div', { class: 'steps' });
  for (const line of lines || []) {
    if (!line || !String(line).trim()) continue;
    wrap.appendChild(h('div', { class: 'step' }, rich(line, { display: true })));
  }
  return wrap;
}

/* ---------------- numbers & chrome ---------------- */

export function fmt(n) {
  const v = Math.round(Number(n) || 0);
  return new Intl.NumberFormat('en-US').format(v).replace('-', '\u2212');
}

export function chip(label, variant = '') {
  return h('span', { class: 'chip' + (variant ? ' ' + variant : '') }, label);
}

export function eyebrow(text) {
  return h('span', { class: 'eyebrow' }, text);
}

const TIER_ORDER = ['Initiate', 'Apprentice', 'Solver', 'Tactician', 'Master', 'Apex Grandmaster'];
const TIER_COLOR = {
  Initiate: 'var(--rank-initiate)', Apprentice: 'var(--rank-apprentice)', Solver: 'var(--rank-solver)',
  Tactician: 'var(--rank-tactician)', Master: 'var(--rank-master)', 'Apex Grandmaster': 'var(--rank-apex)',
};

export function tierName(rating) {
  if (rating >= 1800) return 'Apex Grandmaster';
  if (rating >= 1600) return 'Master';
  if (rating >= 1400) return 'Tactician';
  if (rating >= 1250) return 'Solver';
  if (rating >= 1100) return 'Apprentice';
  return 'Initiate';
}

/** Rank crest: chevrons in a rounded square — shape + colour, never colour alone (§2.3). */
export function crest(tier, size = 44) {
  const count = Math.max(1, TIER_ORDER.indexOf(tier) + 1);
  const color = TIER_COLOR[tier] || TIER_COLOR.Initiate;

  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('width', Math.round(size * 0.62));
  svg.setAttribute('height', Math.round(size * 0.62));
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');

  const g = document.createElementNS(NS, 'g');
  g.setAttribute('fill', color);
  const chevrons = Math.min(count, 4);
  for (let i = 0; i < chevrons; i++) {
    const y = 20 - i * 3.4;
    const p = document.createElementNS(NS, 'path');
    p.setAttribute('d', `M5 ${y} L12 ${y - 5.4} L19 ${y} L12 ${y - 1.4} Z`);
    p.setAttribute('opacity', i === 0 ? 1 : 0.5);
    g.appendChild(p);
  }
  if (count >= 5) {
    const star = document.createElementNS(NS, 'path');
    star.setAttribute('d', 'M12 2.4l1.6 3.4 3.7.5-2.7 2.6.7 3.7-3.3-1.8-3.3 1.8.7-3.7-2.7-2.6 3.7-.5z');
    g.appendChild(star);
  }
  svg.appendChild(g);

  const box = h('div', { class: 'crest', style: `width:${size}px;height:${size}px`, 'aria-hidden': 'true' });
  box.appendChild(svg);
  return box;
}

/** XP bar inside the current tier band (§6.9). */
export function xpBar(rating) {
  const bands = [0, 1100, 1250, 1400, 1600, 1800, 2400];
  const i = Math.max(0, TIER_ORDER.indexOf(tierName(rating)));
  const from = bands[i];
  const to = bands[i + 1];
  const pct = Math.max(0, Math.min(1, (rating - from) / Math.max(1, to - from)));
  return h('div', { class: 'xp' },
    h('div', { class: 'xp-track' }, h('div', { class: 'xp-fill', style: `width:${pct * 100}%` })),
    h('div', { class: 'xp-label' },
      i >= TIER_ORDER.length - 1 ? 'top tier' : `${fmt(to - rating)} pts to ${TIER_ORDER[i + 1]}`
    )
  );
}

/* ---------------- hand-drawn marks (§4.4) ---------------- */

function strokeSvg(className, passes) {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'mark ' + className);
  svg.setAttribute('viewBox', '0 0 100 100');
  svg.setAttribute('preserveAspectRatio', 'none');
  svg.setAttribute('aria-hidden', 'true');
  passes.forEach(({ d, w, o }) => {
    const path = document.createElementNS(NS, 'path');
    path.setAttribute('d', d);
    path.setAttribute('pathLength', '1');
    path.setAttribute('vector-effect', 'non-scaling-stroke');
    path.setAttribute('stroke-width', String(w));
    if (o !== undefined && o !== 1) path.setAttribute('stroke-opacity', String(o));
    svg.appendChild(path);
  });
  return svg;
}

/**
 * A pen circle: never quite closes, sits a little off-centre, and the pen
 * presses harder on the first pass than the second (§4.4).
 */
export function penCircle() {
  const loop = 'M 7 54 C 5 27, 27 7, 52 6 C 78 5, 96 23, 95 50 ' +
               'C 94 77, 71 94, 47 93 C 23 92, 6 79, 7 55 ' +
               'C 7 50, 9 45, 13 42';
  return strokeSvg('circle', [
    { d: loop, w: 1.7, o: 1 },
    { d: 'M 11 60 C 10 34, 32 14, 55 13 C 79 12, 93 28, 92 52 C 91 77, 70 91, 47 90', w: 0.9, o: 0.33 },
  ]);
}

/**
 * A pencil strike: heaviest where it lands, thinning as it lifts, so the
 * left end reads as pressure and the right as a fade (§4.4).
 */
export function penStrike() {
  return strokeSvg('strike', [
    { d: 'M 2 52 C 26 44, 48 60, 70 50 C 85 43, 93 53, 98 47', w: 1.9, o: 0.92 },
    { d: 'M 2 52 C 18 46, 34 55, 50 52', w: 2.6, o: 0.45 },
  ]);
}

/** The underline under the headline word. */
export function squiggle() {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 200 12');
  svg.setAttribute('preserveAspectRatio', 'none');
  svg.setAttribute('aria-hidden', 'true');
  // two passes, the way a marker goes over a line twice
  const passes = [
    ['M2 8.5 C 34 3, 70 12.5, 108 6.5 C 142 1.5, 172 9, 198 5', '1'],
    ['M5 10 C 40 5, 74 13, 112 8.5 C 148 4, 176 10.5, 196 7.5', '.55'],
  ];
  passes.forEach(([d, opacity]) => {
    const path = document.createElementNS(NS, 'path');
    path.setAttribute('d', d);
    path.setAttribute('pathLength', '1');
    path.setAttribute('vector-effect', 'non-scaling-stroke');
    if (opacity !== '1') path.setAttribute('opacity', opacity);
    svg.appendChild(path);
  });
  return svg;
}

/* ---------------- round components ---------------- */

const LETTERS = ['A', 'B', 'C', 'D'];

export function optionCard({ index, expr, state = 'idle', disabled = false, onPick }) {
  const classes = ['option', state === 'idle' ? '' : state].filter(Boolean);

  const texEl = h('span', { class: 'option-tex' }, tex(expr, { display: true }));
  const body = h('span', { class: 'option-body' }, texEl);


  const card = h('button', {
    class: classes.join(' '),
    type: 'button',
    disabled,
    'data-index': index,
    'aria-pressed': state === 'selected' ? 'true' : 'false',
    onclick: () => onPick && onPick(index),
  },
    h('span', { class: 'option-key' }, LETTERS[index]),
    body
  );

  if (state === 'correct') texEl.appendChild(penCircle());
  if (state === 'wrong') texEl.appendChild(penStrike());
  return card;
}

/**
 * Tug of war (§6.5). Notch = clamp(½ + Δ/(2·3·base), .04, .96); readout and notch both
 * follow the DISPLAYED scores, with the raw truth as a micro-label.
 */
export function tugBar({ me = 0, them = 0, base = 210 }) {
  const shownMe = Math.max(0, me);
  const shownThem = Math.max(0, them);
  const delta = shownMe - shownThem;
  const pos = Math.max(0.04, Math.min(0.96, 0.5 + delta / (2 * 3 * base)));

  const rawNote = (raw) => (raw < 0
    ? h('div', { class: 'hint', style: 'font-family:var(--font-num);font-size:11px' }, `raw ${fmt(raw)}`)
    : null);

  return h('div', { class: 'hud' },
    h('div', { class: 'score-row' },
      h('div', { class: 'score-side' },
        h('span', { class: 'score-who' }, 'you'),
        h('span', { class: 'score-mine' + (me < 0 ? ' neg' : '') }, fmt(shownMe)),
        rawNote(me)),
      h('div', { class: 'score-side right' },
        h('span', { class: 'score-who' }, 'opponent'),
        h('span', { class: 'score-theirs' + (them < 0 ? ' neg' : '') }, fmt(shownThem)),
        rawNote(them))
    ),
    h('div', { class: 'tug' },
      h('div', { class: 'tug-mine', style: `width:${pos * 100}%` }),
      h('div', { class: 'tug-notch', style: `left:${pos * 100}%` })
    ),
    h('div', { class: 'tug-delta' + (delta > 0 ? ' ahead' : delta < 0 ? ' behind' : '') },
      delta === 0 ? 'TIED' : `${delta > 0 ? '+' : '\u2212'}${fmt(Math.abs(delta))} ${delta > 0 ? 'ahead' : 'behind'}`
    )
  );
}

/** The pencil timer (§6.4) — the body shortens, the tip rides its right edge. */
export function pencilTimer({ remainingMs, limitMs }) {
  const pct = Math.max(0, Math.min(1, limitMs ? remainingMs / limitMs : 0));
  const secs = Math.max(0, Math.ceil(remainingMs / 1000));
  const clock = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
  const cls = ['timer'];
  if (pct <= 0.1) cls.push('crit', 'pulse');
  else if (pct <= 0.25) cls.push('warn');

  return h('div', { class: cls.join(' ') },
    h('div', { class: 'timer-track' },
      h('div', { class: 'timer-body', style: `width:calc(${pct * 100}% - 2px)` })
    ),
    h('span', { class: 'timer-clock' }, clock)
  );
}

export function presence(state, who = 'opponent') {
  const copy = state === 'locked' ? `${who} locked in`
    : state === 'out_of_time' ? `${who} out of time`
    : `${who} working`;
  return h('div', { class: 'presence ' + state, role: 'status' },
    h('span', { class: 'dot' }), h('span', {}, copy));
}

let calloutTimer = null;
export function showCallout(text, tone = 'pencil') {
  const layer = document.getElementById('callout-layer');
  if (!layer) return;
  clear(layer);
  layer.appendChild(h('div', { class: 'callout ' + tone }, text));
  clearTimeout(calloutTimer);
  calloutTimer = setTimeout(() => clear(layer), 700);
}

export function accuracyRing(pct, size = 64) {
  const r = (size - 12) / 2;
  const c = 2 * Math.PI * r;
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'accuracy-ring');
  svg.setAttribute('width', size);
  svg.setAttribute('height', size);
  svg.setAttribute('viewBox', `0 0 ${size} ${size}`);
  svg.setAttribute('aria-label', `${Math.round(pct * 100)}% accuracy`);

  const track = document.createElementNS(NS, 'circle');
  track.setAttribute('class', 'track');
  track.setAttribute('cx', size / 2); track.setAttribute('cy', size / 2); track.setAttribute('r', r);

  const value = document.createElementNS(NS, 'circle');
  value.setAttribute('class', 'value');
  value.setAttribute('cx', size / 2); value.setAttribute('cy', size / 2); value.setAttribute('r', r);
  value.setAttribute('stroke-dasharray', `${Math.max(0, Math.min(1, pct)) * c} ${c}`);

  const label = document.createElementNS(NS, 'text');
  label.setAttribute('x', size / 2); label.setAttribute('y', size / 2 + 5);
  label.setAttribute('text-anchor', 'middle');
  label.setAttribute('fill', 'currentColor');
  label.setAttribute('font-size', '15');
  label.setAttribute('font-family', 'JetBrains Mono, monospace');
  label.textContent = `${Math.round(pct * 100)}%`;

  svg.append(track, value, label);
  return svg;
}

export function toast(message) {
  let node = document.querySelector('.toast');
  if (!node) {
    node = h('div', { class: 'toast', role: 'status' });
    document.body.appendChild(node);
  }
  node.textContent = message;
  node.classList.add('show');
  clearTimeout(node._t);
  node._t = setTimeout(() => node.classList.remove('show'), 2600);
}

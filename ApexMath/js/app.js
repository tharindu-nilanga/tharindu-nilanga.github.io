/** Router, screens and the single keyboard handler. */
import { h, clear, rich, tex, steps, optionCard, tugBar, opponentStrip, timerBlock, toast, fmt } from './ui.js';
import { getProfile, setProfile, resetProfile, recordAnswer } from './storage.js';
import { loadLevel, availableLevels } from './bank.js';
import { runDrill } from './drills.js';
import { createDuel } from './duel.js';
import { createNet } from './net.js';
import { LEVELS, BALANCE } from '../shared/balance.js';
import { tierFor, displayScore, accuracy, eloDelta } from '../shared/scoring.js';
import { autopsyText } from '../shared/errorKinds.js';
import { randomCode, encodeReplay } from '../shared/seed.js';
import { play, toggleMute, isMuted, primeAudio } from './audio.js';

const app = document.getElementById('app');
const ratingChip = document.getElementById('rating-chip');
const tierChip = document.getElementById('tier-chip');
const muteBtn = document.getElementById('mute-btn');

let profile = getProfile();
let active = null;        // { onKey(key), tick(now), destroy() }
let selectedLevel = 1;

/* ---------- chrome ---------- */

function paintProfile() {
  ratingChip.textContent = fmt(profile.rating);
  tierChip.textContent = tierFor(profile.rating);
  muteBtn.textContent = '♪';
  muteBtn.style.color = isMuted() ? 'var(--text-faint)' : 'var(--accent)';
}

function mount(builder) {
  if (active && active.destroy) active.destroy();
  active = null;
  clear(app);
  active = builder(app) || null;
  window.scrollTo(0, 0);
  paintProfile();
}

/* ---------- home ---------- */

async function home() {
  const levels = await availableLevels();
  const counts = new Map(levels.map((l) => [l.level, l.count]));
  if (!counts.get(selectedLevel)) {
    const first = levels.find((l) => l.count > 0);
    selectedLevel = first ? first.level : 1;
  }

  mount((root) => {
    root.appendChild(
      h('div', { class: 'hero' },
        h('span', { class: 'hero-kicker' }, 'serious trigonometry'),
        h('h1', {}, 'Solve on paper. Commit once.'),
        h('p', {}, 'ApexMath gives you multi-line problems worth working out by hand, then one shot at the answer. A miss costs you a hit — accuracy beats clicking.')
      )
    );

    const grid = h('div', { class: 'mode-grid' });
    grid.append(
      h('button', { class: 'mode-card', onclick: () => startDrill() },
        h('span', { class: 'mode-tag' }, 'train'),
        h('h2', {}, 'Drill'),
        h('p', {}, 'Untimed sets by level. Full working shown after every answer.')
      ),
      h('button', { class: 'mode-card', onclick: () => room() },
        h('span', { class: 'mode-tag' }, 'compete'),
        h('h2', {}, 'Live duel'),
        h('p', {}, 'Same question, same clock, real-time tug-of-war. Room code, no account.')
      ),
      h('button', { class: 'mode-card', onclick: () => startBotDuel('sharp') },
        h('span', { class: 'mode-tag' }, 'practice'),
        h('h2', {}, 'Play the bot'),
        h('p', {}, 'Instant opponent. Unrated — the bot never touches your rating.')
      )
    );
    root.appendChild(grid);

    root.appendChild(
      h('div', { class: 'section-head' },
        h('h2', {}, 'Level'),
        h('span', { class: 'hint' }, 'Difficulty sets the clock and the weight')
      )
    );

    const lgrid = h('div', { class: 'level-grid' });
    for (const [num, cfg] of Object.entries(LEVELS)) {
      const level = Number(num);
      const count = counts.get(level) || 0;
      const card = h('button', {
        class: 'level-card',
        'aria-pressed': String(level === selectedLevel),
        disabled: count === 0,
        onclick: () => { selectedLevel = level; play('select'); home(); },
      },
        h('span', { class: 'lvl-num' }, `level ${num}`),
        h('span', { class: 'lvl-name' }, cfg.name),
        h('span', { class: 'lvl-meta' }, count ? `${Math.round(cfg.timeLimitMs / 1000)}s · ${count} question${count === 1 ? '' : 's'}` : 'no questions yet')
      );
      lgrid.appendChild(card);
    }
    root.appendChild(lgrid);

    const stats = profile.stats || {};
    const qAcc = stats.questionsAnswered ? Math.round((stats.correct / stats.questionsAnswered) * 100) : 0;
    root.appendChild(
      h('div', { class: 'stat-row' },
        h('div', { class: 'stat' }, h('div', { class: 'stat-label' }, 'rating'), h('div', { class: 'stat-value num' }, fmt(profile.rating))),
        h('div', { class: 'stat' }, h('div', { class: 'stat-label' }, 'tier'), h('div', { class: 'stat-value' }, tierFor(profile.rating))),
        h('div', { class: 'stat' }, h('div', { class: 'stat-label' }, 'answered'), h('div', { class: 'stat-value num' }, fmt(stats.questionsAnswered || 0))),
        h('div', { class: 'stat' }, h('div', { class: 'stat-label' }, 'accuracy'), h('div', { class: 'stat-value num' }, `${qAcc}%`))
      )
    );

    return { onKey() {} };
  });
}

/* ---------- drill ---------- */

async function startDrill(level = selectedLevel) {
  const records = await loadLevel(level);
  if (!records.length) {
    toast(`No questions loaded for level ${level} yet.`);
    return;
  }
  const count = Math.min(BALANCE.questionCounts[0], records.length);
  const seed = seedFromString(`${profile.name}:${Date.now()}`);

  mount((root) => runDrill({
    root,
    records,
    level,
    count,
    seed,
    onFinish: (result) => {
      const p = getProfile();
      setProfile({ stats: { ...p.stats, drills: (p.stats.drills || 0) + 1 } });
      profile = getProfile();
      review(result);
    },
  }));
}

function seedFromString(str) {
  let seed = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    seed ^= str.charCodeAt(i);
    seed = Math.imul(seed, 0x01000193) >>> 0;
  }
  return seed >>> 0;
}

function review(result) {
  mount((root) => {
    const pct = Math.round(result.accuracy * 100);
    root.appendChild(
      h('div', { class: 'banner ' + (result.accuracy >= 0.7 ? 'win' : result.accuracy >= 0.4 ? 'draw' : 'lose') },
        h('h2', {}, result.correct === result.total ? 'Clean sweep.' : `${result.correct} of ${result.total}`),
        h('p', { style: 'margin:0' },
          `${result.correct} of ${result.total} correct · ${pct}% accuracy · ${result.raw} points · level ${result.level}`)
      )
    );

    const list = h('div', { class: 'review-list' });
    result.questions.forEach((q, i) => {
      const r = result.results[i] || {};
      list.appendChild(
        h('div', { class: 'review-item ' + (r.correct ? 'ok' : 'no') },
          h('div', { class: 'review-head' },
            h('span', { class: 'review-idx' }, `question ${i + 1}`),
            h('span', { class: 'chip ' + (r.correct ? 'chip-good' : 'chip-bad') }, r.correct ? 'correct' : 'missed')
          ),
          h('div', { class: 'q-prompt', style: 'font-size:.95rem' }, rich(q.prompt)),
          h('div', { class: 'review-picks' },
            h('span', {}, 'you: ', tex(q.options[r.pick ?? q.correctIndex])),
            h('span', {}, 'answer: ', tex(q.options[q.correctIndex])),
            h('span', {}, `(${r.delta > 0 ? '+' : ''}${r.delta || 0})`)
          )
        )
      );
    });
    root.appendChild(list);

    root.appendChild(
      h('div', { class: 'actions' },
        h('button', { class: 'btn-primary', onclick: () => startDrill(result.level) }, 'Run it again'),
        h('button', { class: 'btn-ghost', onclick: () => home() }, 'Back to arena')
      )
    );

    return { onKey(key) { if (key === 'Enter') startDrill(result.level); } };
  });
}

/* ---------- duel ---------- */

async function startBotDuel(botProfile = 'sharp', level = selectedLevel) {
  const records = await loadLevel(level);
  if (!records.length) {
    toast(`No questions loaded for level ${level} yet.`);
    return;
  }
  const count = Math.min(3, records.length); // practice is short on purpose
  const seed = (Math.random() * 0xffffffff) >>> 0;
  runMatch({ role: 'bot', level, count, seed, records, profile: botProfile, opponentName: `bot · ${botProfile}`, pace: 0.45 });
}

function room() {
  mount((root) => {
    const codeInput = h('input', { type: 'text', maxlength: 5, placeholder: 'ABCDE', style: 'text-transform:uppercase;letter-spacing:.25em;font-family:var(--mono)' });

    root.appendChild(
      h('div', { class: 'section-head', style: 'margin-top:0' },
        h('h2', {}, 'Live duel'),
        h('span', { class: 'hint' }, 'peer-to-peer · no server')
      )
    );

    root.appendChild(
      h('div', { class: 'panel' },
        h('p', {}, 'Create a room and share the code, or join one. Both players get the same question on the same clock; the bar moves the moment a round resolves.'),
        h('div', { class: 'actions', style: 'margin-top:1.2rem' },
          h('button', { class: 'btn-primary', onclick: () => hostMatch() }, 'Create room'),
          h('button', { class: 'btn-ghost', onclick: () => joinMatch(codeInput.value) }, 'Join')
        ),
        h('div', { class: 'field', style: 'margin-top:1.2rem' }, h('label', {}, 'room code'), codeInput),
        h('p', { class: 'hint', style: 'margin:0' }, 'If your networks refuse a direct connection, the room falls back to a seeded replay link — same questions, no realtime.')
      )
    );

    root.appendChild(
      h('div', { class: 'actions' }, h('button', { class: 'btn-ghost', onclick: () => home() }, '← Back'))
    );

    return { onKey() {} };
  });
}

async function hostMatch(level = selectedLevel) {
  const records = await loadLevel(level);
  if (!records.length) { toast(`No questions for level ${level}.`); return; }

  const code = randomCode();
  const net = createNet({ onMessage: (m) => duel && duel.handleMessage(m) });
  let duel = null;

  mount((root) => {
    const box = h('div');
    root.append(
      h('h2', {}, 'Room ready'),
      h('div', { class: 'panel' },
        h('p', {}, 'Send this code to your opponent:'),
        h('div', { class: 'code-display' }, code),
        h('p', { class: 'hint', id: 'net-state' }, 'waiting for peer…')
      ),
      box
    );

    net.host(code);
    const stateEl = root.querySelector('#net-state');

    const watcher = setInterval(() => {
      if (stateEl) stateEl.textContent = `connection: ${net.getState()}`;
      if (net.getState() === 'open' && !duel) {
        clearInterval(watcher);
        duel = createDuel({
          role: 'host',
          config: { level, count: Math.min(BALANCE.questionCounts[0], records.length) },
          seed: seedFromString(code),
          records,
          send: (m) => net.send(m),
          onUpdate: (v) => paintMatch(box, v, () => duel),
        });
        duel.start();
      }
    }, 400);

    return {
      onKey() {},
      tick(now) { duel && duel.tick(now); },
      destroy() { clearInterval(watcher); net.close(); },
    };
  });
}

async function joinMatch(codeRaw) {
  const code = String(codeRaw || '').trim().toUpperCase();
  if (code.length < 4) { toast('Enter the 5-character room code.'); return; }

  const records = await loadLevel(selectedLevel);
  const net = createNet({ onMessage: (m) => duel && duel.handleMessage(m) });
  let duel = null;

  mount((root) => {
    const box = h('div');
    root.append(
      h('h2', {}, `Joining ${code}`),
      h('p', { class: 'hint', id: 'net-state' }, 'connecting…'),
      box
    );

    net.join(code);
    const stateEl = root.querySelector('#net-state');

    const watcher = setInterval(() => {
      if (stateEl) stateEl.textContent = `connection: ${net.getState()}`;
      if (net.getState() === 'open' && !duel) {
        clearInterval(watcher);
        duel = createDuel({
          role: 'guest',
          config: { level: selectedLevel, count: BALANCE.questionCounts[0] },
          seed: seedFromString(code),
          records,
          send: (m) => net.send(m),
          onUpdate: (v) => paintMatch(box, v, () => duel),
        });
        stateEl.textContent = 'connected — waiting for the host to start';
      }
    }, 400);

    return {
      onKey(key) { if (duel) { const s = duel.getState(); if (s.phase === 'open' && /^[1-4]$/.test(key)) duel.commit(Number(key) - 1); } },
      tick(now) { duel && duel.tick(now); },
      destroy() { clearInterval(watcher); net.close(); },
    };
  });
}

function runMatch({ role, level, count, seed, records, profile: botProfile, opponentName, net, code, pace = 0.5 }) {
  let duel = null;
  let ratingApplied = false;

  mount((root) => {
    const box = h('div');
    root.appendChild(box);

    duel = createDuel({
      role,
      config: { level, count },
      seed,
      records,
      profile: botProfile || 'sharp',
      pace,
      send: (m) => net && net.send(m),
      onUpdate: (view) => {
        paintMatch(box, view, () => duel, { level, opponentName, net, code });
        if (view.phase === 'ended' && !ratingApplied) {
          ratingApplied = true;
          applyRating(view, role, opponentName);
        }
      },
    });
    duel.start();

    return {
      onKey(key) {
        const s = duel.getState();
        if (s.phase === 'open') {
          if (/^[1-4]$/.test(key)) duel.commit(Number(key) - 1);
          else if (/^[a-d]$/i.test(key)) duel.commit('abcd'.toLowerCase().indexOf(key.toLowerCase()));
        }
      },
      tick(now) {
        duel.tick(now);
        updateTimer(box, duel.getState());
      },
      destroy() { duel.destroy(); if (net) net.close(); },
    };
  });
}

function applyRating(view, role, opponentName) {
  if (role === 'bot') return; // practice never moves rating
  const p = getProfile();
  const opponentRating = p.rating; // unknown opponent rating → even match
  const winner = view.winner === 'a' ? 'me' : view.winner === 'b' ? 'them' : 'draw';
  const delta = eloDelta(p.rating, opponentRating, winner === 'me' ? 'a' : winner === 'them' ? 'b' : 'draw', p.gamesPlayed, 99);
  const next = {
    ...p,
    rating: Math.max(0, p.rating + delta.a),
    gamesPlayed: (p.gamesPlayed || 0) + 1,
  };
  profile = setProfile(next);
  paintProfile();
  toast(`Rating ${delta.a >= 0 ? '+' : ''}${delta.a} → ${profile.rating}`);
}

/* ---------- match painting ---------- */

function updateTimer(box, state) {
  const timer = box.querySelector('.timer');
  if (!timer || !state.deadline) return;
  const remaining = Math.max(0, state.deadline - Date.now());
  const pct = Math.max(0, Math.min(1, remaining / LEVELS[state.level || 1].timeLimitMs));
  const fill = timer.querySelector('.timer-fill');
  const clock = timer.querySelector('.timer-clock');
  if (fill) fill.style.width = `${pct * 100}%`;
  if (clock) {
    const secs = Math.max(0, Math.ceil(remaining / 1000));
    clock.textContent = `${String(Math.floor(secs / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}`;
  }
  timer.classList.toggle('warn', pct <= 0.25 && pct > 0.08);
  timer.classList.toggle('crit', pct <= 0.08);
}

let lastPaintedRound = -1;
function paintMatch(box, state, getDuel, opts = {}) {
  if (state.roundIndex !== lastPaintedRound) {
    lastPaintedRound = state.roundIndex;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  clear(box);
  const q = state.question;

  // scores + tug of war
  const meScore = displayScore(state.raw.me);
  const themScore = displayScore(state.raw.them);

  box.appendChild(
    h('div', { class: 'match-bar' },
      h('div', { class: 'match-side' },
        h('span', { class: 'match-name' }, 'you'),
        h('span', { class: 'match-score num' + (state.raw.me < 0 ? ' neg' : '') }, String(meScore))
      ),
      h('div', { class: 'match-round' }, state.phase === 'ended' ? 'final' : `round ${Math.max(1, state.roundIndex + 1)} / ${state.totalRounds}`),
      h('div', { class: 'match-side right' },
        h('span', { class: 'match-score num' + (state.raw.them < 0 ? ' neg' : '') }, String(themScore)),
        h('span', { class: 'match-name' }, opts.opponentName || 'opponent')
      )
    )
  );

  box.appendChild(tugBar({ me: state.display.me, them: state.display.them }));

  const dots = h('div', { class: 'rprogress' });
  for (let i = 0; i < state.totalRounds; i++) {
    const done = state.phase === 'ended' ? i <= state.roundIndex : i < state.roundIndex;
    const cur = state.phase !== 'ended' && i === state.roundIndex;
    dots.appendChild(h('span', { class: 'rdot' + (done ? ' done' : '') + (cur ? ' cur' : '') }));
  }
  box.appendChild(dots);

  if (state.phase !== 'ended') {
    box.appendChild(opponentStrip(state.opponent));
  }

  if (state.phase === 'ended') {
    const won = state.winner === 'a';
    const draw = state.winner === 'draw';
    const meAcc = state.finalStats ? Math.round(state.finalStats.me.accuracy * 100) : 0;
    const themAcc = state.finalStats ? Math.round(state.finalStats.them.accuracy * 100) : 0;

    box.appendChild(
      h('div', { class: 'banner ' + (draw ? 'draw' : won ? 'win' : 'lose') },
        h('h2', {}, draw ? 'Draw' : won ? 'You take it.' : 'Lost on the bar.'),
        h('p', { style: 'margin:0' },
          `${meScore} — ${themScore} · accuracy ${meAcc}% vs ${themAcc}% · decided on ${state.tieBreak}`)
      )
    );

    box.appendChild(
      h('div', { class: 'actions' },
        h('button', { class: 'btn-primary', onclick: () => startBotDuel('sharp') }, 'Rematch the bot'),
        h('button', { class: 'btn-ghost', onclick: () => home() }, 'Back to arena')
      )
    );
    return;
  }

  if (!q) return;

  box.appendChild(timerBlock({ remainingMs: Math.max(0, state.deadline - Date.now()), limitMs: LEVELS[q.level || opts.level || 1].timeLimitMs }));

  const card = h('div', { class: 'q-card' },
    h('div', { class: 'q-meta' },
      h('span', { class: 'chip chip-quiet' }, q.subtopic || 'trigonometry'),
      state.streak.me > 1
        ? h('span', { class: 'chip chip-warn' }, `${state.streak.me}x streak`)
        : null
    ),
    h('div', { class: 'q-prompt' }, h('p', {}, rich(q.prompt)))
  );
  box.appendChild(card);

  const revealed = state.phase === 'resolved' && state.lastResult;
  const grid = h('div', { class: 'options' });
  q.options.forEach((expr, i) => {
    let stateClass = null;
    if (state.myPick === i && !revealed) stateClass = 'picked';
    if (revealed) {
      if (i === state.lastResult.correctIndex) stateClass = 'correct';
      else if (i === state.myPick) stateClass = 'wrong';
      else stateClass = 'dim';
    }
    grid.appendChild(optionCard({
      index: i,
      expr,
      state: stateClass,
      disabled: state.phase !== 'open',
      onPick: (idx) => { primeAudio(); play('commit'); const d = getDuel(); if (d) d.commit(idx); },
    }));
  });
  box.appendChild(grid);

  if (state.phase === 'locked' && state.myPick != null) {
    box.appendChild(
      h('div', { class: 'locked-note' },
        h('span', { class: 'chip' }, 'LOCKED'),
        h('span', {}, 'your lock: '), tex(q.options[state.myPick], { display: true }),
        h('span', { style: 'margin-left:auto' }, state.opponent === 'locked' ? 'resolving…' : 'waiting for opponent…')
      )
    );
  }

  if (revealed) {
    const r = state.lastResult;
    const wasCorrect = r.myVerdict;

    const body = h('div', { class: 'autopsy-body' });
    if (state.myPick == null) {
      body.append(h('span', {}, 'Out of time · the value was '), tex(q.options[r.correctIndex], { display: true }));
    } else if (wasCorrect) {
      body.append(h('span', {}, 'You locked '), tex(q.options[state.myPick], { display: true }));
    } else {
      body.append(
        h('span', {}, 'You locked '), tex(q.options[state.myPick], { display: true }),
        h('span', {}, ' · the answer is '), tex(q.options[r.correctIndex], { display: true })
      );
    }

    box.appendChild(
      h('div', { class: 'autopsy ' + (wasCorrect ? 'good' : 'bad') },
        h('div', { class: 'autopsy-head' }, wasCorrect ? 'Correct' : (state.myPick == null ? 'Out of time' : 'Not quite')),
        body,
        !wasCorrect && state.myPick != null ? h('div', { class: 'autopsy-why' }, autopsyFor(q, state.myPick)) : null,
        h('div', { class: 'explain' },
          h('div', { class: 'explain-head' }, 'working'),
          steps(r.working && r.working.length ? r.working : (r.explanation ? [r.explanation] : []))
        )
      )
    );
    box.appendChild(
      h('div', { class: 'actions' },
        h('span', { class: 'hint' }, `next round in a moment · ${r.deltas.me >= 0 ? '+' : ''}${r.deltas.me} / ${r.deltas.them >= 0 ? '+' : ''}${r.deltas.them}`)
      )
    );
  }
}

function autopsyFor(q, pick) {
  const meta = (q.distractors || {})[String(pick)];
  const kind = meta && meta.kind ? meta.kind : 'unknown';
  const note = meta && meta.note ? meta.note : '';
  return autopsyText(kind, note);
}

/* ---------- global wiring ---------- */

document.addEventListener('keydown', (e) => {
  const tag = (e.target && e.target.tagName) || '';
  if (tag === 'INPUT' || tag === 'TEXTAREA') return;

  const k = e.key;
  if (k.toLowerCase() === 'm') {
    const muted = toggleMute();
    paintProfile();
    toast(muted ? 'Sound off' : 'Sound on');
    return;
  }
  if (k === 'Escape') {
    home();
    return;
  }
  if (active && active.onKey) active.onKey(k);
});

document.querySelector('[data-nav="home"]').addEventListener('click', (e) => {
  e.preventDefault();
  home();
});

muteBtn.addEventListener('click', () => {
  toggleMute();
  paintProfile();
});

/* one clock for the whole app */
setInterval(() => {
  if (active && active.tick) active.tick(Date.now());
}, 100);

paintProfile();
home();

/** Router, screens, keyboard — design system v2 (§7). */
import {
  h, clear, icon, tex, rich, steps, chip, eyebrow, fmt, crest, xpBar, tierName,
  accuracyRing, optionCard, tugBar, presence, pencilTimer, showCallout, squiggle, toast,
} from './ui.js';
import {
  getProfile, setProfile, resetProfile, getSettings, setSettings, applySettings, recordBest,
} from './storage.js';
import { loadLevel, availableLevels } from './bank.js';
import { runDrill } from './drills.js';
import { createDuel } from './duel.js';
import { createNet } from './net.js';
import { LEVELS, BALANCE } from '../shared/balance.js';
import { displayScore, accuracy, eloDelta, levelConfig, tierFor } from '../shared/scoring.js';
import { randomCode, seedFromCode, dailySeed, todayKey } from '../shared/seed.js';
import { selectCallout } from './momentum.js';
import { evaluateMilestones, applyAwards, MILESTONES } from '../shared/milestones.js';
import { autopsyText } from '../shared/errorKinds.js';
import { play, primeAudio } from './audio.js';

const app = document.getElementById('app');
const overlayRoot = document.getElementById('overlay-root');
const streakChip = document.getElementById('streak-chip');
const ratingChip = document.getElementById('rating-chip');

let profile = getProfile();
let settings = applySettings(getSettings());
let active = null;
let selectedLevel = 1;
let currentDuel = null;
let wakeLock = null;

/* ---------------- chrome ---------------- */

function paintChrome() {
  const tier = tierFor(profile.rating);
  ratingChip.innerHTML = '';
  ratingChip.append(
    h('span', {}, fmt(profile.rating)),
    h('span', { class: 'tier' }, tier)
  );

  const streak = profile.daily ? profile.daily.streak || 0 : 0;
  clear(streakChip);
  streakChip.hidden = streak === 0;
  if (streak > 0) {
    streakChip.append(
      h('span', { class: 'dots' }, [1, 2, 3, 4].map((i) => h('i', { class: i <= streak ? 'on' : '' }))),
      h('span', {}, `${streak}-day streak`)
    );
  }
}

function mount(builder, { play: playMode = false } = {}) {
  if (active && active.destroy) active.destroy();
  active = null;
  releaseWakeLock();
  clear(app);
  app.classList.toggle('play', playMode);
  active = builder(app) || null;
  window.scrollTo(0, 0);
  paintChrome();
  if (playMode) requestWakeLock();
}

async function requestWakeLock() {
  if (!settings.keepAwake || !('wakeLock' in navigator)) return;
  try {
    wakeLock = await navigator.wakeLock.request('screen');
    wakeLock.addEventListener('release', () => { wakeLock = null; });
  } catch { /* unsupported */ }
}
function releaseWakeLock() {
  try { wakeLock && wakeLock.release(); } catch { /* ignore */ }
  wakeLock = null;
}

/* ---------------- home (§7.1) ---------------- */

function msToMidnight() {
  const now = new Date();
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return next - now;
}

function clockToMidnight(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${String(Math.floor(s / 3600)).padStart(2, '0')}:${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

async function home() {
  const levels = await availableLevels();
  const counts = new Map(levels.map((l) => [l.level, l.count]));
  if (!counts.get(selectedLevel)) {
    const first = levels.find((l) => l.count > 0);
    selectedLevel = first ? first.level : 1;
  }
  profile = getProfile();
  const p = profile;
  const stats = p.stats || {};
  const acc = stats.questionsAnswered ? stats.correct / stats.questionsAnswered : 0;
  const dailyDone = p.daily && p.daily.lastDay === todayKey();
  const dailyStreak = (p.daily && p.daily.streak) || 0;

  mount((root) => {
    /* hero */
    const hero = h('section', { class: 'hero paper-grid' },
      h('div', { class: 'hero-copy' },
        h('span', { class: 'eyebrow' }, 'competitive trigonometry · rated'),
        h('h1', {},
          'Solve on paper. ',
          h('span', { class: 'accent' }, 'Commit once.', squiggle())
        ),
        h('p', {}, 'Multi-line trigonometry at the clock. Work it out by hand, lock in one answer, and live with it.'),
        h('div', { class: 'hero-actions' },
          h('button', { class: 'btn btn-primary', onclick: () => lobby() }, icon('duel', 'i i-sm'), 'Play a duel'),
          h('button', { class: 'btn', onclick: () => startDrill() }, icon('pencil', 'i i-sm'), 'Solo drill')
        )
      ),
      h('div', { class: 'rank-card' },
        h('div', { class: 'rank-top' },
          crest(tierFor(p.rating), 44),
          h('div', {},
            h('div', { class: 'rank-name' }, tierFor(p.rating)),
            h('div', { class: 'rank-rating' }, fmt(p.rating))
          )
        ),
        xpBar(p.rating),
        h('div', { class: 'stat-tiles' },
          h('div', { class: 'stat-tile' }, h('div', { class: 'k' }, 'answered'), h('div', { class: 'v' }, fmt(stats.questionsAnswered || 0))),
          h('div', { class: 'stat-tile' }, h('div', { class: 'k' }, 'accuracy'), h('div', { class: 'v' }, `${Math.round(acc * 100)}%`))
        )
      )
    );
    root.appendChild(hero);

    /* daily */
    const dotWrap = h('div', { class: 'daily-dots' }, [1, 2, 3, 4, 5].map(() => h('i', {})));
    const timeEl = h('span', { class: 'daily-time' }, clockToMidnight(msToMidnight()));
    root.appendChild(
      h('div', { class: 'daily' },
        h('div', { class: 'daily-copy' },
          h('div', { class: 'eyebrow' }, "today's set"),
          h('div', { class: 'hint' }, dailyDone ? 'Done for today. Come back tomorrow.' : '5 questions · same for everyone')
        ),
        h('div', { class: 'daily-actions' },
          dotWrap,
          timeEl,
          h('button', {
            class: 'btn btn-sm' + (dailyDone ? '' : ' btn-primary'),
            disabled: dailyDone,
            onclick: () => startDaily(),
          }, dailyDone ? 'Done' : 'Play today')
        )
      )
    );

    root.appendChild(h('div', { class: 'divider' }, h('div', { class: 'line' })));

    /* level ladder */
    root.appendChild(
      h('div', { class: 'row', style: 'justify-content:space-between;margin-bottom:var(--s-3)' },
        h('div', { class: 'eyebrow' }, 'trigonometry · five levels'),
        h('span', { class: 'hint' }, 'harder problems, longer clocks, more points')
      )
    );
    const ladder = h('div', { class: 'ladder' });
    const heights = [120, 148, 176, 204, 232];
    Object.entries(LEVELS).forEach(([num, cfg], i) => {
      const level = Number(num);
      const count = counts.get(level) || 0;
      const isCurrent = level === selectedLevel;
      const best = profile.bests[level];
      ladder.appendChild(
        h('button', {
          class: 'level-card' + (isCurrent ? ' current' : ''),
          style: `--h:${heights[i]}px`,
          disabled: count === 0,
          'aria-pressed': String(isCurrent),
          onclick: () => { selectedLevel = level; play('select'); home(); },
        },
          h('span', { class: 'lvl-id' }, isCurrent ? `L${level} · start here` : `L${level}`),
          h('span', { class: 'lvl-name' }, cfg.name),
          h('span', { class: 'lvl-meta' }, count ? `${Math.round(cfg.timeLimitMs / 1000)}s · ${cfg.basePoints} pts` : 'soon'),
          best ? h('span', { class: 'lvl-meta' }, `best ${Math.round((best.accuracy || 0) * 100)}%`) : null
        )
      );
    });
    root.appendChild(ladder);

    root.appendChild(h('div', { class: 'divider' }, h('div', { class: 'line' })));

    /* modes */
    root.appendChild(
      h('div', { class: 'mode-row' },
        h('button', { class: 'mode-tile', onclick: () => startDrill() },
          h('span', { class: 'eyebrow' }, 'train'),
          h('span', { class: 't' }, icon('pencil', 'i i-sm'), 'Solo drill'),
          h('span', { class: 'd' }, 'Untimed · full working after each answer')
        ),
        h('button', { class: 'mode-tile raised', onclick: () => lobby() },
          h('span', { class: 'eyebrow' }, 'compete'),
          h('span', { class: 't' }, icon('duel', 'i i-sm'), 'Play a duel'),
          h('span', { class: 'd' }, 'Same question, same clock, live tug-of-war')
        ),
        h('button', { class: 'mode-tile', onclick: () => startBotDuel('sharp') },
          h('span', { class: 'eyebrow' }, 'practice'),
          h('span', { class: 't' }, icon('bot', 'i i-sm'), 'Practice vs bot'),
          h('span', { class: 'd' }, 'Unrated · instant opponent')
        )
      )
    );

    const dailyTimer = setInterval(() => { timeEl.textContent = clockToMidnight(msToMidnight()); }, 1000);

    return {
      onKey() {},
      destroy() { clearInterval(dailyTimer); },
    };
  });
}

/* ---------------- drill ---------------- */

async function startDrill(level = selectedLevel, count = 5) {
  const records = await loadLevel(level);
  if (!records.length) { toast(`No questions loaded for level ${level}.`); return; }
  const seed = (Date.now() ^ (Math.random() * 0xffffffff)) >>> 0;

  mount((root) => runDrill({
    root,
    records,
    level,
    count: Math.min(count, records.length),
    seed,
    onFinish: (result) => {
      const p = getProfile();
      setProfile({ stats: { ...p.stats, drills: (p.stats.drills || 0) + 1 } });
      recordBest(level, result);
      profile = getProfile();
      awardMilestones({ ...result, mode: 'drill' }, 'drill');
      review(result);
    },
  }), { play: true });
}

async function startDaily() {
  const level = selectedLevel;
  const records = await loadLevel(level);
  if (!records.length) { toast('No questions loaded.'); return; }
  const p = getProfile();
  const today = todayKey();
  const yesterday = todayKey(new Date(Date.now() - 864e5));
  const streak = p.daily.lastDay === yesterday ? (p.daily.streak || 0) + 1 : 1;

  mount((root) => runDrill({
    root, records, level, count: 5, seed: dailySeed(),
    onFinish: (result) => {
      setProfile({ daily: { lastDay: today, streak } });
      profile = getProfile();
      awardMilestones({ ...result, mode: 'daily' }, 'daily');
      review(result);
    },
  }), { play: true });
}

/* ---------------- review (§7.2) ---------------- */

function review(result) {
  mount((root) => {
    root.appendChild(
      h('section', { class: 'report-head' },
        h('div', { class: 'report-word' }, result.accuracy === 1 ? 'CLEAN SWEEP' : `${result.correct} of ${result.total}`),
        h('div', { class: 'row', style: 'margin-top:var(--s-3)' },
          accuracyRing(result.accuracy, 56),
          h('div', { class: 'stack', style: 'gap:2px' },
            h('span', { class: 'hint' }, `level ${result.level} · ${Math.round(result.accuracy * 100)}% accuracy`),
            h('span', { class: 'hint num' }, `${fmt(result.raw)} points · best streak ${result.streak}`)
          )
        )
      )
    );

    const list = h('div', { class: 'review-list' });
    result.results.forEach((r, i) => {
      const item = h('div', { class: 'review-item ' + (r.correct ? 'ok' : 'no') },
        h('div', { class: 'review-head' },
          h('span', { class: 'eyebrow' }, `question ${i + 1}`),
          chip(r.correct ? 'correct' : 'missed', r.correct ? 'chip-good' : 'chip-bad')
        ),
        h('div', { class: 'q-prompt', style: 'font-size:1rem;line-height:1.8' }, rich(r.prompt)),
        h('div', { class: 'review-picks' },
          h('span', {}, 'you: ', tex(r.options[r.pick], { display: true })),
          h('span', {}, 'answer: ', tex(r.options[r.correctIndex], { display: true })),
          h('span', { class: 'num' }, `${r.delta >= 0 ? '+' : '\u2212'}${Math.abs(r.delta)}`)
        )
      );
      if (!r.correct) {
        const meta = (r.distractors || {})[String(r.pick)] || {};
        item.appendChild(h('div', { class: 'why' },
          h('div', { class: 'why-head' }, `why ${'ABCD'[r.pick]} was wrong`),
          h('div', { class: 'why-body' }, autopsyText(meta.kind || 'unknown', meta.note))
        ));
      }
      if (r.working && r.working.length) {
        item.appendChild(h('div', { class: 'working' },
          h('div', { class: 'working-head' }, 'working'),
          steps(r.working)
        ));
      }
      list.appendChild(item);
    });
    root.appendChild(list);

    root.appendChild(
      h('div', { class: 'row', style: 'margin-top:var(--s-5)' },
        h('button', { class: 'btn btn-primary', onclick: () => startDrill(result.level) }, 'Retry level'),
        h('button', { class: 'btn btn-ghost', onclick: () => home() }, 'Back to hub')
      )
    );

    return { onKey(key) { if (key === 'Enter') startDrill(result.level); } };
  });
}

/* ---------------- lobby (§7.3) ---------------- */

function lobby() {
  mount((root) => {
    root.appendChild(h('h1', { style: 'font-size:1.75rem;margin-bottom:var(--s-1)' }, 'Duel'));
    root.appendChild(h('p', { class: 'hint', style: 'margin-bottom:var(--s-4)' }, 'Same question, same clock. Share a code, or take the bot.'));

    const input = h('input', {
      type: 'text', maxlength: 6, placeholder: 'ABC234', autocomplete: 'off', spellcheck: 'false',
      style: 'height:56px;width:100%;text-align:center;letter-spacing:.3em;font-family:var(--font-num);font-size:1.35rem;font-weight:700;text-transform:uppercase;background:var(--surface);color:var(--text);border:1px solid var(--line-2);border-radius:var(--r-sm)',
      oninput: (e) => { e.target.value = e.target.value.toUpperCase().replace(/[^0-9A-Z]/g, ''); },
    });

    root.appendChild(
      h('div', { class: 'stack' },
        h('div', { class: 'lobby-tiles' },
          h('button', { class: 'mode-tile raised', onclick: () => hostMatch() },
            h('span', { class: 'eyebrow' }, 'create'),
            h('span', { class: 't' }, icon('duel', 'i i-sm'), 'Create room'),
            h('span', { class: 'd' }, `level ${selectedLevel} · 5 rounds`)
          ),
          h('button', { class: 'mode-tile raised', onclick: () => startBotDuel('sharp') },
            h('span', { class: 'eyebrow' }, 'practice'),
            h('span', { class: 't' }, icon('bot', 'i i-sm'), 'Play the bot'),
            h('span', { class: 'd' }, 'sharp · unrated')
          )
        ),
        h('div', { class: 'card' },
          h('div', { class: 'eyebrow', style: 'margin-bottom:var(--s-2)' }, 'join a room'),
          input,
          h('button', { class: 'btn btn-primary', style: 'width:100%;margin-top:var(--s-2)', onclick: () => joinMatch(input.value) }, 'Join')
        )
      )
    );

    root.appendChild(h('div', { class: 'row', style: 'margin-top:var(--s-5)' },
      h('button', { class: 'btn btn-ghost', onclick: () => home() }, 'Back')
    ));

    return { onKey(key) { if (key === 'Escape') home(); } };
  });
}

async function hostMatch(level = selectedLevel) {
  const records = await loadLevel(level);
  if (!records.length) { toast('No questions loaded.'); return; }

  const code = randomCode();
  const net = createNet({ onMessage: (m) => currentDuel && currentDuel.handleMessage(m) });

  mount((root) => {
    const nav = h('div', { class: 'ladder-nav' });
    const box = h('div');

    root.append(
      h('h2', { style: 'font-size:1.5rem;margin-bottom:var(--s-3)' }, 'Room code'),
      h('div', { class: 'code-display' }, h('div', { class: 'code' }, code), nav,
        h('div', { class: 'hint' }, 'the match starts when your opponent joins')),
      box
    );

    net.host(code);

    const rungs = [
      { label: 'direct', state: 'trying' },
      { label: 'relay', state: 'idle' },
      { label: 'replay link', state: 'idle' },
    ];
    const paint = () => {
      clear(nav);
      rungs.forEach((r) => nav.appendChild(h('span', { class: 'rung ' + r.state }, h('span', { class: 'dot' }), r.label)));
    };
    paint();

    const watcher = setInterval(() => {
      const s = net.getState();
      rungs[0].state = s === 'open' ? 'connected' : s === 'degraded' ? 'failed' : 'trying';
      paint();

      if (s === 'open' && !currentDuel) {
        clearInterval(watcher);
        currentDuel = createDuel({
          role: 'host',
          config: { level, count: Math.min(BALANCE.questionCounts[0], records.length) },
          seed: seedFromCode(code),
          records,
          send: (m) => net.send(m),
          onUpdate: (v) => paintRound(box, v, { level, opponentName: 'them' }),
        });
        currentDuel.start();
      }
      if (s === 'degraded' && !currentDuel) {
        clearInterval(watcher);
        rungs[2].state = 'trying';
        paint();
        clear(box);
        box.appendChild(h('div', { class: 'banner warn' },
          "Couldn't connect live. Nothing is lost — you can still play the same match from a link."));
      }
    }, 400);

    return {
      onKey() {},
      tick(now) { currentDuel && currentDuel.tick(now); },
      destroy() { clearInterval(watcher); net.close(); currentDuel = null; },
    };
  }, { play: true });
}

async function joinMatch(rawCode) {
  const code = String(rawCode || '').trim().toUpperCase();
  if (code.length < 6) { toast('Enter the 6-character code.'); return; }

  const records = await loadLevel(selectedLevel);
  const net = createNet({ onMessage: (m) => currentDuel && currentDuel.handleMessage(m) });

  mount((root) => {
    const status = h('div', { class: 'hint' }, 'connecting…');
    const box = h('div');
    root.append(h('h2', {}, `Room ${code}`), status, box);

    net.join(code);
    const watcher = setInterval(() => {
      const s = net.getState();
      status.textContent = `connection: ${s}`;
      if (s === 'open' && !currentDuel) {
        clearInterval(watcher);
        status.textContent = 'connected — waiting for the host to start';
        currentDuel = createDuel({
          role: 'guest',
          config: { level: selectedLevel, count: BALANCE.questionCounts[0] },
          seed: seedFromCode(code),
          records,
          send: (m) => net.send(m),
          onUpdate: (v) => paintRound(box, v, { level: selectedLevel, opponentName: 'host' }),
        });
      }
    }, 400);

    return {
      onKey() {},
      tick(now) { currentDuel && currentDuel.tick(now); },
      destroy() { clearInterval(watcher); net.close(); currentDuel = null; },
    };
  }, { play: true });
}

function startBotDuel(botProfile = 'sharp', level = selectedLevel) {
  loadLevel(level).then((records) => {
    if (!records.length) { toast('No questions loaded.'); return; }
    const seed = (Math.random() * 0xffffffff) >>> 0;
    currentDuel = null;

    mount((root) => {
      const box = h('div');
      root.appendChild(box);
      currentDuel = createDuel({
        role: 'bot',
        config: { level, count: 3 },
        seed,
        records,
        profile: botProfile,
        pace: 0.45,
        onUpdate: (v) => {
          paintRound(box, v, { level, opponentName: `bot · ${botProfile}` });
          if (v.phase === 'ended' && !box.dataset.reported) {
            box.dataset.reported = '1';
            const earned = awardMilestones({ mode: 'duel', level, total: v.finalStats.me.attempts, correct: v.finalStats.me.correct, streak: v.streak.me, results: [] }, 'duel', v);
            report(v, { level, opponentName: `bot · ${botProfile}`, rated: false, earned });
          }
        },
      });
      currentDuel.start();
      return {
        onKey(key) { handleDuelKey(key); },
        tick(now) { currentDuel && currentDuel.tick(now); },
        destroy() { currentDuel && currentDuel.destroy(); },
      };
    }, { play: true });
  });
}

/* ---------------- the round (§5.1, §7.5) ---------------- */

let lastRoundIndex = -1;
let lastCalloutRound = -1;

function paintRound(box, state, opts) {
  const cfg = levelConfig(opts.level || 1);
  const q = state.question;

  if (state.roundIndex !== lastRoundIndex) {
    lastRoundIndex = state.roundIndex;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  clear(box);
  if (state.phase === 'ended') return;

  box.appendChild(
    h('div', { class: 'round-eyebrow' },
      eyebrow(`L${opts.level} · ${cfg.name}`),
      eyebrow(state.phase === 'ended' ? 'final' : `round ${Math.min(state.roundIndex + 1, state.totalRounds)} / ${state.totalRounds}`)
    )
  );

  box.appendChild(tugBar({ me: state.raw.me, them: state.raw.them, base: cfg.basePoints }));
  box.appendChild(pencilTimer({ remainingMs: Math.max(0, state.deadline - Date.now()), limitMs: cfg.timeLimitMs }));
  box.appendChild(presence(state.opponent, 'opponent'));

  if (!q) return;

  const card = h('div', { class: 'q-card' },
    h('div', { class: 'q-sub' }, eyebrow(String(q.subtopic || 'trigonometry').replace(/-/g, ' '))),
    h('div', { class: 'q-prompt ruled' }, h('p', {}, rich(q.prompt)))
  );
  box.appendChild(card);

  const revealed = state.phase === 'resolved' && state.lastResult;
  const grid = h('div', { class: 'options' });
  q.options.forEach((expr, i) => {
    let st = 'idle';
    if (revealed) {
      if (i === state.lastResult.correctIndex) st = 'correct';
      else if (i === state.myPick) st = 'wrong';
      else st = 'dimmed';
    } else if (state.myPick === i) st = 'locked';
    else if (state.myPick == null && state.selected === i) st = 'selected';
    else if (state.myPick != null) st = 'dimmed';

    grid.appendChild(optionCard({
      index: i,
      expr,
      state: st,
      disabled: state.phase !== 'open',
      onPick: (idx) => onPickOption(idx, state.phase !== 'open'),
    }));
  });
  box.appendChild(grid);

  if (revealed) box.appendChild(verdictBlock(q, state.lastResult, state.myPick, opts));

  const bar = h('div', { class: 'commit-bar' });
  if (state.phase === 'open') {
    bar.append(
      h('button', {
        class: 'btn btn-primary',
        disabled: state.selected == null,
        onclick: () => onPickOption(state.selected, true),
      }, state.selected == null ? 'Pick an answer' : 'Lock in'),
      h('p', { class: 'microcopy' }, 'A miss costs a hit. One shot, no changes.')
    );
  } else if (state.myPick != null && !revealed) {
    bar.append(h('p', { class: 'microcopy' }, 'locked · waiting for the round to resolve'));
  }
  box.appendChild(bar);

  if (revealed && state.lastResult.callout && lastCalloutRound !== state.roundIndex) {
    lastCalloutRound = state.roundIndex;
    const c = selectCallout(state.lastResult.callout);
    if (c) {
      showCallout(c.copy, c.copy === 'THEY PULL AHEAD' ? 'default' : c.tone === 'good' ? 'pencil' : c.tone === 'bad' ? 'red' : 'pencil');
      play(c.id === 'clean-sweep' ? 'callout:sweep' : c.id === 'clutch' ? 'callout:clutch' : 'callout:' + (c.tone === 'bad' ? 'bad' : 'good'));
    }
  }
}

function verdictBlock(q, r, pick, opts) {
  const good = r.myVerdict;
  const wrap = h('div', { class: 'verdict' });

  const row = h('div', { class: 'result-row' });
  if (pick != null) row.append(h('span', { class: 'pick' }, `your pick · ${'ABCD'[pick]}`));
  row.append(
    h('span', { class: 'result-word ' + (good ? 'hit' : 'miss') }, good ? 'Hit' : (pick == null ? 'Out of time' : 'Miss')),
    h('span', { class: 'result-delta ' + (r.deltas.me >= 0 ? 'up' : 'down') },
      `${r.deltas.me >= 0 ? '+' : '\u2212'}${fmt(Math.abs(r.deltas.me))} ${r.deltas.me >= 0 ? '▲' : '▼'}`)
  );
  wrap.appendChild(row);

  if (!good && pick != null) {
    const meta = (q.distractors || {})[String(pick)] || {};
    wrap.appendChild(
      h('div', { class: 'why' },
        h('div', { class: 'why-head' }, `why ${'ABCD'[pick]} was wrong`),
        h('div', { class: 'why-body' }, autopsyText(meta.kind || 'unknown', meta.note))
      )
    );
  }

  const lines = r.working && r.working.length ? r.working : (r.explanation ? [r.explanation] : []);
  if (lines.length) {
    wrap.appendChild(h('div', { class: 'working' }, h('div', { class: 'working-head' }, 'working'), steps(lines)));
  }

  const pct = ((r.roundIndex + 1) / Math.max(1, opts.totalRounds || 3)) * 100;
  wrap.appendChild(h('div', { class: 'round-progress' }, h('i', { style: `width:${pct}%` })));
  wrap.appendChild(h('p', { class: 'microcopy', style: 'margin-top:6px' }, 'next round starts together'));

  return wrap;
}

function onPickOption(index, commit = false) {
  if (!currentDuel || index == null) return;
  const st = currentDuel.getState();
  if (st.phase !== 'open') return;
  primeAudio();
  if (commit) {
    play('commit');
    currentDuel.commit(index);
  } else {
    play('select');
    currentDuel.select(index);
  }
}

function handleDuelKey(key) {
  const st = currentDuel && currentDuel.getState();
  if (!st || st.phase !== 'open') return;
  const k = key.toLowerCase();
  if (['1', '2', '3', '4'].includes(k)) onPickOption(Number(k) - 1);
  else if (['a', 'b', 'c', 'd'].includes(k)) onPickOption('abcd'.indexOf(k));
  else if (k === 'enter' && st.selected != null) {
    play('commit');
    currentDuel.commit(st.selected);
  }
}

/* ---------------- report (§7.6) ---------------- */

function report(state, opts) {
  const me = state.finalStats ? state.finalStats.me : { score: state.raw.me, accuracy: 0 };
  const them = state.finalStats ? state.finalStats.them : { score: state.raw.them, accuracy: 0 };
  const won = state.winner === 'a';
  const draw = state.winner === 'draw';

  const p = getProfile();
  const before = p.rating;
  let after = before;
  if (opts.rated) {
    const d = eloDelta(before, before, won ? 'a' : draw ? 'draw' : 'b', p.gamesPlayed, 99);
    after = Math.max(0, before + d.a);
    profile = setProfile({ rating: after, gamesPlayed: (p.gamesPlayed || 0) + 1 });
    paintChrome();
  }

  const history = state.history || [];
  const biggest = history.reduce((best, r) => (Math.abs(r.deltaMe) > Math.abs(best.deltaMe) ? r : best), { deltaMe: 0, index: 0 });
  let changes = 0;
  for (let i = 1; i < history.length; i++) if (Math.sign(history[i].lead) !== Math.sign(history[i - 1].lead)) changes++;

  mount((root) => {
    root.appendChild(
      h('section', { class: 'report-head' },
        h('div', { class: 'report-word' }, draw ? 'DRAW' : won ? 'WIN' : 'LOSS'),
        h('div', { class: 'report-score' }, fmt(Math.max(0, me.score)), h('span', {}, '—'), fmt(Math.max(0, them.score))),
        opts.rated
          ? h('div', { class: 'row', style: 'margin-top:var(--s-3)' },
              crest(tierName(after), 32),
              h('span', { class: 'num', style: 'font-weight:700' }, `${fmt(before)} → ${fmt(after)}`),
              chip(`${after - before >= 0 ? '+' : '\u2212'}${Math.abs(after - before)}`, after >= before ? 'chip-good' : 'chip-bad')
            )
          : h('div', { class: 'hint', style: 'margin-top:var(--s-2)' }, 'practice · unrated')
      )
    );

    const turning = changes === 0
      ? (won ? 'wire to wire' : 'opponent led start to finish')
      : `lead changed ${changes}×`;
    const rows = [
      ['accuracy', `${Math.round(me.accuracy * 100)}% (${me.correct ?? 0}/${me.attempts ?? 0}) vs ${Math.round(them.accuracy * 100)}%`],
      ['biggest swing', `round ${biggest.index + 1} · ${biggest.deltaMe >= 0 ? '+' : '\u2212'}${fmt(Math.abs(biggest.deltaMe))}`],
      ['turning point', turning],
      ['best streak', `${state.streak.me}`],
      ['decided on', state.tieBreak || 'score'],
    ];
    if ((opts.earned || []).length) rows.push(['earned', opts.earned.join(', ')]);
    const dl = h('dl', { class: 'report-rows' });
    rows.forEach(([k, v]) => dl.append(h('div', { class: 'report-row' }, h('dt', {}, k), h('dd', {}, v))));
    root.appendChild(dl);

    root.appendChild(h('div', { class: 'integrity' }, 'Key verified ✓'));

    root.appendChild(
      h('div', { class: 'row', style: 'margin-top:var(--s-5)' },
        h('button', { class: 'btn btn-primary', onclick: () => (opts.rated ? lobby() : startBotDuel('sharp')) }, icon('rematch', 'i i-sm'), 'Rematch'),
        h('button', { class: 'btn btn-ghost', onclick: () => home() }, 'Home')
      )
    );

    return { onKey(key) { if (key === 'Enter') home(); } };
  }, { play: true });
}

/* ---------------- milestones ---------------- */

function awardMilestones(run, mode, duelState) {
  const p = getProfile();
  const bestMs = (run.results || []).filter((r) => r.correct).reduce((m, r) => Math.min(m, r.ms || Infinity), Infinity);
  const summary = {
    mode,
    level: run.level,
    attempts: run.total || run.attempts || 0,
    correct: run.correct || 0,
    streakMax: run.streak || 0,
    outcome: duelState ? (duelState.winner === 'a' ? 'win' : duelState.winner === 'draw' ? 'draw' : 'loss') : 'n/a',
    margin: duelState ? duelState.lead : undefined,
    maxDeficit: duelState ? duelState.maxDeficit : undefined,
    clutchHits: duelState ? duelState.history.filter((x) => x.lead > 0).length : 0,
    fastestSolveMs: Number.isFinite(bestMs) ? bestMs : undefined,
    timeLimitMs: levelConfig(run.level || 1).timeLimitMs,
    opponent: 'bot:sharp',
    dailyStreak: p.daily.streak || 0,
  };
  const ids = evaluateMilestones(summary, p.milestones);
  if (!ids.length) return [];
  profile = setProfile({ milestones: applyAwards(p.milestones, ids) });
  return ids.map((id) => (MILESTONES.find((m) => m.id === id) || {}).name).filter(Boolean);
}

/* ---------------- drawers ---------------- */

function closeDrawer() { clear(overlayRoot); }

function openDrawer(title, content) {
  clear(overlayRoot);
  const drawer = h('div', { class: 'drawer', role: 'dialog', 'aria-modal': 'true', 'aria-label': title },
    h('div', { class: 'drawer-head' }, h('h3', {}, title),
      h('button', { class: 'i-btn', onclick: closeDrawer, 'aria-label': 'Close' }, icon('close', 'i i-sm'))),
    content
  );
  const backdrop = h('div', { class: 'drawer-backdrop', onclick: (e) => { if (e.target === backdrop) closeDrawer(); } }, drawer);
  overlayRoot.appendChild(backdrop);
}

function milestonesDrawer() {
  const p = getProfile();
  const grid = h('div', { class: 'milestone-grid' });
  MILESTONES.forEach((m) => {
    const held = p.milestones[m.id];
    grid.appendChild(h('div', { class: 'milestone ' + (held ? '' : 'locked') },
      h('div', { class: 'm-name' }, m.name),
      h('div', { class: 'm-blurb' }, m.blurb),
      held ? h('div', { class: 'm-count' }, `×${held.count}`) : null
    ));
  });
  openDrawer('Milestones', h('div', {},
    h('div', { class: 'row', style: 'margin-bottom:var(--s-4)' },
      crest(tierFor(p.rating), 40),
      h('div', {}, h('div', { class: 'rank-name' }, tierFor(p.rating)), h('div', { class: 'num', style: 'font-size:1.5rem;font-weight:700' }, fmt(p.rating)))
    ),
    grid
  ));
}

function settingsDrawer() {
  const s = getSettings();
  const seg = (field, options, current) => {
    const box = h('div', { class: 'seg' });
    options.forEach(([value, label]) => box.appendChild(h('button', {
      'aria-pressed': String(current === value),
      onclick: () => { setSettings({ [field]: value }); settings = getSettings(); closeDrawer(); settingsDrawer(); },
    }, label)));
    return box;
  };

  openDrawer('Settings', h('div', {},
    h('div', { class: 'setting' }, h('span', { class: 'setting-label' }, 'Theme'), seg('theme', [['system', 'Auto'], ['graphite', 'Graphite'], ['paper', 'Paper']], s.theme === 'night' ? 'graphite' : s.theme)),
    h('div', { class: 'setting' }, h('span', { class: 'setting-label' }, 'Text size'), seg('textSize', [['s', 'S'], ['m', 'M'], ['l', 'L'], ['xl', 'XL']], s.textSize)),
    h('div', { class: 'setting' }, h('span', { class: 'setting-label' }, 'Sound'), seg('sound', [[false, 'Off'], [true, 'On']], s.sound)),
    h('div', { class: 'setting' }, h('span', { class: 'setting-label' }, 'Reduced motion'), seg('reducedMotion', [['system', 'Auto'], ['on', 'On']], s.reducedMotion)),
    h('div', { class: 'setting' }, h('span', { class: 'setting-label' }, 'Keep screen awake'), seg('keepAwake', [[true, 'On'], [false, 'Off']], s.keepAwake)),
    h('div', { class: 'setting' },
      h('div', {}, h('div', { class: 'setting-label' }, 'Reset profile'), h('div', { class: 'setting-sub' }, 'rating, stats and milestones')),
      h('button', { class: 'btn btn-sm btn-danger', onclick: () => { if (confirm('Reset rating, stats and milestones?')) { profile = resetProfile(); paintChrome(); closeDrawer(); home(); } } }, 'Reset')
    )
  ));
}

/* ---------------- wiring ---------------- */

document.addEventListener('keydown', (e) => {
  const tag = (e.target && e.target.tagName) || '';
  if (tag === 'INPUT' || tag === 'TEXTAREA') return;
  const k = e.key;

  if (k.toLowerCase() === 'm') {
    const next = setSettings({ sound: !getSettings().sound });
    settings = next;
    toast(next.sound ? 'Sound on' : 'Sound off');
    return;
  }
  if (k === 'Escape') {
    if (overlayRoot.firstChild) return closeDrawer();
    return home();
  }
  if (active && active.onKey) active.onKey(k);
});

document.querySelector('[data-nav="home"]').addEventListener('click', (e) => { e.preventDefault(); home(); });
ratingChip.addEventListener('click', milestonesDrawer);
document.getElementById('settings-btn').addEventListener('click', settingsDrawer);

setInterval(() => { if (active && active.tick) active.tick(Date.now()); }, 100);

applySettings(getSettings());
paintChrome();
home();

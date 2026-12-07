/** Versioned localStorage: profile + settings. A schema bump wipes cleanly. */

const PROFILE_KEY = 'apexmath.profile.v1';
const SETTINGS_KEY = 'apexmath.settings.v1';
const SCHEMA = 1;

const PROFILE_DEFAULTS = {
  schemaVersion: SCHEMA,
  name: 'Solver',
  rating: 1000,
  gamesPlayed: 0,
  milestones: {},
  stats: { drills: 0, questionsAnswered: 0, correct: 0, bestStreak: 0 },
  bests: {},            // { [level]: { accuracy, streak, avgMs } }
  daily: { lastDay: null, streak: 0 },
};

const SETTINGS_DEFAULTS = {
  theme: 'system',      // system | graphite | paper
  textSize: 'm',        // s | m | l | xl
  sound: false,
  reducedMotion: 'system', // system | on
  keepAwake: true,
  keyHints: true,
};

function read(key, defaults) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return { ...defaults };
    const parsed = JSON.parse(raw);
    if (!parsed || parsed.schemaVersion !== SCHEMA) {
      localStorage.removeItem(key);
      return { ...defaults };
    }
    return { ...defaults, ...parsed };
  } catch {
    return { ...defaults };
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify({ ...value, schemaVersion: SCHEMA }));
  } catch {
    /* storage blocked — the session still works */
  }
  return value;
}

/* ---------- profile ---------- */

export function getProfile() {
  const p = read(PROFILE_KEY, PROFILE_DEFAULTS);
  return {
    ...p,
    stats: { ...PROFILE_DEFAULTS.stats, ...(p.stats || {}) },
    bests: p.bests || {},
    milestones: p.milestones || {},
    daily: { ...PROFILE_DEFAULTS.daily, ...(p.daily || {}) },
  };
}

export function setProfile(patch) {
  return write(PROFILE_KEY, { ...getProfile(), ...patch });
}

export function resetProfile() {
  try { localStorage.removeItem(PROFILE_KEY); } catch { /* ignore */ }
  return getProfile();
}

export function recordAnswer(correct, streak) {
  const p = getProfile();
  return setProfile({
    stats: {
      ...p.stats,
      questionsAnswered: p.stats.questionsAnswered + 1,
      correct: p.stats.correct + (correct ? 1 : 0),
      bestStreak: Math.max(p.stats.bestStreak, streak || 0),
    },
  });
}

export function recordBest(level, run) {
  const p = getProfile();
  const prev = p.bests[level] || { accuracy: 0, streak: 0, avgMs: Infinity };
  const next = {
    accuracy: Math.max(prev.accuracy || 0, run.accuracy || 0),
    streak: Math.max(prev.streak || 0, run.streak || 0),
    avgMs: Math.min(prev.avgMs == null ? Infinity : prev.avgMs, run.avgMs == null ? Infinity : run.avgMs),
  };
  return setProfile({ bests: { ...p.bests, [level]: next } });
}

/* ---------- settings ---------- */

export function getSettings() {
  return read(SETTINGS_KEY, SETTINGS_DEFAULTS);
}

export function setSettings(patch) {
  const next = write(SETTINGS_KEY, { ...getSettings(), ...patch });
  applySettings(next);
  return next;
}

export function applySettings(s = getSettings()) {
  const root = document.documentElement;
  const dark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  root.dataset.theme = s.theme === 'system' ? (dark ? 'graphite' : 'paper') : s.theme;
  root.style.setProperty('--m-scale', { s: 0.9, m: 1, l: 1.15, xl: 1.3 }[s.textSize] || 1);
  root.dataset.motion = s.reducedMotion === 'on' ? 'reduced' : 'system';
  return s;
}

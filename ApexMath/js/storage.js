/** Versioned localStorage wrapper. A schema bump wipes cleanly instead of throwing. */

const KEY = 'apexmath.profile.v1';
const SCHEMA = 1;

const DEFAULTS = {
  schemaVersion: SCHEMA,
  name: 'Solver',
  rating: 1000,
  gamesPlayed: 0,
  stats: { drills: 0, questionsAnswered: 0, correct: 0, bestStreak: 0 },
  seen: {},
};

export function getProfile() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...DEFAULTS };
    const parsed = JSON.parse(raw);
    if (!parsed || parsed.schemaVersion !== SCHEMA) {
      localStorage.removeItem(KEY);
      return { ...DEFAULTS };
    }
    return { ...DEFAULTS, ...parsed, stats: { ...DEFAULTS.stats, ...(parsed.stats || {}) } };
  } catch {
    return { ...DEFAULTS };
  }
}

export function setProfile(patch) {
  const next = { ...getProfile(), ...patch, schemaVersion: SCHEMA };
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* storage full or blocked — the session still works, it just won't persist */
  }
  return next;
}

export function resetProfile() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
  return { ...DEFAULTS };
}

export function recordAnswer(correct, streak) {
  const p = getProfile();
  const stats = {
    ...p.stats,
    questionsAnswered: p.stats.questionsAnswered + 1,
    correct: p.stats.correct + (correct ? 1 : 0),
    bestStreak: Math.max(p.stats.bestStreak, streak || 0),
  };
  return setProfile({ stats });
}

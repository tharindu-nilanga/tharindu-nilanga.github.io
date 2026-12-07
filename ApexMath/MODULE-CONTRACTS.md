# ApexMath — Module Contracts

**This file is the interface truth.** Every build session reads it before writing code. If a session's memory of the conversation is gone, this file is what keeps the modules connectable.

Rules:
1. **No module may import from a module not listed here.** No ad-hoc helpers between files.
2. **Signatures are fixed.** If a signature must change, change it here first, then everywhere.
3. **No `Math.max(0, …)` outside `displayScore()`** in `shared/scoring.js`.
4. Pure logic (`shared/*`) has no DOM, no `window`, no `fetch`. It must run under `node --test`.

---

## Runtime shape

```
index.html
 └── js/app.js          bootstraps, owns screen state + the single keydown handler
      ├── js/bank.js         loads + validates + picks questions
      ├── js/drills.js       solo drill flow, uses feedback.js
      ├── js/duel.js         lockstep state machine (host | guest | bot)
      │    ├── js/net.js         transport (PeerJS). duel.js never imports it directly
      │    └── js/ghostBot.js    local opponent, same message path
      ├── js/feedback.js     distractor autopsy renderer
      ├── js/ui.js           render helpers
      ├── js/momentum.js     which callout a round earned (pure, renders nothing)
      ├── js/audio.js        Web Audio, muted by default
      └── js/storage.js      localStorage, versioned
shared/   balance.js  scoring.js  seed.js  errorKinds.js  milestones.js
```

`duel.js` receives an injected `send(msg)` callback and exposes `handleMessage(msg)`. **`net.js` and `ghostBot.js` both satisfy that same injection** — that is the whole point of the split, and it is why the transport can be written in a completely separate session.

---

## `shared/balance.js`

```js
export const BALANCE = {
  speedBonusMaxPct: 0.20,
  wrongPenaltyFactor: 1.0,
  streakMultipliers: [1.0, 1.2, 1.5, 2.0],
  scoreFloor: 0,              // display only; raw score unbounded
  minResponseMs: 300,
  questionCounts: [5, 8, 10],
  elo: { start: 1000, k: 24, kPlacement: 40, placementGames: 10 },
  reconnectGraceMs: 20000,
};

export const LEVELS = {
  1: { basePoints: 150, timeLimitMs: 90000,  speedBonusMax: 30, wrongPenalty: 150 },
  2: { basePoints: 180, timeLimitMs: 120000, speedBonusMax: 36, wrongPenalty: 180 },
  3: { basePoints: 210, timeLimitMs: 150000, speedBonusMax: 42, wrongPenalty: 210 },
  4: { basePoints: 240, timeLimitMs: 165000, speedBonusMax: 48, wrongPenalty: 240 },
  5: { basePoints: 300, timeLimitMs: 180000, speedBonusMax: 60, wrongPenalty: 300 },
};
```

## `shared/scoring.js` — pure, no DOM

```js
speedBonus(basePoints, timeLeftMs, timeLimitMs) -> int      // 0..round(base*0.20), 0 if untimed
streakMultiplier(streak, balance=BALANCE) -> number          // index-capped
questionScore({basePoints, timeLeftMs, timeLimitMs, streak, correct}) -> int   // SIGNED
nextStreak(streak, correct) -> int                           // correct ? streak+1 : 0
displayScore(raw) -> int                                     // Math.max(0, raw)  ← ONLY occurrence
eloDelta(ratingA, ratingB, winner, gamesPlayedA, gamesPlayedB) -> {aB, bB}
resolveWinner({scoreA, accA, timeA}, {scoreB, accB, timeB}) -> {winner:'a'|'b'|'draw', tieBreak:'score'|'accuracy'|'time'|'draw'}
```

## `shared/seed.js`

```js
mulberry32(seed:int) -> () => float in [0,1)
seedFromCode(code:string) -> int          // 6 chars, ambiguity-free alphabet (no I/L/O)
codeFromSeed(seed:int) -> string
shuffleSeeded(arr:any[], rng) -> any[]    // new array, Fisher–Yates
encodeReplay({seed, picks, scores}) -> string    // URL-fragment safe
decodeReplay(str) -> object|null
```

## `shared/errorKinds.js`

```js
export const ERROR_KINDS = { 'sign-flip': '…', 'quadrant-miss': '…', 'double-angle': '…',
  'reciprocal': '…', 'factor-two': '…', 'complement': '…', 'degree-radian': '…',
  'half-angle': '…', 'arithmetic': '…', 'unknown': '…' };
export function autopsyText(kind, note) -> string   // never returns "undefined"
```

## `js/bank.js`

```js
loadLevel(level:int) -> Promise<Question[]>   // fetch ./data/trig/level-N-*.json, cached
pickQuestions({level, count, seed}) -> Question[]    // seeded, no repeats, answers stripped? NO — full record
validateRecord(q) -> void | throws Error naming q.id
```

## `js/feedback.js`

```js
renderAutopsy(question, pickedIndex) -> HTMLElement
```

## `js/duel.js`

```js
createDuel({ role:'host'|'guest'|'bot', config:{level, count}, seed, send(msg), onUpdate(state) })
  -> { handleMessage(msg), select(optionIndex), commit(optionIndex), start(), tick(now), destroy(), getState() }

// select() highlights an option and is fully reversible; commit() locks it.
// state.selected is the highlight, state.myPick is the lock (§7.2 of DESIGN.md).
```

`state` shape (the only thing `ui.js` may read):

```js
{
  phase: 'idle'|'countdown'|'open'|'locked'|'resolved'|'ended',
  roundIndex, totalRounds,
  question,                       // {prompt, options[]} — never correctIndex before resolve
  myPick: int|null,             // committed
  selected: int|null,           // highlighted, reversible until commit
  opponent: 'working'|'locked'|'out_of_time',   // coarse. no timestamp, no correctness
  raw: {me, them}, display: {me, them},
  lastResult: null | {correctIndex, myVerdict, theirVerdict, explanation, autopsies, deltas, resolveAt, reason},
  winner, tieBreak
}
```

## `js/net.js`

```js
createNet({ onMessage, onStateChange }) -> { createRoom(code), joinRoom(code), send(msg), close() }
// onStateChange: 'connecting'|'open'|'degraded'|'closed'
// owns: PeerJS, TURN fallback, 12s ICE timeout, 20s reconnect grace, manual signaling
```

## `shared/milestones.js` — pure, no DOM

```js
MILESTONES            // [{ id, name, blurb, tier, test(run) }]
evaluateMilestones(run, earnedStore) -> string[]   // ids to award now
applyAwards(store, ids, nowIso) -> store           // never mutates
earnedList(store) -> [{ ...milestone, count, firstAt }]
milestoneById(id) -> milestone | null
```

`run` = `{ mode, level, attempts, correct, streakMax, outcome, margin, maxDeficit, clutchHits,
fastestSolveMs, timeLimitMs, opponent, dailyStreak, firstEverCorrect }`.
A milestone whose `test` throws is skipped, never fatal.

## `js/momentum.js` — pure, renders nothing

```js
selectCallout(ctx) -> { id, copy, tone, blurb } | null
deltaLabel(lead) -> string        // "tied — no lead" | "+180 ahead" | "-95 behind"
CALLOUT_MS = 600
CALLOUTS                          // the copy table, one place to tune the voice
```

`ctx` = `{ prevLead, lead, prevMult, mult, correct, timeLeftMs, timeLimitMs, isFinalRound,
margin, maxDeficit, cleanSweep }`. Priority is table order: comeback > clean-sweep > clutch >
photo-finish > lead-taken > lead-lost > streak > broken. **Called only from the
`round_result` handler** — a callout is a consequence of resolution, never a channel.

## `js/ghostBot.js`

```js
createBot({ profile:'steady'|'sharp'|'brutal', question, timeLimitMs, seed, onCommit })
  -> { schedule(), cancel() }        // onCommit(optionIndex) fires on a human timing curve
```

## `js/storage.js`

```js
getProfile() -> {name, rating, gamesPlayed, stats, schemaVersion}
setProfile(patch) -> void
resetProfile() -> void          // wipes on schemaVersion mismatch instead of throwing
```

## `js/audio.js`

```js
play(name:'select'|'commit'|'correct'|'wrong'|'tick') -> void
toggleMute() -> boolean
```

---

## Messages between peers (host ↔ guest)

| type | dir | payload |
|---|---|---|
| `hello` | both | `{name, rating, version}` |
| `round_locked` note | — | the referee also receives `optionIndex`; the public state never does before resolution |
| `ready` | both→host | `{ready}` |
| `round_start` | host→guest | `{roundIndex, prompt, options[], timeLimitMs, startsAt}` |
| `round_locked` | both→host, host→both | `{roundIndex, playerId, optionIndex}` — the referee needs the option to score it; it never reaches the public state or the other player's UI before resolution |
| `round_result` | host→both | `{roundIndex, resolveAt, reason, correctIndex, myVerdict, theirVerdict, scores, deltas, explanation, autopsies}` |
| `match_end` | host→both | `{winner, scores, accuracy, newRatings, tieBreakUsed, keyReveal, keyHash}` |

`resolveAt` is authoritative for rendering. Clients buffer and render at that instant, never on arrival.

---

## Question record (`data/trig/*.json`)

```json
{ "id", "schemaVersion": 2, "topic", "level", "subtopic", "prompt", "options": [4],
  "correctIndex", "answerExpr", "distractors": {"1": {"kind", "note?"}},
  "timeTargetSec", "working": ["step", "step", "…"], "explanation", "sourceRef" }
```

`prompt` and `options` are KaTeX strings using `$...$` delimiters.
`working` is an array of derivation steps, one per line, and is what the UI renders (§19).
`explanation` is the plain-text fallback for tools that cannot render steps.
Every displayed fraction renders with `\displaystyle` — full size, never inline-shrunk.



> Status: v4. Static-first: everything runs from GitHub Pages with no server, no bill, no signup. Live duels are peer-to-peer. Wrong-answer feedback costs zero tokens because it is *derived*, not generated. Game feel (momentum, milestones, match report) is specified in §15–§18 and never touches scoring.

---

## 1. Intention, Vision & Constraints

### Intention & Vision

ApexMath turns serious math into a game you actually want to play. Instead of feeling like a dry classroom worksheet or slow exam prep, it brings the energy, momentum and bragging rights of a competitive arena to pencil-and-paper problem-solving — starting with trigonometry across five depth levels, and built to welcome harder subjects later without changing the core engine.

Competitors grab a pencil and a scratchpad, work through real multi-line problems on **physical paper**, and commit to a single answer under a clock. Train solo in **Drills** to sharpen streaks, beat personal records and crack tough subtopics — or step into **Duels** against a friend on the same question and the same clock, where live tug-of-war swings, streak surges, clutch late hits and comebacks make every step on paper count.

### Hard Constraints (these shape every decision below)

- **Free, forever.** Zero paid hosting, paid databases, paid APIs or credit cards. Hosted on **GitHub Pages** at `https://tharindu-nilanga.github.io/ApexMath/`.
- **Open source.** The repository — including the question bank and the answer key — is public.
- **Static hosting.** GitHub Pages serves static files only: no server-side runtime state, no WebSocket broker, no secret store.
- **No runtime LLM calls.** Every prompt, explanation and feedback line is authored offline or derived deterministically.

### Core Expectations (game feel + real depth)

- **Game-first excitement:** streaks, momentum swings, rank climbs and rivalries keep rounds lively without turning into noisy clutter (§15–§18).
- **Serious problem depth:** multi-line derivations, identities, equations, triangle laws, inverse compositions and analytical trig — never one-step unit-circle trivia.
- **Paper-friendly pacing:** 90–180s per question by level, so depth and careful scratchpad work drive the match rather than frantic button-mashing.
- **MCQ, one shot:** four options, one commit, no edits, no symbolic-parsing ambiguity.
- **Guessing must lose:** scoring rewards real reasoning and punishes blind 4-way guessing (§4).
- **Zero-token feedback:** wrong-answer autopsies teach from derived error patterns at zero runtime cost (§5).
- **Graceful connection handling:** live P2P duels when possible, clean fallbacks when networks get in the way (§2, §9).
- **Readable maths is not optional:** full-size fractions, one derivation per line (§19).

### Consequence of "public repo", stated plainly

The answer key lives in a file anyone can open. **Answer secrecy is impossible, and not worth buying a server to defend.** What *is* worth doing is making cheating **visible** rather than preventing it: a duel publishes a hash of its answer set at the start and reveals it at the end, so either player can verify the match afterwards (§6). Social integrity, zero infrastructure.

### The two hard problems, stated up front

1. **The question bank.** Five levels of verified multi-line problems is the real work; the engine is a weekend, the bank is weeks (§12).
2. **Integrity.** A public bank means the key is public; the only honest defence is provability, not secrecy (§6).

---

## 2. Modes

### Solo Drills
- Static, instant, works offline after first load. Filter by level and subtopic.
- End-of-set review: every question, step-by-step explanation, your pick vs the correct pick, and the distractor autopsy for what you actually chose.
- Affects stats and streaks. **Never rating.**

### Duels — Live (peer-to-peer)
- Create a room → **6-character code** (ambiguity-free alphabet, no I/L/O) → opponent joins → both READY → match runs over a WebRTC data channel.
- Both players see the identical question at the same instant with identical option ordering.
- Lockstep rounds (§3), live tug-of-war, momentum callouts, post-match breakdown, one-tap rematch.
- **Rating:** zero-sum Elo, exchanged at match start and written to each player's own localStorage (§6). **Single-band rooms only** — a mixed room is casual and unrated.

### Duels — Seeded Fallback (when P2P cannot connect)
- If WebRTC fails (hostile NAT, restrictive network), the room degrades to a **seeded replay link** instead of dying.
- The host's finished run is encoded in the URL fragment: seed, score, accuracy, time-sum, per-question picks.
- The friend opens the link, plays the same seed alone, and the client compares both runs locally and renders the same match report.
- Not a live tug-of-war, but free, unbreakable, and works on any network. This is the safety net, not the headline.

### Practice (Bot) Duels
- The duel engine running locally against a simulated opponent with a human-plausible timing curve.
- Profiles: **Steady** (55% accuracy, 1.1× time), **Sharp** (75%, 0.9×), **Brutal** (90%, 0.75×).
- No rating. Exists to test the pipeline and practise under pressure.

---

## 3. Duel Structure — Lockstep Rounds

1. Room created with a **level band** (1–5, or mixed) and **question count** (5 / 8 / 10). The room code is also the seed.
2. Both READY → 3-second countdown → Round 1 begins at an agreed host-stamped instant, corrected for measured clock offset.
3. Each round: one question, one per-level timer, both players racing the same clock.
4. **Submission:** `1`–`4` / `A`–`D` selects, `Enter` commits. Options lock. **Nothing is revealed — not your verdict, not theirs, not a score tick (§3.1).**
5. **Round resolves** when both submit *or* the timer expires. Then, simultaneously for both:
   - 2.5s verdict flash: correct option, your pick, and the distractor autopsy (§5).
   - Tug-of-war bar animates to the new score; the delta ticks.
6. Both advance to round N+1 together. A slow solver never falls behind on questions — only on score.

**Why lockstep:** it makes the tug-of-war honest, makes the per-question clock meaningful, removes "opponent is already on question 7" anxiety, and yields clean event logs for replays.

### 3.1 Mid-Round State — the early finisher

You commit at 0:38 on a 150s problem. They work until 1:52. That is **74 seconds of screen**, and it is the most leak-prone surface in the whole protocol. Three channels must be separated.

**Channel 1 — commit status. Shown live, coarse, no numbers.**

| Opponent strip state | Trigger | Rendered as |
|---|---|---|
| `working` | round live, not committed | pulsing dot, *"opponent working"* |
| `locked` | they committed | solid dot, *"opponent locked in"* — **no timestamp, no correctness, no option** |
| `out of time` | clock hit zero unanswered | *"opponent out of time"* |

Coarse on purpose. A locked-in dot is pressure, which is the point of a live duel; a stopwatch reading would tell you *how* fast they were and drag careful paper-solving toward guessing.

**Channel 2 — the early finisher's own screen.** The committed answer stays visible but muted, tagged `LOCKED` — *"your lock: −17/25"* — with the timer still running and *"locked at 0:38 · opponent still working"* beneath it. No colour coding, no green or crimson, **and no sound**: audio is the sneakier leak, because a commit chime that differs by outcome is heard even when nothing is drawn.

**Channel 3 — score. Frozen, absolutely.** No partial delta, no bar nudge, no accuracy counter movement until `round_result`. A score tick *is* a verdict channel, and it is the one most easily built by accident: the natural implementation updates the tug-of-war the moment the local player scores. Don't.

**Why the finisher's *own* verdict is withheld too.** It isn't a network leak — there's no channel to exploit — but it creates an asymmetric mental state: the fast player knows the round's stakes while the other is still working, and a face on a Discord call is a side channel. Uniform withholding is free.

**Simultaneity is a protocol requirement, not a UI nicety.** `round_result` carries a `resolveAt` host timestamp (clock-offset corrected); both clients buffer the message and schedule the flash for that instant. Render-on-arrival means the lower-latency player calls the result out loud a beat early.

**The one leak that can't be removed, so it gets documented.** Resolution fires the moment the second player commits, so `resolveAt − yourCommitTime` ≈ the opponent's solve time, visible to whoever finished first. It's symmetric and it feeds tie-breaker #3, so: never display a solve time mid-match — per-question times appear only in the post-match report. The alternative (run every round to the full clock) buys secrecy for minutes of dead air per match, which is a worse trade.

**Resolution reasons.** `both` (both committed, normal), `timeout` (one never committed — their answer is recorded wrong, their strip reads *"out of time"*, and the UI says that instead of "wrong"), `both_timeout` (both penalised, no autopsy — nobody picked anything).

**Timeout = wrong.** An unanswered question counts as an attempt, costs `-wrongPenalty`, and breaks the streak. This closes the "skip what you don't know to protect accuracy" exploit, which would otherwise hand the accuracy tie-breaker to anyone gaming it.

---

## 4. Scoring & Anti-Guess Rules

### The formula
```
correct:  questionScore = Math.round((basePoints + speedBonus) * streakMultiplier)
wrong:    questionScore = -wrongPenalty            // applied to raw score; display clamps at 0
speedBonus = Math.round(basePoints * 0.20 * (timeLeftMs / timeLimitMs))
```

- `basePoints` and `timeLimitMs` are per level (§11 `balance.js`).
- `speedBonus` capped at 20% of base, paid only on **correct** answers. In untimed drills it is `0`.
- `streakMultiplier` tracks the current correctness streak: `1.0 → 1.2 → 1.5 → 2.0` (cap).
- **Wrong penalty is node-scaled: `-1.0 × basePoints`.** One miss cancels one hit of the same weight. One line of UI copy: *"a miss costs you a hit."*

### Why the penalty is what it is
A flat `-40` against `base 200` made blind guessing *profitable*:

| Penalty model (base 200) | EV of a blind 4-way guess |
|---|---|
| `-40` (v1) | **+20 per question** |
| `-0.5 × base` | −26 |
| `-0.75 × base` | −66 |
| **`-1.0 × base` (adopted)** | **−105** |
| `-1.2 × base` | −136 |

At `-1.0 × base`, blind guessing is deeply negative while a real 50/50 between two plausible distractors is exactly **break-even** — the right feel: if you genuinely narrowed it to two, committing costs nothing in expectation.

### Anti-guess rules that matter more than the math
- **One submission per question.** Non-negotiable. Without it, clicking all four options *guarantees* the correct one, and no penalty factor saves you.
- **No answer changes.** `Enter` commits; no undo, no backspace, no re-open.
- **Options shuffled per match** (seeded by room code), identical order for both players. Prevents "it's always option B" learning.
- **Ignore sub-300ms submissions** as input noise (rejected, not scored as wrong).
- **Lockstep timers** keep both players on the same clock, so there is nothing to gain from timing games.

### Tug-of-War Bar
- Compact bar, `playerScore` vs `opponentScore`, marker positioned by score difference.
- Delta readout: `+180 ahead` / `TIED` / `-95 behind`, `tabular-nums`, emerald/crimson.
- **Momentum callouts:** *Lead Taken*, *Streak Surge*, *Clutch Hit* (correct in the final 15s), *Comeback Win*.
- **Two numbers, one truth.** *Raw score* is authoritative: penalties apply with no floor, and it decides the winner, the tie-breakers and the match report. *Display score* is `max(0, raw)` and exists only for the HUD and the bar. The floor is cosmetic — the penalty still bites.
- Accepted consequence: a player deep in the negative sees a stalled bar. The match report, the accuracy figure and the bar's saturated end tell the truth; nothing is hidden, just not shouted.

### Winning & Tie-Breakers (strict order)
1. **Highest total score**
2. **Higher accuracy** = `correct / attempts` (attempts includes timeouts)
3. **Lower total time on correct answers**
4. **Draw**

---

## 5. The Distractor Autopsy — "why your pick was wrong", for free

Worth getting right, and it costs **no tokens and almost no authoring**.

### The insight
You don't need prose per distractor. You need a **taxonomy of error kinds** — a small fixed set of the ways a student gets a trig answer wrong — plus a numeric classifier that labels each distractor at build time.

```js
// shared/errorKinds.js
export const ERROR_KINDS = {
  'sign-flip':     'You had the magnitude right but the sign wrong.',
  'quadrant-miss': 'Right formula, wrong quadrant sign.',
  'double-angle':  'The double-angle identity looks like it slipped.',
  'reciprocal':    'That is the reciprocal — tan and cot got swapped.',
  'factor-two':    'Off by a factor of two.',
  'complement':    'That is the complementary-angle value.',
  'degree-radian': 'Degrees and radians got mixed.',
  'half-angle':    'Looks like a half-angle identity leaked in.',
  'arithmetic':    'Right method, arithmetic slip.',
  'unknown':       'Not the value this expression lands on.',
};
```

### How a distractor gets labelled
`tools/verify_bank.py` already parses every option numerically to prove the key is correct. It compares each wrong option against the answer and infers the error kind:

| Numeric relationship to the answer | Classified as |
|---|---|
| `opt == -ans` (equal magnitude, opposite sign) | `sign-flip` |
| `opt == 2·ans` or `ans/2` | `factor-two` |
| `opt == 1/ans` | `reciprocal` |
| `opt == ans` shifted by a plausible constant (π-multiple slip) | `arithmetic` |
| unresolvable | `unknown`, flagged for one manual line |

The pipeline **writes `errorKinds` into the JSON itself**. Authoring cost: zero sentences. Runtime cost: a dictionary lookup.

### Where a classifier isn't enough
Some errors are contextual — "you used the QI cosine, but θ is in QII" can't be inferred from the number. For those, one short clause is allowed:

```json
"distractors": {
  "1": { "kind": "sign-flip" },
  "3": { "kind": "quadrant-miss", "note": "cos θ is negative in QII" }
}
```

`note` is optional, ≤ 8 words, and written during generation — an offline step you're doing anyway. Rendered as *kind sentence + em dash + note*. The UI never shows a bare "unknown": without a `note` it falls back to the generic line, so the feature degrades quietly instead of looking broken.

**Total bill: ~10 template sentences, a 20-line classifier, zero runtime cost.**

---

## 6. Rating, Tiers & Match Integrity

- **Zero-sum Elo**, `K = 24`, start `1000`. `expected = 1 / (1 + 10^((Rb − Ra)/400))`.
- **P2P handshake:** both clients exchange rating at match start, both compute the identical delta locally, each writes its own to localStorage. No account, no server, no divergence — provided both are honest. Documented limitation: a modified client can claim any rating. Nothing free can prevent that, and pretending otherwise is theatre.
- **Placement:** first 10 rated duels use `K = 40`.
- **Only single-band rooms are rated.** A mixed room (1-3-5) tests a different skill mix, so feeding it into one ladder would make the rating mean less than nothing. Mixed exists so friends can play a broader spread for fun; the UI labels it **Casual · unrated** before the first click.
- **Bot duels, seeded duels, and drills never move rating.**
- **Hash-commitment (the free integrity layer).** At match start the host sends `sha256(answerKeyJSON + roomCode)` and both clients display it. At match end the key is revealed and both verify. A mismatch voids the result and flags the match. This doesn't stop cheating — it makes cheating *provable*, which is all a public repo can ever offer, for about 15 lines of code.

| Tier | Rating |
|---|---|
| Initiate | 0 – 1099 |
| Apprentice | 1100 – 1249 |
| Solver | 1250 – 1399 |
| Tactician | 1400 – 1599 |
| Master | 1600 – 1799 |
| Apex Grandmaster | 1800+ |

---

## 7. UI Styles & UX Guidelines

> **Visual authority lives in `DESIGN.md`** (UI/UX Design System **v2 “Pencil & Graphite”**, which supersedes v1 entirely). This section only states the invariants the engine depends on: the three-channel rule, the maths typography floor, and the colour-doesn't-imply-correctness rule. Where the two documents disagree, §20 records which won.

- **Aesthetic:** dark-first, crisp 1px borders, generous spacing, high-contrast math. One accent (teal/cyan or emerald). Semantic: emerald = correct/positive, crimson = wrong/negative, amber = streak/clutch/high rank.
- **Math rendering:** KaTeX, **vendored** in `vendor/katex/` (MIT, so shipping it is fine) — works offline, no CDN uptime dependency. Prompts use `$...$`; options render as KaTeX (`-\dfrac{17}{25}` beats `-17/25`).
- **Typography:** `font-variant-numeric: tabular-nums` on timers, scores, deltas, accuracy.
- **Keyboard:** `1`–`4` / `A`–`D` select, `Enter`/`Space` commit, `M` mute, `Esc` menu. No keyboard path may un-commit a locked answer.
- **Timer:** slim progress bar plus `mm:ss`; amber < 30s, crimson < 10s, pulsing in the last 5.
- **Verdict flash:** correct option and your pick highlighted side by side, plus the autopsy line from §5.
- **Opponent strip:** a two-dot presence indicator (§3.1) — `working` / `locked` / `out of time`. Never a countdown, never a solve time, never a colour that implies correctness.
- **Audio:** Web Audio micro-feedback only (select, commit, correct, wrong, tick). Muted by default, instant mute.
- **Responsive:** phone-in-hand while solving on paper is the realistic posture. Big tappable option cards, bar above the fold, no hover-only affordances.
- **GitHub Pages gotcha:** every asset path is **relative** (`./js/app.js`), never root-absolute (`/js/app.js`), or the site 404s under the `/apexmath/` subpath.

---

## 8. Question Bank & Data Schema

### Layout (public, shipped to the browser)
```
data/trig/
├── level-1-foundations.json
├── level-2-identities.json
├── level-3-equations-compound.json
├── level-4-inverse-triangles.json
└── level-5-advanced-analysis.json
```
Current contents: **40 questions per level, 200 total**, generated by `tools/generate_bank.py` and verified end-to-end (four distinct options, key matches `answerExpr`, every distractor classified, `working.length >= 2`). Each level has 5–7 problem families, so the bank re-reads with variety rather than one template with different numbers.

The bank is public by design. A duel never *transmits* an answer — every client already holds the bank, and the referee is the host client — so nothing leaks that isn't already in the repo.

### Schema
```json
{
  "id": "trig-l3-0018",
  "schemaVersion": 2,
  "topic": "trigonometry",
  "level": 3,
  "subtopic": "double-angle-identities",
  "prompt": "Given $\\sin\\theta = \\frac{3}{5}$ with $\\theta$ in Quadrant II, find the exact value of $\\sin 2\\theta + \\cos 2\\theta$.",
  "options": ["-\\frac{17}{25}", "\\frac{31}{25}", "-\\frac{31}{25}", "\\frac{17}{25}"],
  "correctIndex": 0,
  "answerExpr": "-17/25",
  "distractors": {
    "1": { "kind": "sign-flip" },
    "2": { "kind": "arithmetic", "note": "sign flipped on both terms" },
    "3": { "kind": "quadrant-miss", "note": "cos θ is negative in QII" }
  },
  "timeTargetSec": 150,
  "working": [
    "$\\theta$ is in QII, so $\\cos\\theta = -\\frac{4}{5}$",
    "$\\sin 2\\theta = 2\\sin\\theta\\cos\\theta = 2\\left(\\frac{3}{5}\\right)\\left(-\\frac{4}{5}\\right) = -\\frac{24}{25}$",
    "$\\cos 2\\theta = \\cos^2\\theta - \\sin^2\\theta = \\frac{7}{25}$",
    "$\\sin 2\\theta + \\cos 2\\theta = -\\frac{24}{25} + \\frac{7}{25} = -\\frac{17}{25}$"
  ],
  "explanation": "In QII, cos θ = -4/5, so sin 2θ = -24/25, cos 2θ = 7/25, and the sum is -17/25.",
  "sourceRef": "author:bespoke-v1"
}
```

- `answerExpr` — normalized, machine-parseable ground truth for the QA script.
- `working` — **the display derivation**, one step per entry (§19). `explanation` is the plain-text fallback for tools and the autopsy that cannot fit steps.
- `distractors[].kind` — written by the classifier (§5); `note` is the only hand-written field and it's optional.
- `timeTargetSec` — feeds the speed-bonus curve; per-question drift from the level default allowed.
- `schemaVersion` — so migrations don't need a rewrite.

---

## 9. Architecture — Static Client + Optional P2P

```
GitHub Pages (static)              Browser A                    Browser B
─────────────────────              ─────────                    ─────────
index.html, js/, css/              engine                       engine
data/trig/*.json  ─── fetch ───►   referee (host)  ◄─── RTC ───►  guest
                                   localStorage                 localStorage
```

**No server anywhere in the runtime path.** One HTML entry point, ES modules, static JSON, localStorage. GitHub Pages is enough.

### The three connection paths, in order of preference
1. **Direct P2P over WebRTC.** The room code is the peer ID; each side opens a data channel. Messages are tiny (round start, answer index, score delta) — bandwidth is irrelevant, cost is zero.
2. **P2P via a free TURN relay.** For symmetric NAT, fall back to a public TURN relay (the Open Relay Project still provides one free of charge). Only the bytes that must be relayed get relayed; a math duel uses kilobytes.
3. **Seeded replay link.** If ICE fails entirely, the room says so and hands both players the §2 fallback. The duel still happens, just without realtime.

### Roles
- **Host = referee.** It selects questions from the seed, owns the round state machine, applies scoring, broadcasts results. The guest runs the identical pure functions and only checks them.
- **Both sides import the same `shared/scoring.js`.** One implementation, no drift, no "the host says I lost" arguments.
- **Clock sync:** `hello`/`welcome` exchange plus a ping-pong offset measurement; timers run on corrected time, so a 200ms edge isn't a scoring advantage.
- **Reconnect:** a dropped data channel pauses the round clock for 20s; past that, the disconnected player forfeits.

### Round messages

| Message | Direction | Payload | Notes |
|---|---|---|---|
| `ready` | both → host | `{ready}` | match starts when both true |
| `round_start` | host → guest | `{roundIndex, prompt, options[], timeLimitMs, startsAt}` | guest verifies seed independently |
| `round_locked` | both → host, host → both | `{roundIndex, playerId, optionIndex}` | **commit signal** — carries the option so the referee can score it, but no verdict. The UI never sees it before resolution |
| `round_result` | host → both | `{roundIndex, resolveAt, reason, correctIndex, answers{you,them}, scores, deltas, explanation, autopsies}` | buffered client-side, rendered at `resolveAt` |
| `match_end` | host → both | `{winner, scores, accuracy, newRatings, tieBreakUsed, keyReveal, keyHash}` | key revealed for hash verification |

`round_locked` is deliberately thin. It exists so the opponent strip can render `locked`, and for nothing else — the moment it grows a `correct` field, the whole mid-round design collapses.

### Signaling, and the one dependency
PeerJS's free public broker handles the SDP/ICE handshake — no signup, no key, no cost. It is a third-party service, so it gets an escape hatch: the room screen also supports **manual copy-paste signaling** (offer code → reply code), which needs nothing but a chat app. If the broker ever dies, the app keeps working.

### Local development
```bash
python3 -m http.server 8000     # or: npx serve
# http://localhost:8000
```
Documented in the README. There is no `file://` path — ES modules and `fetch` won't work from disk.

---

## 10. File Structure

```text
apexmath/
├── index.html
├── README.md
├── LICENSE                      # MIT
├── css/
│   ├── theme.css                # tokens, tabular-nums, rank colors
│   └── layout.css               # hub, MCQ cards, tug-of-war, animations
├── js/
│   ├── app.js                   # screen state + keyboard bindings
│   ├── bank.js                  # fetch + filter level JSON, seeded selection
│   ├── duel.js                  # lockstep round machine (host + guest roles)
│   ├── net.js                   # PeerJS wrapper, TURN fallback, reconnect, manual signaling
│   ├── feedback.js              # distractor autopsy renderer (§5)
│   ├── ghostBot.js              # simulated opponent timing/accuracy model
│   ├── drills.js                # drill flow + review screen
│   ├── audio.js                 # Web Audio micro-feedback
│   ├── storage.js               # localStorage profile (versioned keys)
│   └── ui.js                    # render helpers
├── shared/
│   ├── balance.js               # ALL tunable numbers, nothing else
│   ├── scoring.js               # pure scoring + Elo (host, guest, bot)
│   ├── errorKinds.js            # the taxonomy strings (§5)
│   └── seed.js                  # mulberry32 PRNG, room codes, replay links
├── data/trig/*.json             # public bank
├── vendor/katex/                # vendored, no CDN dependency
└── tools/
    ├── verify_bank.py           # sympy checks + error-kind classifier (§12)
    ├── dual_solve.py            # independent re-derivation pass (§12)
    └── validate.js              # schema lint + duplicate detection
```

---

## 11. Balance Constants (`shared/balance.js`)

Every tunable in one file. Tuning is a data change, not a code change.

| Level | `basePoints` | `timeLimitMs` | `speedBonusMax` | `wrongPenalty` |
|---|---|---|---|---|
| 1 — Foundations | 150 | 90s | 30 | −150 |
| 2 — Identities | 180 | 120s | 36 | −180 |
| 3 — Equations & Compound | 210 | 150s | 42 | −210 |
| 4 — Inverse & Triangles | 240 | 165s | 48 | −240 |
| 5 — Advanced Analysis | 300 | 180s | 60 | −300 |

```js
export const BALANCE = {
  speedBonusMaxPct: 0.20,      // of basePoints, linear decay over remaining time
  wrongPenaltyFactor: 1.0,     // × basePoints; 1.2 if 50/50 calls should sting
  streakMultipliers: [1.0, 1.2, 1.5, 2.0],
  scoreFloor: 0,               // display only — raw score is unbounded
  minResponseMs: 300,
  questionCounts: [5, 8, 10],
  elo: { start: 1000, k: 24, kPlacement: 40, placementGames: 10 },
  reconnectGraceMs: 20000,
};
```

---

## 12. Question QA Pipeline (the real work)

Generation is offline and cheap. **Verification is the work.** Three gates, all mandatory before a question ships:

1. **Structural (`tools/validate.js`)** — schema shape, unique `id`, unique `prompt` (exact + token-hash near-duplicate), exactly 4 options, `correctIndex` in range, `level` matches the file.
2. **Machine (`tools/verify_bank.py`)** — parse every option with sympy; require all four distinct and real; require `options[correctIndex] == answerExpr`; require every wrong option to be classified; **write `distractors[].kind` back into the JSON**. Catches typos, duplicate options and sign errors in the key, and produces the autopsy data as a side effect.
3. **Independent re-derivation (`tools/dual_solve.py`)** — a second pass re-solves the prompt *without seeing the options* and reports its own answer. A mismatch flags the question for human review. This is the gate that catches "the prompt is underspecified" and "the explanation is wrong but self-consistent" — neither of which a symbolic checker can see.

### 12.1 Authoring surface — the part that isn't arithmetic

Generation produces numbers. Two things make the output feel authored rather than extruded, and neither is arithmetic. Both are easy to skip and both are why most generated banks read like a spreadsheet.

**1. One TeX formatter, shared by everything.** `tools/format_tex.py` turns a sympy/Rational into a display string, and the generator, the verifier and the classifier all call *that* function — never their own string-building.

| Rule | Right | Wrong |
|---|---|---|
| Sign outside the fraction | `-\frac{239}{169}` | `\frac{-239}{169}` |
| Integers stay bare | `7` | `\frac{7}{1}` |
| Exact radicals, one canonical form | `\frac{\sqrt{3}}{2}`, `2\sqrt{3}` | `\sqrt{3}\cdot 2`, `0.866` |
| π stays symbolic | `\frac{\pi}{6}` | `0.5236` |
| Zero is zero | `0` | `\frac{0}{n}` |
| Sizing | `\dfrac` in prompts only | `\dfrac` inside option cards |

**2. Explanations are templated, not generated.** For levels 1–3 the generator already knows the method, so it fills a per-subtopic template:

```
double-angle:  cos θ = {cos} in Q{rom}  →  sin 2θ = 2·{sin}·{cos} = {s2}
               →  cos 2θ = {c2}  →  sum = {ans}
quadrant-miss: name the quadrant → state the sign → substitute
```

One template per subtopic, roughly 15 in total, reused with different numbers. The LLM is not needed for levels 1–3 at all.

Where an LLM still earns its place is levels 4–5, where the *construction* of the problem is the creative part and a shared template would make every question sound identical. There, generate prompt and explanation together and let `dual_solve.py` be the judge.

**3. The failure this prevents.** A bank can be arithmetically perfect and still feel dead: uniform `\frac{-x}{y}` formatting, three interchangeable sentences about "applying the identity". No verifier catches that. Budget one formatting pass at the end of Phase 2, and treat it as part of the phase, not polish.

In the field: log per-question correctness to localStorage and offer a **"flag this question"** button on the review screen that builds a prefilled GitHub issue URL. No backend needed — Issues *is* the bug tracker. Questions answered correctly >90% (dead weight) or <15% (bad key) get pruned on a schedule.

---

## 13. Phased Roadmap

| Phase | Scope | Effort |
|---|---|---|
| **0 — Live on Pages** | repo + MIT license, `index.html`, deployed to GitHub Pages, dev script | half a day |
| **1 — Playable drill** | one level bank (40 q), drill flow, KaTeX, keyboard, review screen, scoring fn, autopsy | a weekend |
| **2 — Bank + QA** | all 5 levels, three-gate pipeline green, filters + stats | 2–3 weeks of batch work |
| **3 — Duels** | seeded duel + replay link, bot practice, then P2P lockstep + tug-of-war | 3–4 days |
| **4 — Rating & polish** | Elo + tiers + hash-commit verify, rematch, mobile pass | 2 days |
| **5 — Game feel** | momentum callouts + score roll (§15), milestones engine (§16), match report (§17), gauntlet + ghost race + daily set (§18), maths typography pass (§19) | 2–3 days |

Ship Phase 0 today: an ugly page that is *deployed* beats a beautiful spec that isn't.

---

## 14. Deliberately Out of Scope (v1)

- **Servers, databases, accounts, OAuth, paid hosts** — the whole point of v3.
- **Runtime LLM calls** — nothing that costs money per player, ever.
- **Perks, streak shields, cosmetic economies** — milestones and rank are the reward; an unlock shop is a different game.
- **Typed / symbolic answer input** — decided against; format hell for no gain.
- **Ladders, queues, matchmaking, seasons** — room codes only. The daily set (§18) is the single exception: it is seeded by date, so it is global without a server.
- **Global leaderboards, accounts, cloud-synced badges** — milestones stay local; they are yours, not a competition.
- **Spectator mode, tournaments, leaderboards** — needs a backend to mean anything.
- **More than 2 players per match.**
- **Other subjects** — nothing gets built until trig is actually good.

---

## 15. Game Feel — momentum that pays off

The discipline is the game; the payoff is what makes you queue again. Nothing below touches scoring: every callout is *derived* from the same numbers, fires at resolution, and renders nothing the player couldn't have computed themselves.

### Callout rules (strict)

- **At resolution only.** Never mid-round — §3.1's three channels stay intact. A callout is a *consequence* of `round_result`, never a new information channel.
- **One per round.** Priority: `COMEBACK` > `CLEAN SWEEP` > `CLUTCH` > `LEAD TAKEN` > `STREAK`. Ties resolve by table order, not by delta size.
- **600ms.** In and out. It is punctuation, not a cutscene; the next round starts on schedule regardless.
- **Fixed strings in one table** (`js/momentum.js`), so the voice can be tuned in a single file without touching the engine.

| Event | Trigger | Copy | Payoff |
|---|---|---|---|
| Lead taken | sign of `me − them` flips positive | `LEAD TAKEN` | bar slams 2px, white pulse |
| Lead lost | flips negative | `THEY PULL AHEAD` | bar dips, crimson wash on the delta only |
| Streak surge | multiplier crosses 1.5× | `×1.5 — IN FLOW` | amber ring on the score |
| Streak broken | reset after ≥ 2 | `BROKEN` | 3px jolt on the bar |
| Clutch | correct with < 15s left | `CLUTCH` | white flash + tick |
| Comeback | leading at the end after ≥ 300 behind | `COMEBACK` | band under the bar |
| Photo finish | final margin < 50 | `BY A HAIR` | slow score roll |
| Clean sweep | every round correct | `CLEAN SWEEP` | 6 CSS specks, no canvas |

### Score motion

Scores **roll** to their new value over 400ms instead of jumping, so a delta reads as momentum rather than a database update. The roll begins at `resolveAt` with the reveal and never earlier. Numbers stay `tabular-nums` so widths don't jitter while rolling.

### Audio

One short cue per callout, same Web Audio kit, muted by default. `CLUTCH` sits a fifth above `LEAD TAKEN`; `BROKEN` is a single low thud. No music, no loops.

---

## 16. Progression — milestones that aren't a number

Elo answers "how good". It doesn't answer "what did you just do". Milestones fill that gap and cost nothing: pure functions over a match summary, stored in `localStorage`.

### Where they live

`shared/milestones.js` — a table of `{ id, name, blurb, tier, test(run) }`. `run` is the summary the duel/drill engine already produces. `evaluate(run, earnedIds)` returns the ids to award. No network, no timers, no hidden state.

### The first ten

| id | Name | Earned when |
|---|---|---|
| `first-blood` | First Blood | first correct answer, ever |
| `clean-sweep` | Clean Sweep | 5+ attempts, none wrong |
| `comeback-king` | Comeback King | win after trailing by 300+ |
| `clutch-solver` | Clutch Solver | 3 clutch hits in one match |
| `paper-finisher` | Paper Finisher | correct with under 10% of the clock left |
| `photo-finish` | Photo Finish | win by fewer than 50 points |
| `in-flow` | In Flow | reach the 2.0× streak cap |
| `unbroken` | Unbroken | 8 correct in a row in one drill |
| `bot-breaker` | Bot Breaker | beat the Brutal bot |
| `daily-habit` | Daily Habit | three daily challenges in a row |

### Storage

```js
profile.milestones = { 'clean-sweep': { count: 2, firstAt: '2026-12-08T…', lastAt: '…' } }
```

Idempotent: re-earning bumps `count`, nothing is ever revoked, and the whole store stays under ~2KB. Versioned with the rest of the profile so a schema bump wipes rather than throws.

### Where they show

One line on the match report (§17): name plus blurb. The full set lives behind the rating chip — a drawer, not a page. Unearned milestones show the blurb and nothing else: no progress bars, no percentages, no hint farming.

---

## 17. The Match Report

The post-match screen is where the story gets told. Everything is derived from the round log the engine already keeps — no extra tracking, no analytics.

```
FINAL          1,340 — 1,121            WIN
ACCURACY       78% (7/9) vs 67% (6/9)
BIGGEST SWING  round 6 · +470        ← largest single-round delta by either player
TURNING POINT  round 5 · lead changed 3 times
BEST STREAK    4 (×2.0)
CLOSEST CALL   round 8 · answered with 6s left
DECIDED ON     score
RATING         1,000 → 1,012 (+12)
EARNED         Comeback King
```

`turningPoint` is the last round where the sign of `me − them` flipped — the round you'd rewind to if you were telling someone about the match. One line, replayable in the retelling, no charts.

---

## 18. Drills: from worksheet to game

Solo play keeps the autopsy (that is the teaching) and gains four things that make it something you *choose*:

1. **Personal bests per level** — best accuracy, best streak, best average time, shown on the level card once earned. One line, three numbers, no progress bars.
2. **Gauntlet** — 10 questions, 45s each, working hidden until the end, pass at 7/10. One run, one score, no second chances inside it.
3. **Ghost race** — race your own best run. The replay format already encodes seed plus per-question times, so the ghost needs no new storage: your previous PB replays beside you as a second bar. Cheapest competitive pressure in the app, and it works alone at 3am.
4. **Daily set** — `seed = seedFromCode(YYYY-MM-DD)`. Everyone gets the same five questions, no server required, one scored attempt per day, streak counter in the profile. The only global thing a serverless app can offer, and it costs one line of seeding.

---

## 19. Maths Typography (non-negotiable)

The first build failed here: fractions rendered at inline size, four derivations crammed onto one line, and the reader had to squint at a caption pretending to be an equation.

- **`\displaystyle` wherever maths is displayed.** Fractions in prompts, options, autopsies and working render full size. Measured: inline 24px tall, displaystyle 32px.
- **Working is an array of steps**, one derivation per line: `working: ["…", "…", "…"]`. Never one long string. The first line states the given, the last states the answer, and no step performs two unrelated operations.
- **Type scale** — prompt 1.14em, options 1.2em, working 1.1em, all at `line-height: 2.2` so a fraction never collides with the line above it.
- **One equation per line.** If a derivation needs two, split it.
- **Nested fractions** use `\tfrac` on the inner one only, keeping the outer readable.
- **The generator emits steps, not prose.** `tools/generate_bank.py` writes `working[]`; `explanation` survives as the plain-text fallback for tooling.

Gate: every record has `working.length >= 2` and no step exceeds ~70 visible characters.

---

## 20. Locked Decisions

Settled. These are the numbers to build against; they live in `shared/balance.js` and nothing else.

| # | Decision | Value | Reasoning |
|---|---|---|---|
| 1 | `wrongPenaltyFactor` | **1.0** | "A miss costs a hit." A genuine 50/50 elimination stays break-even, 4-way blind guessing stays clearly negative (−105 EV at base 210), and a single arithmetic slip on step four of a multi-line derivation doesn't cost more than a clean solve. |
| 2 | Streak cap | **2.0** | Lockstep rounds put both players in front of the same delta swing, so a late streak *reading* as huge is the point. The miss still resets momentum hard (1221 → 1011 in the sample curve) without ending a well-played match. |
| 3 | Score floor | **0 on display, unbounded raw** | Negative numbers on the arena HUD are noise; losing the raw value loses tie-breaker signal and the match report's honesty. Track both, display one. |
| 4 | Level band | **Single by default, Mixed optional and unrated** | Single band keeps both players on matched depth and time budget, which is what makes the Elo mean anything. Mixed is a casual toggle for friends who want breadth. |

**Build rule that follows from #1 and #3:** the penalty is applied to the raw score *before* any clamp, and the winner is decided on raw. If `Math.max(0, …)` ever appears in a scoring function rather than in a render function, that's a bug.

---

## 21. Design System — Conflicts and Resolutions

`DESIGN.md` is the visual authority. Merging it with this spec surfaced eight conflicts; each is resolved here so no later pass re-litigates it.

| # | Conflict | Resolution |
|---|---|---|
| 1 | `DESIGN.md` §7.6/§8.7 show *"locked at 0:38"* on your own presence strip, but §8.8 of the same document says solve times appear **only** on the match report — and §3.1 here forbids solve times mid-match. The design contradicts itself. | **Hide the timestamp.** Midi-round copy is `locked · opponent still working`. The report keeps solve times. Integrity rule wins over a nice detail. |
| 2 | Room code: this spec and `seed.js` used **5 characters** from a 32-symbol alphabet that includes `L`; `DESIGN.md` §7.10 requires **6 characters** from a 31-symbol alphabet excluding `I`, `L`, `O`. | **6 characters, 31 symbols.** `seed.js` now encodes base-31 (`codeFromSeed` no longer bit-slices), and the contract documents it. |
| 3 | §7 keyboard says `1–4` select, `Enter` commit — but the built v1 committed on click, making every option a one-tap decision. | **Two-step commit.** Selection is reversible until `Enter`/`Lock in` (§7.2 of the design). `duel.select()` is the highlight, `duel.commit()` is the lock. |
| 4 | Tug-of-war scale: this spec sizes the marker by share of total score; `DESIGN.md` §7.5 wants `½ + Δ/(2·cap)` clamped to 4–96 %, with `cap = 3 × basePoints`. | **Design formula adopted.** While implementing it a real bug surfaced: the delta was computed from **raw** scores while the chips showed **display** (floored) scores, so a chip pair of `0 — 174` read "324 behind". Delta and marker now derive from display scores; the true raw value appears as a `raw −150` micro-label. |
| 5 | §7 allows one accent plus emerald/crimson/amber; the design adds `--bone` (warm chalk) for the opponent — five semantic colours. | **Accepted as-is.** Red/green for the two sides would imply right/wrong, which §3.1 forbids; chalk vs cyan is colour-blind safe and neutral. The "one accent" rule is amended to "one accent plus three verdicts and one neutral opponent". |
| 6 | The theme chosen last round (**Ink**) was true black `#000`; `DESIGN.md` §3.1 says "never pure black, never grey-neutral" → `#0A0E14`. | **Design wins.** Ink is retired; Night is blue-black. A **Paper** light theme ships alongside it (design §3.3), switchable in Settings and defaulting to `prefers-color-scheme`. |
| 7 | Momentum callout priority: §15 fixes `COMEBACK > CLEAN SWEEP > CLUTCH > LEAD TAKEN > STREAK`, but never orders `PHOTO FINISH` or `BROKEN`; the design's table implies a different order. | **Implemented order:** comeback → clean sweep → clutch → photo finish → lead taken → lead lost → streak → broken. `PHOTO FINISH` ranks above a mere lead change because it can only fire on the final round. |
| 8 | `DESIGN.md` §8.2 asks for a *Timed* toggle in drill setup; §2 of this spec says drills are untimed by default. | **Untimed only for now.** The toggle is not built; drills score at `1.0×` with `speedBonus = 0`. Recorded here so the gap is deliberate, not forgotten. |

### Gaps this merge did not close

- **Gauntlet and Ghost race** (§18) are specified and designed (§8.10) but not built — their tiles are present and disabled.
- **Match-report sparkline** (§8.8) and the **connection-ladder rungs** beyond direct/replay are unchanged from the simpler implementation.
- **Per-level rating** remains a single Elo; the design's rank badges render the tier, not a per-level ladder.

### Design system v2 — what changed on top of §21

| v1 decision | v2 | Note |
|---|---|---|
| Navy + cyan, chamfered cards | **Warm charcoal + paper cream + pencil yellow**, plain rounded rectangles | "No weird shapes, no blue." Chamfer, mask-path borders and the cyan accent are gone; `--pencil #FFC83D` is the only brand colour. |
| Opponent in `--bone` chalk | Opponent in **graphite grey** | Same reasoning (never implies right/wrong), warmer palette. |
| Home is a menu | Home is **your standing**: rank crest + XP bar, daily set with countdown, five-level staircase | Progression is visible before you play anything. |
| Ruled paper was a v1 note | **Built**: 32 px rules that the prompt's line-height lands on, plus a 1 px red margin rule | The rules now sit on the prompt element, not the card, or they drift out of alignment with the maths. |
| Verdict as colour blocks | Verdict as **pen marks**: a green circle around the right option drawn in 280 ms, a red strike through yours | `stroke-dashoffset` on a hand-drawn path; static under reduced motion. |
| Timer as a bar | Timer as a **pencil** that shortens, with a graphite tip riding the leading edge | Same colour thresholds for both players, so nothing leaks. |

Still not built from v2: mastery stamps (§8.3), first-run guide (§9.1), mastery map (§9.2), rivalry records (§8.4), gauntlet and ghost race (§7.8), match-report sparkline.

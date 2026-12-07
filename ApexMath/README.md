# ApexMath

A fast, minimalist competitive math platform. Solve multi-line problems on paper,
then commit to one answer under a clock. Trigonometry comes first.

**Design:** “Pencil & Graphite” — see `DESIGN.md` (v2).

**Status:** playable. Drills and head-to-head lockstep duels work, with 200 verified
questions across all five trigonometry levels (40 each).

## Run it

No install, no build step. Python is used only as a file server:

```bash
python3 -m http.server 8000
```

Then open <http://localhost:8000>. Opening `index.html` from disk (`file://`) will not
work — ES modules and `fetch` are blocked there.

## Test the scoring engine

Node 18+ only, no dependencies:

```bash
npm test          # or: node --test
```

The suite covers the penalty/EV maths, the streak curve, Elo symmetry, tie-break
order, seeded shuffling, and the duel state machine's mid-round leak rules.

## How it works

- **Static site.** No server, no database, no accounts. State lives in `localStorage`.
- **Duels are peer-to-peer.** Two browsers connect over WebRTC (PeerJS). The host
  client is the referee; the guest mirrors the same pure scoring functions.
  If the connection fails, the room degrades to a seeded replay link instead of dying.
- **One shot per question.** Options lock on commit. A miss costs exactly one hit,
  so blind guessing has negative expected value (−0.5 × base per question at level 3).
- **The answer key is public.** This repo is open source, so `correctIndex` is visible
  to anyone who looks. Duels publish a hash of the answer set at the start and reveal
  it at the end, which makes cheating provable rather than preventing it.
- **Every tunable** lives in `shared/balance.js`. Change a number there, nowhere else.

## Layout

```
index.html          entry point
css/                theme tokens + layout
js/                 app, bank, drills, duel, net, feedback, ui, audio, storage
shared/             balance, scoring, seed, errorKinds  (pure, node-testable)
data/trig/          200 questions, five levels, machine-verified
tools/              bank generator, TeX parser and verifier
tests/              node --test suites
vendor/             KaTeX and PeerJS, vendored (no CDN at runtime)
SPEC.md             the full architecture and build specification
MODULE-CONTRACTS.md the interface contract between modules
```

## Deploy

Push to the repo's default branch. This folder is served as a project site at
`https://<user>.github.io/<repo>/`, so **every path must stay relative** (`./js/app.js`,
never `/js/app.js`).

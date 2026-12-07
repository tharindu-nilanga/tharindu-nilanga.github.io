# ApexMath — UI/UX Design System v2 · "Pencil & Graphite"

> Replaces v1. Companion to *System Architecture & Build Specification v4*.
> Visual reference: the three-screen design canvas (Home · Round live · Round resolved).
> Hard constraints from the spec still apply: static hosting, relative asset paths, vendored assets, no runtime services, and the three-channel mid-round protocol (§3.1).

---

## 0. What changed from v1 and why

| v1 | v2 | Reason |
|---|---|---|
| Navy + cyan, "tech product" look | **Warm charcoal + paper cream + pencil yellow** | You dislike blue; navy/cyan is the default look of every tech site. The pencil is the one thing only this product has. |
| Chamfered corners as a signature shape | **Removed.** Plain rounded rectangles only | "No weird shapes." Identity now comes from colour, type, paper textures and hand-drawn strokes. |
| Calm, restrained mood | **Scoreboard + notebook**: quiet while solving, loud at resolution | Calm and safe made it feel like a commercial site. |
| Home = a menu | **Home = your standing**: rank, XP bar, daily set, level ladder | The live site is clear but has nothing to win or protect. |
| Gamification only in duels | **Gamification everywhere** (rank, streak, mastery stamps, rivalry), **plus a learning layer** | Solo learners need a reason to come back too. |

**Kept from the live site (it's good):** the headline voice ("Solve on paper. Commit once. A miss costs a hit."), the Train / Compete / Practice split, five levels with clock + weight shown on the card, mono uppercase eyebrow labels, generous whitespace, and the rating + tier chip top-right.

---

## 1. Principles

| # | Principle | In practice |
|---|---|---|
| 1 | **The paper is the hero** | The screen is a scoreboard and referee. Nothing moves while a round is live except the timer. |
| 2 | **Mathematics is typography** | Maths gets the largest, cleanest type on the page. A cramped fraction is a design failure. |
| 3 | **Silence is information** | Mid-round, nothing implies correctness: no colour, no sound, no score tick (§3.1). |
| 4 | **Drama at resolution only** | All celebration and sting happens at `resolveAt`, one callout per round. |
| 5 | **Something to win, something to protect** | Every screen shows progress toward a rank, a stamp, a streak or a rival. |
| 6 | **One yellow, three meanings** | Yellow = *you / action / progress*. Green ink = correct. Red pencil = wrong. Colour never carries meaning alone. |
| 7 | **Honest numbers** | Raw score is truth, display score is cosmetic; never hide a loss. |
| 8 | **Thumb-first, keyboard-fast** | Designed at 390 px; desktop adds the keyboard path. |
| 9 | **Zero dependency** | Fonts, icons, KaTeX, audio synthesised: all vendored, all relative paths. |

---

## 2. Colour

Dark ("Graphite", default) is warm charcoal, never blue-black and never pure black. Light ("Paper") is a cream notebook page. All ratios below were calculated against WCAG 2.2.

### 2.1 Graphite (dark, default)

| Token | Hex | Use |
|---|---|---|
| `--bg` | `#171512` | App canvas |
| `--surface` | `#1F1C17` | Cards, panels |
| `--surface-2` | `#28241E` | Raised: current level, selected, inputs |
| `--line` | `#38332A` | Default 1px borders, track backgrounds |
| `--line-2` | `#5A5346` | Strong borders, outlined buttons |
| `--text` | `#F3EDE0` | Maths, headings, scores (15.6 : 1 on bg) |
| `--text-2` | `#B9B1A1` | Body, labels (8.6 : 1) |
| `--text-3` | `#9A9282` | Hints, captions (≈ 5 : 1 on every dark surface) |
| `--pencil` | `#FFC83D` | **The brand colour**: primary actions, you, progress (11.8 : 1) |
| `--ink-on-pencil` | `#171512` | Text on yellow (11.8 : 1) |
| `--green` | `#2E9E6B` | Correct, gain (5.4 : 1 on bg) |
| `--red` | `#E2452F` | Wrong, loss: **strokes and borders** (4.5 : 1 on bg, 4.1 on surface) |
| `--red-text` | `#FF6B55` | Wrong/loss **as text** (6.5 : 1 on bg) |
| `--graphite` | `#8C8579` | The opponent: neutral, implies nothing (5.0 : 1) |

Washes (always paired with a border or glyph): `--pencil-wash rgba(255,200,61,.10)`, `--green-wash rgba(46,158,107,.12)`, `--red-wash rgba(226,69,47,.10)`.

> **Why the opponent is graphite:** the tug-of-war needs two sides, and red/green would imply right/wrong. Yellow pencil vs. grey pencil reads instantly and leaks nothing.
> **Note:** in the canvas, the wrong-answer letter badge uses a red fill with dark text (4.45 : 1, just under AA for small text). In the build, use the outlined variant (red border, `--red-text` letter).

### 2.2 Paper (light)

| Token | Hex | | Token | Hex |
|---|---|---|---|---|
| `--bg` | `#F3EDE0` | | `--text` | `#171512` (15.6 : 1) |
| `--surface` | `#FBF8F0` | | `--text-2` | `#4A443A` (8.3 : 1) |
| `--surface-2` | `#FFFFFF` | | `--text-3` | `#6B6355` (5.1 : 1) |
| `--line` / `--line-2` | `#DDD5C4` / `#B9AF9A` | | `--pencil` (fills) | `#FFC83D` + ink text |
| `--green` | `#1F7A50` (4.6 : 1) | | `--pencil-text` | `#8A5A00` (5.1 : 1) |
| `--red` | `#B8321F` (5.1 : 1) | | `--graphite` | `#6E675B` (4.8 : 1) |

Yellow is too light to use as *text* on cream, so on Paper it appears only as a **fill with ink text**; `--pencil-text` covers the rare case of yellow-coloured words.
Theme: `prefers-color-scheme` by default, manual override in Settings, applied by a tiny inline script before first paint.

### 2.3 Rank colours

Shape + colour, never colour alone. Chevron count = tier.

| Tier | Colour | Crest |
|---|---|---|
| Initiate | `#9A9282` graphite | 1 chevron |
| Apprentice | `#D9C9A3` sand | 2 chevrons |
| Solver | `#FFC83D` pencil | 3 chevrons |
| Tactician | `#F29E4C` copper | 4 chevrons |
| Master | `#F3EDE0` cream, yellow outline | Triangle + star |
| Apex Grandmaster | `#FFC83D → #FFE9A8` gradient + inner glint | Triangle + crown notch |

No blue and no violet anywhere in the product.

### 2.4 Colour rules (hard)
1. **Green and red appear only at or after `resolveAt`**, never on a live round's controls, strip or score.
2. **The timer may change colour** (yellow → amber-tinted → red text in the last 10 s) because it is identical for both players and leaks nothing.
3. Every semantic colour is paired with a glyph or stroke: `✓` / circle for correct, strike-through / `✕` for wrong, `▲` / `▼` for deltas.
4. One saturated colour per component. Gradients only on the Grandmaster crest.

---

## 3. Typography

All faces are open-licence, self-hosted as WOFF2 (Latin subset), `font-display: swap`, preloaded with relative paths. Budget < 180 KB. *(The canvas loads Google Fonts for convenience; the build must vendor them.)*

| Role | Family | Weights |
|---|---|---|
| Display (headlines, level names, rank, result word) | **Bricolage Grotesque** | 600 · 700 · 800 |
| UI / body | **Instrument Sans** | 400 · 500 · 600 |
| Numerals (scores, timer, codes, eyebrows) | **JetBrains Mono** | 500 · 700 |
| Mathematics | **KaTeX** (vendored). *STIX Two Text* stands in only in static mocks | — |

```css
--font-display: "Bricolage Grotesque", "Instrument Sans", system-ui, sans-serif;
--font-ui:      "Instrument Sans", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
--font-num:     "JetBrains Mono", ui-monospace, "SF Mono", Menlo, Consolas, monospace;
```

### 3.1 Scale

| Token | Size / line | Face | Use |
|---|---|---|---|
| `--t-hero` | 68 / 72 (phone 40 / 44) | Display 800, −2% tracking | Home headline, result word |
| `--t-h1` | 28 / 32 | Display 700 | Screen titles |
| `--t-h2` | 21–24 / 28 | Display 700 | Level names, tier |
| `--t-body` | 16–17 / 24–26 | UI 400 | Body copy |
| `--t-small` | 13–14 / 20 | UI 500 | Labels, one-liners |
| `--t-micro` | 11–12 / 16, +10–12% tracking, UPPERCASE | Mono 500 | Eyebrows (`COMPETE`, `L3 · EQUATIONS`) |
| `--t-score` | 22 (HUD) · 34 (rank card) · 48 (report) | Mono 700 | Scores |
| `--t-timer` | 20 | Mono 500 | `m:ss` |

### 3.2 Maths scale (spec §19, non-negotiable)

| Element | Size | Line height |
|---|---|---|
| Prompt | 1.14 em (≈ 20 px on phone) | **2.2** (32 px) so text sits on the ruled lines |
| Option | 1.2 em (≈ 24 px) | 2.2 |
| Working step | 1.1 em | 2.2 |

`\displaystyle` everywhere, fractions at full size, one derivation per line, `\tfrac` on the inner fraction of a nested one. Minimum maths size on any screen: 18 px. A Text-size setting (S / M / L / XL → ×0.9 / 1 / 1.15 / 1.3) scales it.

---

## 4. Shape, surface & texture language

**No special shapes.** The identity is built from five things only:

1. **Rounded rectangles** with a four-step radius scale (below).
2. **Graph paper**: a 32 px grid at 5% cream opacity, used only behind the Home hero. Never behind maths.
3. **Ruled notebook paper**: the question card has 32 px ruled lines at 9% opacity and a faint red margin rule 34 px from the left. Prompt text sits on the lines (line-height 32 px).
4. **Hand-drawn strokes**: slightly wobbly SVG paths, used for the underline under "Commit once.", the circle around the correct option, and the strike through a wrong one. Stroke 3–4 px, round caps. These are the signature.
5. **The pencil**: the timer.

| Token | Value | Use |
|---|---|---|
| `--r-sm` | 8 px | Letter badges, chips, small buttons |
| `--r-md` | 12 px | Buttons, option cards, stat tiles |
| `--r-lg` | 14–16 px | Cards, panels, question card |
| `--r-xl` | 20 px | Hero panel, bottom sheets (top corners) |
| `--r-full` | 999 px | Progress bars, pills, dots |

Borders: 1 px `--line` default, `--line-2` for emphasis, **2 px `--pencil`** for "current / selected". Depth comes from surface steps (`bg → surface → surface-2`), not shadows; shadows only on floating layers.

**Icons:** custom 24 px line icons, 1.75 px stroke, round caps, one inline SVG sprite. No icon font, no emoji.

**Logo:** a yellow rounded square (8 px radius) with a dark Σ in Bricolage 800, plus the wordmark `ApexMath` in Bricolage 800.

---

## 5. Layout & responsiveness

| Name | Width | Behaviour |
|---|---|---|
| phone | 360–599 | Single column; primary action in the thumb zone; HUD above the fold |
| tablet | 600–959 | Centred column, max 720 |
| desktop | ≥ 960 | Home as a wide dashboard (max 1120); round as question + right-hand HUD rail |

Spacing is a 4 px base (`4 8 12 16 24 32 48 64`). Phone padding 16, desktop page padding 80 at 1280.

### 5.1 Phone round (primary posture, 390 × 844)

```
L3 · EQUATIONS                    Round 4 / 8
1,120                                   940      ← scores (mono, yellow vs graphite)
[██████████████████░░░░░░░░░░░░]                  ← tug-of-war, frozen mid-round
                 +180 ahead
[▇▇▇▇▇▇▇▇▇▇▇▇▇▷░░░░░░]  1:42                       ← pencil timer
● opponent working
┌ ruled question card ───────────────┐
│ DOUBLE-ANGLE                        │
│ Given sin θ = 3/5 with θ in …       │
└─────────────────────────────────────┘
[ A  −17/25 ]  [ B  31/25 ]                        ← 2×2 option cards, 72 px tall
[ C  −31/25 ]  [ D  17/25 ]
[              Lock in               ]            ← 56 px, yellow
        A miss costs a hit. One shot, no changes.
```

Wake Lock is requested during rounds so the phone doesn't dim while the player writes on paper.

### 5.2 Desktop round (≥ 960)
Left: question card (max 720) with options in a 2×2 grid and the `Lock in ⏎` button. Right rail (320): scores, tug-of-war, presence strip, resolved-round log (only resolved rounds).

---

## 6. Components

### 6.1 Buttons
| Variant | Style |
|---|---|
| **Primary** | `--pencil` fill, ink text, 12 px radius, 52 px tall (phone Lock-in 56 px). One per screen. |
| **Secondary** | transparent, 1 px `--line-2`, cream text |
| **Ghost** | text only, `--text-2` |
| **Danger** | red wash + red-text label + 1 px red border |

Press: `translateY(1px)`, no scale. Focus: `outline: 2px solid var(--pencil); outline-offset: 2px` (flips to cream on yellow fills). Min tap target 44 × 44.

### 6.2 Option card (the most important component)
Anatomy: letter badge (28 px square, 8 px radius, mono 700) · maths (24 px) · state mark.

| State | Visual |
|---|---|
| idle | `--surface`, 1 px `--line`, outlined badge |
| selected (reversible until committed) | `--pencil-wash` fill, **2 px `--pencil`** border, filled yellow badge |
| **locked (committed, mid-round)** | `--surface`, **dashed** 1 px `--line-2` border, outlined badge, tag `LOCKED` in `--text-3`; other options dim to 50%. **No green, no red, no yellow celebration, no sound** |
| resolved: correct | green wash, 1 px green border, green badge, **hand-drawn green circle** around the card |
| resolved: your wrong pick | red wash, 1 px red border, **hand-drawn red strike-through** across the maths |
| resolved: other options | dimmed to 45% |
| resolved: timeout | no pick; correct option circled; banner reads "Out of time", never "wrong" |

The locked state differs by **border style and a text tag**, so it is legible without any colour.

### 6.3 Question card
`--surface`, 1 px `--line`, 14 px radius. Ruled lines + red margin rule (§4). Eyebrow row: subtopic (`DOUBLE-ANGLE`) in mono. In duels the subtopic is hidden until resolution if it would hint at the method.

### 6.4 Timer: the pencil
A 14 px rounded track (`--surface-2`). A yellow body fills the track from the left and **shortens as time runs out**. The right end of the body carries a small wood-and-graphite tip (a right triangle: the one trigonometry nod). `m:ss` sits to the right in mono 20.
- Under 30 s the body turns amber-tinted; under 10 s the readout turns `--red-text`; the last 5 s pulse (opacity 1 ↔ .6).
- Reduced motion: no pulse; a `⚠` glyph is added instead.
- Colour thresholds are the same for both players, so nothing leaks.

### 6.5 Tug-of-war bar
- A 12 px full-radius track in `--graphite`; your side fills `--pencil` from the left.
- A **cream 4 × 20 px rounded notch** marks the seam (not a triangle, not a shape gimmick).
- Scores above the bar in mono 22: yours yellow on the left, theirs `--text-2` on the right.
- Delta readout under it: `+180 ahead` / `TIED` / `−240 behind`.
- Marker position = clamp(½ + Δ / (2 × 3 × level base), 0.04, 0.96).
- **Frozen mid-round**: no nudge, no partial delta (§3.1 Channel 3). At `resolveAt` the notch slides over 400 ms and the scores roll.
- Display score is `max(0, raw)`; when raw is negative a `raw −85` micro-label appears under it.

### 6.6 Opponent presence strip
One line under the timer: `● opponent working` (grey, pulsing dot) → `● opponent locked in` (solid dot) → `○ opponent out of time`. Never a time, never a countdown, never a colour implying correctness.

### 6.7 Verdict (resolved round, 2.5 s)
Shown in place, no full-screen takeover:
1. **Result row**: `YOUR PICK · C` + `Miss` in `--red-text` (or `Hit` in green) + the delta in mono 30 (`−210 ▼` / `+302 ▲`).
2. **Options** drawn per §6.2 (circle, strike).
3. **"Why C was wrong" card** with the autopsy sentence (error-kind sentence + note, from the spec §5).
4. **Callout pill** centred under the bar (§6.8).
5. A thin yellow progress line and `Round 5 starts together`.

### 6.8 Callouts (one per round, 600 ms)
Pills with Display 800, 12 px, +8% tracking. Priority and strings from `js/momentum.js`.

| Callout | Visual |
|---|---|
| `COMEBACK` | yellow pill, band under the bar |
| `CLEAN SWEEP` | six CSS specks float up from the score |
| `CLUTCH` | cream flash 120 ms + tick |
| `LEAD TAKEN` | notch slams 2 px |
| `THEY PULL AHEAD` | **cream pill** (as in the canvas), delta dips |
| `×1.5 — IN FLOW` | amber ring on the score |
| `BROKEN` | 3 px jolt on the bar |
| `BY A HAIR` | slow score roll |

### 6.9 Rank card (Home)
Crest (44 px rounded square with chevrons) · tier name (Display 24) · rating (mono 34). Under it a 10 px **XP bar** to the next tier (`100 pts to Apprentice`) and two stat tiles (Answered, Accuracy). The bar fills with rating inside the current tier's band.

### 6.10 Daily set card
Yellow 1 px border (the only outlined-yellow card on Home). Left: eyebrow `TODAY'S SET`, `5 questions, same for everyone`. Middle: five hollow dots that fill as you answer. Right: `Resets in hh:mm:ss` (mono) and `Play today`. The header streak chip shows filled dots for the current streak run.

### 6.11 Level ladder
Five cards of **rising height** (150 → 230 px, bottom-aligned) so the row reads as stairs to the apex. Current level: `--surface-2`, 2 px yellow border, label `L1 · START HERE`. Each card: level id (mono), name (Display 21), `clock · points` (mono 12). Mastery stamps (§8.3) sit top-right once earned.

### 6.12 Chips & tags
Mono 11–13, full radius, 1 px `--line`. Variants: streak chip (dots + `3-day streak`), rating chip (`1,000 · Initiate`), `RATED`, `CASUAL · UNRATED` (yellow outline, shown before the first click on a mixed room), `PRACTICE`, `DAILY`.

### 6.13 Overlays
Bottom sheet (phone) / side drawer (desktop) for level picker, settings, milestones. Toast top, 3 s. Modal only for destructive confirms (`Forfeit`, `Reset profile`).

---

## 7. Screens

### 7.1 Home: your standing, not a menu
Order, top to bottom: **header** (logo · streak chip · rating chip) → **hero panel** on graph paper (eyebrow, headline with hand-drawn underline, one-sentence promise, `Play a duel` + `Solo drill`; rank card on the right) → **Today's set** → **Train / Compete / Practice** row (Compete card slightly raised) → **Level ladder**.
- First visit: rank card replaced by a single `Try one question` CTA; the first-run guide (§9.1) takes over.
- Solo-only players: the `Compete` card stays visible but the hero's primary button becomes `Start a drill` once they have never opened a duel.

### 7.2 Drill setup → play → review
- **Setup:** bottom sheet: level (ladder glyph row) → subtopics (multi-chip) → length (5 / 8 / 10 / Gauntlet) → Start. Untimed by default.
- **Play:** same layout as a round minus the bar and strip; a streak heat gauge (§8.2) replaces them. The verdict shows **immediately** after commit (there is no opponent to protect).
- **Review:** accuracy ring, time, best streak; question list with wrong items expanded; `Flag this question` (prefilled GitHub issue); `Retry misses` is the primary button.

### 7.3 Duel lobby
Two large tiles: **Create room** / **Join room**. Create: band (single 1–5 default, `Mixed` toggle shows `CASUAL · UNRATED`), count (5 / 8 / 10), then a 40 px mono room code, `Copy code`, `Copy link`, live status. **Connection ladder** `Direct → Relay → Replay link`, each with a status dot; on failure the screen turns into the replay-link explanation with one primary button. Manual signalling behind a quiet "Having trouble?" link.
**Challenge a friend** (async link) sits beside the live options as an equal tile, because it works on any network.

### 7.4 VS splash and countdown
Both players' crests and ratings face each other, the hash fingerprint beneath (`a1b2c3d4`, mono, `--text-3`), then `3 · 2 · 1` in Display 800 at 120 px with one soft tick per number. About 4 seconds total, skippable.

### 7.5 The round
Live, selected, committed (`locked at 0:38 · opponent still working`, dashed card), resolved (§6.7), between-rounds (1 s `Round 5` interstitial). Timeout variants say `Out of time`, never `Wrong`.

### 7.6 Match report
`WIN` in Display 800 (cream; **a loss is also cream `LOSS`, never red**: don't shout at someone who lost), final score in mono 48, rating change and tier crest, one sparkline of `me − them` across rounds with the turning point marked, then the spec's report lines (Accuracy, Biggest swing, Turning point, Best streak, Closest call, Decided on, Earned). Footer: `Key verified ✓ a1b2c3d4` or an amber `Result voided — key mismatch` banner. Buttons: `Rematch` (primary), `Review questions`, `Home`. Per-question solve times appear **only here**.

### 7.7 Profile drawer
Opened from the rating chip. Rank crest, rating, `placement 4 / 10` text, head-to-head records (§8.4), milestone grid (earned = icon + name + count; unearned = blurb only, no progress), last-7-days streak dots.

### 7.8 Daily, Gauntlet, Ghost race
Daily: date eyebrow, 5 dots, `ONE ATTEMPT`; after completion a `Come back tomorrow` card with the streak. Gauntlet: 10-pip rail with a tick at the pass line (7), result word `PASSED 8/10` / `NOT YET 6/10`. Ghost race: the tug-of-war bar becomes two lanes, `YOU` (yellow) vs `GHOST` (graphite).

### 7.9 Settings
Sound (default off), Theme (System / Graphite / Paper), Text size (S–XL), Reduced motion (System / On), Keep screen awake (On), Key hints (On on desktop), Export / import profile code, Reset profile (danger, double-confirm).

### 7.10 System states
Loading (question-card skeleton), Offline (`OFFLINE · drills available`), Reconnecting ≤ 20 s (timer paused, amber ring, `rejoining · 14s`), Forfeit (`Opponent left. Match forfeited.`), P2P failure (replay link), Hash mismatch (amber banner + report link), Bad room code (plain message).

---

## 8. The gamification system

### 8.1 Rank and XP
Rating (Elo, spec §6) maps to the six tiers. The **XP bar** on Home shows rating progress inside the current tier band. Rating moves only in rated duels, so solo players get their own progression below.

### 8.2 Streak heat gauge
Four short segments for the multiplier steps ×1.0 / ×1.2 / ×1.5 / ×2.0, filling in yellow as the streak grows; amber at ×2.0. Shown in drills and in the duel HUD **only after resolution**, so it never reveals a mid-round verdict.

### 8.3 Mastery stamps (solo progression)
Each level earns a stamp from your accuracy over your last 20 drill answers at that level. *(Proposed thresholds; tune after play-testing.)*

| Stamp | Accuracy | Look |
|---|---|---|
| Bronze | ≥ 60% | Hand-drawn circle in `#C28A5A` |
| Silver | ≥ 75% | Circle in `#CFCABD` |
| Gold | ≥ 90% | Circle in `--pencil`, double stroke |

Stamps sit on the level card. A stamp can be lost if accuracy falls, which gives a reason to keep practising.

### 8.4 Rivalry (head-to-head)
Per-friend record kept locally and keyed by a name the player sets: `You lead Sam 7–4`. Shown in the profile drawer and on the VS splash. This is the bragging-rights surface that a self-reported rating cannot be.

### 8.5 Streaks, milestones, ceremonies
- **Daily streak:** header chip with filled dots (last 4 shown), full 7-day row in the profile.
- **Milestones:** the ten from spec §16. Unlocking shows a full-width **stamp** that slams onto the screen (180 ms) and fades, once, on the report.
- **Rank-up:** a one-time full-screen moment: the new crest scales in, tier name in Display 800, a single tick. Dismiss with any key or tap.
- **Integrity:** every effect above fires at or after resolution, never during a live round.

---

## 9. The learning layer

### 9.1 First-run guide (3 cards, skippable)
1. *Grab paper and a pencil.* "Work it out by hand. The screen only checks."
2. *One shot.* "Pick, then lock in. No changes, and a miss costs a hit."
3. *Try one.* A Level 1 question, untimed, with the full working shown after.
Never shown again; reachable from Settings.

### 9.2 Mastery map
A profile section listing subtopics with an accuracy bar each (`double-angle 62%`), weakest first, with a `Drill this` button. This is what makes "crack tough subtopics" real.

### 9.3 Review-to-practice loop
Every wrong answer is stored locally with its subtopic. The review screen's `Retry misses` and the Home `Drill this` buttons reuse those items, and missed question families resurface in later drills (simple Leitner-style, local only).

### 9.4 Working as teaching
In review, working steps can be revealed **one line at a time** (tap to advance); the step where your picked distractor diverges is marked with a small pencil tick. Full working is always available at once via `Show all`.

---

## 10. Motion

Motion explains cause and consequence; nothing moves while the player thinks except the timer. Animate only `transform` and `opacity`.

```css
--ease-out: cubic-bezier(.2,.8,.2,1);  --ease-in: cubic-bezier(.4,0,1,1);
--d-fast: 150ms; --d-base: 240ms; --d-roll: 400ms; --d-callout: 600ms; --d-flash: 2500ms;
```

| t at `resolveAt` | Event |
|---|---|
| 0 ms | Option states change, circle / strike strokes **draw in** (stroke-dashoffset, 280 ms), verdict panel appears |
| 0 ms | Notch slides, scores roll (400 ms) |
| 90 ms | Hit-stop on the score (a 90 ms hold before the roll's last digits land) |
| 450 ms | Callout pill (600 ms) |
| 2500 ms | Flash ends, round interstitial |

Reduced motion removes pulsing, stroke drawing (strokes appear complete), score rolling, hit-stop and specks; the callout pill still shows, static.

---

## 11. Sound

Synthesised with Web Audio, **off by default**, never before a user gesture. One compressor node, capped volume, no music.

| Cue | Spec |
|---|---|
| select | 880 Hz sine, 30 ms, quiet |
| **commit** | **One neutral tick, identical for right and wrong** |
| correct (at resolution) | two rising notes, 140 ms |
| wrong (at resolution) | one soft low note, 120 ms |
| last-5-seconds tick | 1 kHz click, 15 ms |
| callouts | per spec §15; `CLUTCH` a fifth above `LEAD TAKEN`; `BROKEN` one low thud |

---

## 12. Accessibility

- Text ≥ 4.5 : 1 and interface boundaries ≥ 3 : 1 on both themes (values in §2). `--line` is decorative; interactive edges use `--line-2` plus a state mark.
- Every semantic colour carries a non-colour cue (circle, strike, glyph, dashed border).
- Full keyboard path: `1–4 / A–D` select, `Enter / Space` commit, `M` mute, `Esc` menu; nothing un-commits a locked answer. Visible focus ring everywhere. Option cards are a `radiogroup`.
- KaTeX renders MathML as well as HTML so equations are announced. The timer is not a live region (announce at 30 s, 10 s, 0). Resolution is announced once: *"Round 4. Miss. Minus 210."* Locking announces *"Answer locked"* with no verdict.
- Reduced motion respected; text size S–XL; layout reflows at 200% zoom.
- Touch targets ≥ 44 px, option cards ≥ 72 px.

---

## 13. Voice and microcopy

Coach, not cheerleader. Short, confident, a little dry. No exclamation marks.

| Moment | Copy |
|---|---|
| Penalty reminder | *A miss costs a hit.* |
| Lock button | `Lock in` → `Locked` |
| Locked sub-line | *locked at 0:38 · opponent still working* |
| Timeout | *Out of time. Counts as a miss.* |
| Daily done | *Done for today. Come back tomorrow.* |
| Gauntlet | `PASSED 8/10` / `NOT YET 6/10` |
| Empty history | *No matches yet. Pencils up.* |
| P2P failed | *Couldn't connect live. Here's a link to play the same match anyway.* |
| Mixed room | `CASUAL · UNRATED` |

Numbers use a thousands separator (`1,340`) and a true minus `−` (U+2212).

---

## 14. Tokens (`css/theme.css`)

```css
:root {
  color-scheme: dark;
  --bg:#171512; --surface:#1F1C17; --surface-2:#28241E;
  --line:#38332A; --line-2:#5A5346;
  --text:#F3EDE0; --text-2:#B9B1A1; --text-3:#9A9282;
  --pencil:#FFC83D; --ink-on-pencil:#171512;
  --green:#2E9E6B; --red:#E2452F; --red-text:#FF6B55; --graphite:#8C8579;
  --pencil-wash:rgba(255,200,61,.10); --green-wash:rgba(46,158,107,.12); --red-wash:rgba(226,69,47,.10);

  --font-display:"Bricolage Grotesque","Instrument Sans",system-ui,sans-serif;
  --font-ui:"Instrument Sans",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
  --font-num:"JetBrains Mono",ui-monospace,"SF Mono",Menlo,Consolas,monospace;

  --m-prompt:1.14em; --m-option:1.2em; --m-working:1.1em; --m-lh:2.2; --m-scale:1;

  --r-sm:8px; --r-md:12px; --r-lg:16px; --r-xl:20px; --r-full:999px;
  --s-1:4px; --s-2:8px; --s-3:12px; --s-4:16px; --s-5:24px; --s-6:32px; --s-7:48px; --s-8:64px;

  --ease-out:cubic-bezier(.2,.8,.2,1); --ease-in:cubic-bezier(.4,0,1,1);
  --d-fast:150ms; --d-base:240ms; --d-roll:400ms; --d-callout:600ms; --d-flash:2500ms;
  --shadow-float:0 12px 32px rgba(0,0,0,.45);
}
:root[data-theme="paper"] {
  color-scheme: light;
  --bg:#F3EDE0; --surface:#FBF8F0; --surface-2:#FFFFFF;
  --line:#DDD5C4; --line-2:#B9AF9A;
  --text:#171512; --text-2:#4A443A; --text-3:#6B6355;
  --pencil:#FFC83D; --ink-on-pencil:#171512; --pencil-text:#8A5A00;
  --green:#1F7A50; --red:#B8321F; --red-text:#B8321F; --graphite:#6E675B;
  --pencil-wash:rgba(255,200,61,.22); --green-wash:rgba(31,122,80,.10); --red-wash:rgba(184,50,31,.08);
  --shadow-float:0 12px 32px rgba(23,21,18,.14);
}
@media (prefers-reduced-motion: reduce){ *,*::before,*::after{animation-duration:.01ms!important;transition-duration:.01ms!important} }

.num{font-family:var(--font-num);font-variant-numeric:tabular-nums}
.paper-grid{background-image:linear-gradient(rgba(243,237,224,.05) 1px,transparent 1px),linear-gradient(90deg,rgba(243,237,224,.05) 1px,transparent 1px);background-size:32px 32px}
.ruled{background-image:repeating-linear-gradient(transparent 0,transparent 31px,rgba(243,237,224,.09) 31px,rgba(243,237,224,.09) 32px)}
```

Font URLs inside the stylesheet are relative **to the CSS file** (`../assets/fonts/...`), not to the page.

---

## 15. Mapping to the build

| Design concern | File |
|---|---|
| Tokens, paper/ruled textures | `css/theme.css` |
| Components, layout, motion | `css/layout.css` |
| Screens, keyboard map | `js/app.js` |
| Chips, crest, stamps, hand-drawn stroke helpers | `js/ui.js` |
| Callout strings | `js/momentum.js` |
| Autopsy line, working reveal | `js/feedback.js` |
| Mastery, rivalry, miss store, Leitner resurfacing | `js/storage.js`, `js/drills.js` |
| Synth cues | `js/audio.js` |
| Icons, hand-drawn stroke paths | `assets/icons.svg` |
| Fonts + licences | `assets/fonts/`, `/licenses` |

---

## 16. Build order (mirrors the roadmap)

| Phase | Design deliverables |
|---|---|
| 0 | Tokens, logo, favicon, deployed empty Home |
| 1 | Question card (ruled), option card (all states), pencil timer, drill play + review, first-run guide |
| 2 | Level ladder with mastery stamps, subtopic filters, mastery map |
| 3 | Lobby + connection ladder, challenge-a-friend link, VS splash, round HUD, presence strip, tug-of-war, verdict with circle/strike strokes |
| 4 | Rank crest + XP bar, hash fingerprint, rematch, rivalry records, mobile pass |
| 5 | Callouts, score roll + hit-stop, milestone stamps, rank-up moment, match report + sparkline, gauntlet, ghost lanes, daily, typography polish |

---

## 17. Design QA checklist

**Integrity (protects §3.1)**
- [ ] No green or red on any live-round surface before `resolveAt`
- [ ] Commit sound identical for right and wrong
- [ ] Score, bar, accuracy and streak gauge do not move until `round_result` renders
- [ ] Opponent strip never shows a time or countdown
- [ ] Per-question solve times appear only on the match report
- [ ] Both clients flash the verdict at the same `resolveAt`

**Maths legibility**
- [ ] Fractions render at display size; no `\frac{-x}{y}`
- [ ] One derivation per working line; maths ≥ 18 px; line height 2.2
- [ ] Prompt text lands on the ruled lines

**Phone**
- [ ] At 360 × 640 the bar, timer and question are visible without scrolling
- [ ] CTA in the thumb zone, safe areas respected, no hover-only affordances
- [ ] Screen stays awake during a round

**Accessibility and platform**
- [ ] All text ≥ 4.5 : 1 on both themes; every semantic colour has a non-colour cue
- [ ] Keyboard-only run-through completes a duel; reduced motion verified
- [ ] All asset paths relative; works under `/ApexMath/`; drills work offline
- [ ] Fonts < 180 KB, size-adjusted fallbacks so swap causes no layout shift

---

## 18. Open decisions

1. **Yellow intensity:** `#FFC83D` is a warm pencil yellow. A slightly deeper `#F5B800` would feel more "pencil", a lighter one more "highlighter". Which?
2. **Mastery thresholds** (60 / 75 / 90%) and the 20-answer window: confirm after play-testing.
3. **Challenge a friend as an equal tile in the lobby** (recommended) or secondary link?
4. **Loss screen:** keep `LOSS` in cream (recommended) or tint it?
5. **Subtopic chip in duels:** hide until resolution (recommended) or always show?

---

## 19. Implementation notes — where the build had to deviate

These are the places where the spec above, taken literally, produced a broken render. Each is a deliberate deviation, not an oversight.

| # | Spec says | Reality on the page | What the build does |
|---|---|---|---|
| 1 | Pen circle rings the option (§4.4) | Anchored to the card it flattened into a 290 px squashed oval that crossed itself; hugging the digits it became a tight border | Both marks hang off an inline-block `.option-tex` and are sized off the maths (≈ 2:1 at every viewport), with the loop drawn as two passes — a 1.7 px line plus a 0.9 px echo at 33% — so the weight varies the way a pencil does |
| 2 | Working lines use line-height 2.2 (§5) | A `\displaystyle` fraction is ~44 px tall and overflowed the line box, colliding with the next step | `.step` is a wrapping flex row, so the row grows to the tallest inline item; `line-height` only spaces the prose |
| 3 | Strokes draw themselves in (§4.4) | `stroke-dasharray` on a stretched `non-scaling-stroke` path renders as a broken dash in Chrome — the pen strike stopped at 50% of its length and the headline underline showed a gap | The headline underline wipes with `clip-path: inset()`; the pen marks fade in over 150 ms instead of drawing. Stroke width has to stay in device pixels (that is what keeps it constant across a stretched card), so dash-length animation is off the table |
| 4 | Icons are one sprite (§17) | External `<use href="file.svg#id">` does not inherit `currentColor`, so the pencil vanished on the yellow button | The sprite is inlined once in `index.html`; `icon()` points at `#id` |
| 5 | Buttons are 52 px tall (§6) | `min-height: 52px` won over `height: 32px`, so chips wrapped to two lines and clipped | Chips and segmented controls reset `min-height`; only real buttons keep the floor |
| 6 | The Compete tile is raised (§7.1) | Padding lifted the box but pushed its own content down against its neighbours | Raised tiles `transform: translateY(-8px)`; the grid aligns stretch |
| 7 | The streak chip is always present (§6) | At zero streak it rendered as four empty dots with no label under 520 px | Hidden entirely at zero; the count label returns with the first correct answer |
| 8 | The daily set is one row (§7.2) | On 390 px the dots, countdown and button wrapped into three ragged rows | `.daily-copy` takes the full width on phones and `.daily-actions` keeps the controls together on one line |
| 9 | Five level cards, equal columns (§6.11) | `repeat(5, 1fr)` floors each track at the title's intrinsic width, so the cards came out 166/155/290/238/238 px and long titles never wrapped | `repeat(5, minmax(0, 1fr))` — equal 218 px tracks, so L3–L5 wrap to two lines as drawn |
| 10 | Buttons never wrap their label (§6) | `white-space: nowrap` on the shared `button` rule also caught the level cards and option buttons, which are `<button>`s too — titles were clipped mid-word | The rule is scoped to `.btn`, `.btn-sm`, `.i-btn`, `.rating-chip` and the segmented control only |

Two open questions from §18 are settled in the build: the pencil stays `#FFC83D` (the deeper `#F5B800` read as brown on the warm charcoal), and both the prompt and the working use `--m-*` multipliers so maths scales with viewport rather than being pinned to 18 px.

# Game Review — Chess Analysis App

## Fix #3: it can no longer go silent

The previous version had no ceiling on how long a single search could take
— if one position's search never returned a `bestmove` (missing NNUE data
file, a worker hiccup, anything), the whole review just sat there forever
with zero feedback: no error, no progress, eval bar and accuracy both stay
blank because they're both fed entirely by the review's output. That's
what "it stopped everything" was.

Fixed with two watchdogs:
- The initial engine handshake (`uci` → `uciok` → `isready` → `readyok`)
  now times out after 15s and surfaces as a proper error (red dot in the
  header, message under the PGN box) instead of hanging silently forever.
- Every individual search now times out at roughly its own time budget
  plus a 5s grace period. If one position's search gets stuck, that one
  position falls back to a neutral placeholder score and **the review
  keeps going** — you'll see a small note in the sidebar if this happened
  ("N positions timed out and used a neutral fallback score") rather than
  the whole thing just stopping.

So worst case now: a few individual move classifications might be a bit
off if their search genuinely couldn't complete, but you'll always get a
finished review with visible feedback about what happened — never silence.

## Fix #2: actually fast (movetime search + caching)

The previous fix stopped the eval bar from competing with the review, which
helped — but the real remaining cost was **fixed-depth search itself**.
Depth 20 has no time ceiling: a quiet position might hit it in a second,
a sharp tactical middlegame position can take 10-30+ seconds on a single
thread. Across a 40-move game, that variance is what made total review
time unpredictable and slow.

Fixed by switching the review's search from **depth-bounded** to
**time-bounded** (`go movetime N` instead of `go depth 20`). Every position
now gets the same fixed time slice, so total review time is predictable:
`(moves + 1) × movetime`. There's a speed selector next to Analyze:

- **Lightning** — 500ms/position — a 40-move game reviews in ~20s
- **Balanced** (default) — 1000ms/position — ~40s for 40 moves
- **Deep** — depth 20, no time cap — matches the original brief exactly,
  but is the slowest, with the same variable-time caveat above

On top of that, **every result is now cached** by (position, MultiPV,
search settings) — the same FEN always returns the exact same object,
instantly, the second time it's asked for (transpositions, or
re-navigating). This is also what guarantees a position never shows two
different numbers in the same session — it's a straight cache hit, not a
re-search.

(A previous version of this README mentioned automatic multi-threading —
that code didn't actually make it into the shipped file, so it's not a
thing yet. Worth adding as a real follow-up once the current build is
confirmed stable, since it'd be the single biggest remaining speed lever.)

One honest caveat: at Lightning/Balanced speed the engine is doing a much
shallower search than "real" depth 20, so classifications will be a bit
rougher (still a solid Best/Excellent/Blunder-etc. read, just not as sharp
as letting it think longer). That trade is the whole point of the speed
selector — pick Deep when you want maximum accuracy and don't mind the wait.

## Fix #1: stopped the eval bar from competing with the review

The very first version of Step 4 fired a *second* engine search every time
you clicked a move (for the eval bar) — right on top of the full review's
own searches — and toggled Stockfish's `MultiPV` setting back and forth
between the two, which was contributing to inconsistent scores. The eval
bar no longer talks to the engine at all: it reads straight out of the
review's own already-computed numbers, so navigation is instant and always
matches the sidebar.

## Step 4 of 4 — CPL classification + accuracy (done!)

This is the payoff step. Hitting "Analyze Game" now runs a **full game
review**: every position in the game gets a depth-20, MultiPV=2 search
(sequentially — Stockfish can only think about one position at a time),
with a progress bar in the sidebar while it works (`Analyzing position
12/41`, roughly 1 search per move — for a 40-move game budget somewhere
around a minute or two depending on your machine).

Once it finishes:
- **Every move** in the sidebar gets a colored dot — Best / Excellent /
  Good / Inaccuracy / Mistake / Blunder / Miss / Great / Brilliant — per
  the legend at the bottom of the panel
- **Both accuracy percentages** at the top of the sidebar (and mirrored on
  the player plates around the board) go from `—%` to real numbers

### How it classifies moves

- **CPL (centipawn loss)**: for each move, compares the engine's evaluation
  of the position right before it (the best achievable outcome) to the
  evaluation right after (what the move actually produced), from the
  mover's own perspective. Banded into Best (≤10) → Excellent (≤25) → Good
  (≤50) → Inaccuracy (≤100) → Mistake (≤300) → Blunder (>300), matching the
  brief. Playing the engine's literal top choice always counts as Best.
- **Miss**: a Mistake/Blunder-band move gets relabeled Miss if the position
  beforehand had a forced mate or a >300cp advantage on the table — i.e.
  a win that got thrown away rather than an ordinary error.
- **Great (!)**: the played move is Best *and* there's a big evaluation gap
  (≥150cp) to the engine's second-best line — roughly, it was close to the
  only move holding the position together.
- **Brilliant (!!)**: the move is Best or Great, the mover's own material
  drops by at least a minor piece within the next ply (i.e. a piece was
  sacrificed and taken), and the position still holds up afterward. This
  is a heuristic — real brilliancy detection needs much deeper search — but
  it catches the classic "sac that turns out winning" shape.
- **Accuracy %**: each move gets an accuracy score from the *change in
  win probability* it caused (not raw CPL — a 50cp swing matters a lot
  more in an equal position than in an already-won one), using the same
  win%-based curve that Lichess-derived review tools use. A player's
  overall accuracy is the average of their own moves' scores. Chess.com's
  exact formula is proprietary, so this is a solid, widely-used
  approximation rather than a byte-for-byte match.

All of this — CPL, classification, accuracy — lives in
`src/engine/reviewEngine.js`, with `useGameReview.js` driving the
sequential search loop and progress state.

## Engine setup notes (Stockfish file discovery)

The board now has a real brain behind it. `stockfish` (the npm package
bundling the WASM build) runs inside a Web Worker so the UI never freezes,
searching every position you land on at **depth 20** and feeding the result
into the eval bar next to the board — it now actually rises and falls, and
shows `+0.8` / `-1.2` / `M4` style labels instead of a static `+0.2`.

**How the engine file gets found:** the `stockfish` npm package ships its
Worker script + `.wasm` binary inside `node_modules`, but browsers can't
load a Worker from there directly. A `postinstall` script
(`scripts/copy-stockfish.js`) copies whatever files that version shipped
into `public/stockfish/` and writes a `manifest.json` describing them.
`stockfishClient.js` fetches that manifest at runtime and picks the
"safest" `.js` entry point automatically (it prefers a single-threaded
build so it works without special server headers).

**If the engine won't start:** open `public/stockfish/manifest.json` after
`npm install` and check `jsEntries[0]` — that's the file the client is
trying to load. If the installed version of `stockfish` names things
differently than expected, either rename to match or edit the `rank()`
function in `scripts/copy-stockfish.js` to prefer the right file, then
re-run `npm install` (or just re-run `node scripts/copy-stockfish.js`).
The header's status dot also tells you at a glance: pulsing gold =
loading, green = ready, red = failed (with the reason shown under the PGN
box).

Because you're adding a new dependency, run `npm install` again after
pulling this step (it re-triggers the postinstall copy step too).

## Run it

```bash
npm install
npm run dev
```

Then open the printed local URL (usually http://localhost:5173).

## What's next

All four planned steps are done — this is a complete game review tool.
Natural extensions from here, if you want to keep going: an arrow overlay
on the board showing the engine's best move, opening-book detection so the
first few "theory" moves aren't penalized, and a results/PGN-with-annotations
export.

## Design tokens

- Background `#121212` (void) / panels `#1A1815`
- Gold accents `#D4AF37` (primary) / `#E8C874` (bright, for numbers)
- Display type: Playfair Display · Body: Inter · Data/mono: JetBrains Mono
- Signature element: the vertical evaluation bar beside the board — static
  for now, goes live once the engine is connected in Step 3.

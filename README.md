# Game Review — Chess Analysis App

## Step 3 of 4 — the Stockfish engine, live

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

- **Step 4**: the CPL-based move classifier (Best/Blunder/Brilliant/etc.)
  and the live accuracy percentages for both players, computed from the
  per-move evaluations the engine is now producing.

## Design tokens

- Background `#121212` (void) / panels `#1A1815`
- Gold accents `#D4AF37` (primary) / `#E8C874` (bright, for numbers)
- Display type: Playfair Display · Body: Inter · Data/mono: JetBrains Mono
- Signature element: the vertical evaluation bar beside the board — static
  for now, goes live once the engine is connected in Step 3.

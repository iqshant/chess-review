# Game Review — Chess Analysis App

## Step 2 of 4 — chess.js + react-chessboard

The board is now real. Paste a PGN (or click "Try a sample game") and hit
Analyze — `chess.js` parses it, `react-chessboard` renders each position,
and the sidebar shows the actual move list as a scoresheet. You can step
through the game by clicking any move, the nav buttons under the board, or
the arrow keys (←/→ step, ↑/↓ jump to start/end). Accuracy % and move
classification colors are still placeholders — those come alive in Step 4
once the engine (Step 3) is feeding in evaluations.

## Run it

```bash
npm install
npm run dev
```

Then open the printed local URL (usually http://localhost:5173).

## What's next

- **Step 3**: run the `stockfish` WASM engine in a Web Worker at depth 20,
  feeding it FENs and reading back evaluations.
- **Step 4**: the CPL-based move classifier (Best/Blunder/Brilliant/etc.)
  and the live accuracy percentages for both players.

## Design tokens

- Background `#121212` (void) / panels `#1A1815`
- Gold accents `#D4AF37` (primary) / `#E8C874` (bright, for numbers)
- Display type: Playfair Display · Body: Inter · Data/mono: JetBrains Mono
- Signature element: the vertical evaluation bar beside the board — static
  for now, goes live once the engine is connected in Step 3.

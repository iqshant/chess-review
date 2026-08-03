# Game Review — Chess Analysis App

## Step 1 of 4 — scaffold + UI shell

This step sets up the project and the full visual frame: dark/gold theme,
header, board stage (with a placeholder eval bar and checkerboard), the PGN
input panel, and the review sidebar with placeholder accuracy cards and a
move-classification legend. No chess logic or engine yet — that's Steps 2–3.

## Run it

```bash
npm install
npm run dev
```

Then open the printed local URL (usually http://localhost:5173).

## What's next

- **Step 2**: wire up `chess.js` + `react-chessboard` so the board renders
  real positions and steps through a pasted PGN.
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

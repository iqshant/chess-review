// The classifier compares "best achievable eval before the move" against
// "eval of the position the move actually produced" (both searched to the
// same depth), from the mover's own perspective — that difference is the
// centipawn loss (CPL) this whole review is built around.

const PIECE_VALUES = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

/** White material minus Black material, from the FEN's piece-placement field. */
export function materialBalance(fen) {
  const placement = fen.split(" ")[0];
  let balance = 0;
  for (const char of placement) {
    const lower = char.toLowerCase();
    if (!(lower in PIECE_VALUES)) continue;
    const value = PIECE_VALUES[lower];
    balance += char === lower ? -value : value;
  }
  return balance;
}

function materialForMover(fen, moverColor) {
  const balance = materialBalance(fen);
  return moverColor === "w" ? balance : -balance;
}

/**
 * Converts a {type:'cp'|'mate', value} evaluation into a single comparable
 * centipawn-ish number. Mate scores get pushed far outside normal cp range,
 * with faster mates scoring more extreme, so CPL math involving mates still
 * behaves sensibly (a blown mate-in-2 registers as a much bigger loss than
 * a blown mate-in-20).
 */
export function evalToCentipawns(evaluation) {
  if (!evaluation) return 0;
  if (evaluation.type === "mate") {
    const m = evaluation.value;
    if (m === 0) return 0;
    const magnitude = 100000 - Math.min(Math.abs(m), 50) * 100;
    return m > 0 ? magnitude : -magnitude;
  }
  return evaluation.value;
}

function perspectiveCp(evaluation, moverColor) {
  const cp = evalToCentipawns(evaluation);
  return moverColor === "w" ? cp : -cp;
}

/** chess.com's reverse-engineered accuracy curve: near-0 CPL ≈ 100%, decays smoothly. */
export function perMoveAccuracy(cpl) {
  const raw = 103.1668 * Math.exp(-0.04354 * cpl) - 3.1669;
  return Math.max(0, Math.min(100, raw));
}

/**
 * Classifies one played move.
 *
 * @param moverColor 'w' | 'b' — who played this move
 * @param evalBeforeWhite  best-line eval at the position before the move (White-perspective)
 * @param secondBeforeWhite  second-best-line eval at that same position, or null
 * @param evalAfterWhite  best-line eval of the position the move produced (White-perspective)
 * @param playedUci  the move actually played, e.g. "e2e4"
 * @param bestUciBefore  engine's top choice at the position before the move
 * @param fenBefore / fenAfterOwn / fenAfterReply  FENs used for material-sacrifice detection
 */
export function classifyMove({
  moverColor,
  evalBeforeWhite,
  secondBeforeWhite,
  evalAfterWhite,
  playedUci,
  bestUciBefore,
  fenBefore,
  fenAfterOwn,
  fenAfterReply,
}) {
  const moverBefore = perspectiveCp(evalBeforeWhite, moverColor);
  const moverAfter = perspectiveCp(evalAfterWhite, moverColor);
  const secondBeforeMover = secondBeforeWhite ? perspectiveCp(secondBeforeWhite, moverColor) : null;

  const cpl = Math.min(1000, Math.max(0, moverBefore - moverAfter));
  const matchesBest = Boolean(bestUciBefore) && playedUci === bestUciBefore;
  const gapToSecond = secondBeforeMover !== null ? moverBefore - secondBeforeMover : null;

  let classification;
  if (cpl <= 10) classification = "best";
  else if (cpl <= 25) classification = "excellent";
  else if (cpl <= 50) classification = "good";
  else if (cpl <= 100) classification = "inaccuracy";
  else if (cpl <= 300) classification = "mistake";
  else classification = "blunder";

  // Great: the engine's top pick, and clearly the only good option in the position.
  if (classification === "best" && matchesBest && gapToSecond !== null && gapToSecond >= 150) {
    classification = "great";
  }

  // Miss: a forced mate or overwhelming edge existed and this move let most of it go.
  if ((classification === "mistake" || classification === "blunder") && moverBefore >= 600 && moverAfter < moverBefore - 300) {
    classification = "miss";
  }

  // Brilliant: an at-or-near-best move that also hands over real material —
  // detected by checking material two plies out (after the opponent's reply)
  // against material right after this move, so simple recaptures don't count.
  if (["best", "excellent", "great"].includes(classification) && fenAfterReply) {
    const materialBefore = materialForMover(fenBefore, moverColor);
    const materialOwn = materialForMover(fenAfterOwn, moverColor);
    const materialAfterReply = materialForMover(fenAfterReply, moverColor);
    const isSacrifice = materialAfterReply <= materialOwn - 2 && materialAfterReply <= materialBefore - 1;
    if (isSacrifice && moverAfter >= -50) {
      classification = "brilliant";
    }
  }

  return { classification, cpl, moverBefore, moverAfter };
}

import { centipawnsToWhiteWinPercent } from "./stockfishClient.js";

const PIECE_VALUES = { p: 1, n: 3, b: 3, r: 5, q: 9 };

// Thresholds are centipawn-loss bands from the mover's own perspective,
// per the brief: Best ~0, Excellent/Good 20-50, Inaccuracy 50-100,
// Mistake 100-300, Blunder >300. Excellent/Good is split into two bands
// here so the sidebar can show a finer gradient — chess.com does the same.
const CPL_BANDS = [
  { max: 10, label: "best" },
  { max: 25, label: "excellent" },
  { max: 50, label: "good" },
  { max: 100, label: "inaccuracy" },
  { max: 300, label: "mistake" },
  { max: Infinity, label: "blunder" },
];

function materialCount(fen, color) {
  const boardPart = fen.split(" ")[0];
  let total = 0;
  for (const ch of boardPart) {
    const value = PIECE_VALUES[ch.toLowerCase()];
    if (!value) continue;
    const isWhite = ch === ch.toUpperCase();
    if ((color === "white") === isWhite) total += value;
  }
  return total;
}

/** Best line's cp/mate value, from White's perspective, collapsed to a single sortable number. */
function lineToSortableCp(line) {
  if (!line) return 0;
  if (line.type === "mate") {
    // Push mates far outside the normal cp range, keeping sign + "sooner is bigger".
    const magnitude = 10000 - Math.abs(line.value) * 10;
    return line.value > 0 ? magnitude : -magnitude;
  }
  return line.value;
}

function lineToWhiteWinPercent(line) {
  if (!line) return 50;
  if (line.type === "mate") {
    if (line.value === 0) return 50;
    return line.value > 0 ? 99.8 : 0.2;
  }
  return centipawnsToWhiteWinPercent(line.value);
}

/**
 * Chess.com's exact accuracy formula is proprietary; this is the widely-used
 * open approximation (win% drop -> accuracy via a fitted exponential curve),
 * same shape used by Lichess-derived review tools.
 */
function moveAccuracyFromWinPercents(winPercentBefore, winPercentAfter) {
  const drop = Math.max(0, winPercentBefore - winPercentAfter);
  const acc = 103.1668 * Math.exp(-0.04354 * drop) - 3.1669;
  return Math.min(100, Math.max(0, acc));
}

/**
 * Classifies one move given the (multi-line, White-perspective) engine
 * evaluation of the position immediately before and after it.
 */
function classifyMove({ move, moveIndex, fenBefore, fenAfter, fenTwoPliesLater, evalBefore, evalAfter }) {
  const mover = fenBefore.split(" ")[1] === "w" ? "white" : "black";

  const bestLine = evalBefore.lines[0];
  const secondLine = evalBefore.lines[1] ?? null;
  const resultLine = evalAfter.lines[0];

  const beforeCp = lineToSortableCp(bestLine);
  const afterCp = lineToSortableCp(resultLine);

  // Centipawn loss, always >= 0, from the perspective of whoever moved.
  let cpl = mover === "white" ? beforeCp - afterCp : afterCp - beforeCp;
  cpl = Math.max(0, cpl);

  const winBefore = mover === "white" ? lineToWhiteWinPercent(bestLine) : 100 - lineToWhiteWinPercent(bestLine);
  const winAfter = mover === "white" ? lineToWhiteWinPercent(resultLine) : 100 - lineToWhiteWinPercent(resultLine);
  const moveAccuracy = moveAccuracyFromWinPercents(winBefore, winAfter);

  const playedUci = `${move.from}${move.to}${move.promotion ?? ""}`;
  const playedIsEngineBest = bestLine?.bestMove === playedUci;

  // Was there a much bigger prize on the table before this move? (forced
  // mate for the mover, or a >300cp advantage) — used to tell a squandered
  // win ("Miss") apart from an ordinary mistake/blunder.
  const moverAdvantageBefore = mover === "white" ? beforeCp : -beforeCp;
  const hadMatingOrHugeAdvantage =
    (bestLine?.type === "mate" && Math.sign(bestLine.value) === (mover === "white" ? 1 : -1)) ||
    moverAdvantageBefore > 300;

  let classification = CPL_BANDS.find((b) => cpl <= b.max).label;
  if (playedIsEngineBest) classification = "best";

  if ((classification === "mistake" || classification === "blunder") && hadMatingOrHugeAdvantage) {
    classification = "miss";
  }

  // "Great" (!): the played move is the engine's best AND there's a large
  // gap to the second-best option — i.e. it was close to the only move
  // that kept the position from falling apart.
  if (classification === "best" && secondLine) {
    const secondCp = lineToSortableCp(secondLine);
    const bestForMover = mover === "white" ? beforeCp : -beforeCp;
    const secondForMover = mover === "white" ? secondCp : -secondCp;
    const swing = bestForMover - secondForMover;
    if (swing >= 150 && bestForMover > -50) {
      classification = "great";
    }
  }

  // "Brilliant" (!!): mover gives up material (a piece is left en prise and
  // taken within the next ply) but the position stays winning/holding for
  // them regardless — the classic sacrifice-for-advantage shape. This is a
  // heuristic (true brilliancy detection needs much deeper search), scoped
  // to moves that were already Best or Great.
  if (classification === "best" || classification === "great") {
    const materialBefore = materialCount(fenBefore, mover);
    const materialLater = materialCount(fenTwoPliesLater ?? fenAfter, mover);
    const gaveUpMaterial = materialBefore - materialLater >= 3;
    const stillHolding = mover === "white" ? afterCp > -50 : afterCp < 50;
    if (gaveUpMaterial && stillHolding && !move.captured) {
      classification = "brilliant";
    }
  }

  return {
    ...move,
    moveIndex,
    mover,
    classification,
    cpl: Math.round(cpl),
    moveAccuracy,
    evalBefore: bestLine,
    evalAfter: resultLine,
  };
}

function computeAccuracy(moveResults) {
  const byColor = { white: [], black: [] };
  moveResults.forEach((r) => byColor[r.mover].push(r.moveAccuracy));

  const avg = (arr) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : null);

  return {
    white: avg(byColor.white),
    black: avg(byColor.black),
  };
}

const START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

/**
 * Runs the full game review: evaluates every position in sequence (depth,
 * MultiPV=2), then classifies every move and rolls up per-player accuracy.
 * `evaluateFen` is expected to be useStockfish's evaluateFen(fen, depth, multiPv).
 */
export async function runGameReview({ moves, evaluateFen, newGame, searchOptions, onProgress, isCancelled }) {
  await newGame?.();

  const fens = [START_FEN, ...moves.map((m) => m.fenAfter)];
  const evals = [];
  let fallbackCount = 0;

  for (let i = 0; i < fens.length; i++) {
    if (isCancelled?.()) return null;

    let result;
    try {
      result = await evaluateFen(fens[i], { ...searchOptions, multiPv: 2 });
      if (!result) throw new Error("No result from engine");
    } catch (err) {
      // Don't let one bad position (timeout, worker hiccup) kill the whole
      // review — log it, use a neutral placeholder, and keep going. The
      // move built from this eval just won't be very meaningful, but the
      // rest of the game still gets a real review.
      console.warn(`Position ${i} failed to evaluate, using a neutral fallback:`, err);
      fallbackCount++;
      result = { bestMove: null, lines: [{ depth: 0, multipv: 1, type: "cp", value: 0, bestMove: null }] };
    }

    evals.push(result);
    onProgress?.({ done: i + 1, total: fens.length });
  }

  const moveResults = moves.map((move, i) =>
    classifyMove({
      move,
      moveIndex: i,
      fenBefore: fens[i],
      fenAfter: fens[i + 1],
      fenTwoPliesLater: fens[i + 2] ?? null,
      evalBefore: evals[i],
      evalAfter: evals[i + 1],
    })
  );

  return { moveResults, accuracy: computeAccuracy(moveResults), fallbackCount };
}

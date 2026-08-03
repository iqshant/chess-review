import { useCallback, useMemo, useState } from "react";
import { Chess } from "chess.js";

const START_FEN =
  "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

/**
 * Owns the parsed game: headers, a verbose move list (each move carrying the
 * FEN of the position right after it's played), and a cursor into that list.
 * currentIndex === -1 means "starting position, no moves played yet".
 *
 * Step 3 will attach an `eval` to each move here; Step 4 adds `classification`.
 */
export function useChessGame() {
  const [moves, setMoves] = useState([]);
  const [headers, setHeaders] = useState({});
  const [currentIndex, setCurrentIndex] = useState(-1);
  const [error, setError] = useState(null);

  const loadPgn = useCallback((pgnText) => {
    const trimmed = pgnText.trim();
    if (!trimmed) return;

    try {
      const parser = new Chess();
      parser.loadPgn(trimmed);

      const verbose = parser.history({ verbose: true });
      if (verbose.length === 0) {
        setError("That PGN didn't contain any moves.");
        return;
      }

      // Replay from scratch to capture the FEN after each individual move.
      const replay = new Chess();
      const withFen = verbose.map((move) => {
        replay.move({ from: move.from, to: move.to, promotion: move.promotion });
        return {
          ...move,
          fenAfter: replay.fen(),
          isCheck: replay.inCheck(),
          isMate: replay.isCheckmate(),
        };
      });

      setMoves(withFen);
      setHeaders(parser.header());
      setCurrentIndex(-1);
      setError(null);
    } catch (e) {
      setError("Couldn't parse that PGN — check the format and try again.");
    }
  }, []);

  const reset = useCallback(() => {
    setMoves([]);
    setHeaders({});
    setCurrentIndex(-1);
    setError(null);
  }, []);

  const goTo = useCallback(
    (index) => {
      const clamped = Math.max(-1, Math.min(index, moves.length - 1));
      setCurrentIndex(clamped);
    },
    [moves.length]
  );

  const first = useCallback(() => setCurrentIndex(-1), []);
  const last = useCallback(() => setCurrentIndex(moves.length - 1), [moves.length]);
  const next = useCallback(() => goTo(currentIndex + 1), [currentIndex, goTo]);
  const prev = useCallback(() => goTo(currentIndex - 1), [currentIndex, goTo]);

  const currentFen = useMemo(() => {
    if (currentIndex === -1 || !moves[currentIndex]) return START_FEN;
    return moves[currentIndex].fenAfter;
  }, [currentIndex, moves]);

  const currentMove = currentIndex === -1 ? null : moves[currentIndex];

  return {
    moves,
    headers,
    error,
    currentIndex,
    currentFen,
    currentMove,
    hasGame: moves.length > 0,
    loadPgn,
    reset,
    goTo,
    first,
    prev,
    next,
    last,
  };
}

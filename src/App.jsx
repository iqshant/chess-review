import { useEffect, useMemo, useRef } from "react";
import Header from "./components/Header.jsx";
import BoardStage from "./components/BoardStage.jsx";
import PGNInputPanel from "./components/PGNInputPanel.jsx";
import ReviewTimeline from "./components/ReviewTimeline.jsx";
import { useChessGame } from "./hooks/useChessGame.js";
import { useStockfish } from "./hooks/useStockfish.js";
import { useGameReview } from "./hooks/useGameReview.js";

export default function App() {
  const {
    moves,
    headers,
    error,
    currentIndex,
    currentFen,
    hasGame,
    loadPgn,
    goTo,
    first,
    prev,
    next,
    last,
  } = useChessGame();

  const { status: engineStatus, error: engineError, evaluateFen, newGame } = useStockfish();
  const gameReview = useGameReview(evaluateFen, newGame);
  const reviewedMovesRef = useRef(null);
  const pendingSearchOptionsRef = useRef({ movetime: 1000 });

  // Arrow-key stepping through the game, same as chess.com's review view.
  useEffect(() => {
    if (!hasGame) return;
    const handleKey = (e) => {
      if (e.key === "ArrowLeft") prev();
      if (e.key === "ArrowRight") next();
      if (e.key === "ArrowUp") first();
      if (e.key === "ArrowDown") last();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [hasGame, prev, next, first, last]);

  // Kick off the full game review (every position, MultiPV=2) once a game
  // is loaded and the engine is ready. Guarded so the same move list
  // doesn't get reviewed twice (e.g. React StrictMode's double effect run
  // in dev).
  useEffect(() => {
    if (engineStatus !== "ready" || !hasGame) return;
    if (reviewedMovesRef.current === moves) return;
    reviewedMovesRef.current = moves;
    gameReview.start(moves, pendingSearchOptionsRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [moves, engineStatus, hasGame]);

  const handleAnalyze = (pgnText, searchOptions) => {
    pendingSearchOptionsRef.current = searchOptions;
    gameReview.reset();
    reviewedMovesRef.current = null;
    loadPgn(pgnText);
  };

  // The eval bar is derived straight from the review's own numbers instead
  // of firing a fresh engine search on every click — it's instant, and (this
  // was the "different readings" bug) it's guaranteed to match what the
  // sidebar classifications are based on rather than a second, separately
  // configured search landing on a slightly different score for the same
  // position.
  const evaluation = useMemo(() => {
    const results = gameReview.review?.moveResults;
    if (!results) return null;
    if (currentIndex === -1) return results[0]?.evalBefore ?? null;
    return results[currentIndex]?.evalAfter ?? null;
  }, [gameReview.review, currentIndex]);

  const moveLabel = hasGame
    ? currentIndex === -1
      ? "Start"
      : `Move ${currentIndex + 1} / ${moves.length}`
    : "";

  const displayMoves = gameReview.review?.moveResults ?? moves;

  return (
    <div className="flex min-h-screen flex-col bg-void">
      <Header engineStatus={engineStatus} />

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-4 p-6 lg:flex-row">
        <div className="flex w-full flex-col gap-4 lg:max-w-[560px]">
          <BoardStage
            fen={currentFen}
            headers={headers}
            moveLabel={moveLabel}
            evaluation={evaluation}
            engineThinking={gameReview.reviewing}
            accuracy={gameReview.review?.accuracy}
            nav={{
              onFirst: first,
              onPrev: prev,
              onNext: next,
              onLast: last,
              canPrev: hasGame && currentIndex > -1,
              canNext: hasGame && currentIndex < moves.length - 1,
            }}
          />
          <PGNInputPanel onAnalyze={handleAnalyze} />
          {engineStatus === "error" && (
            <p className="hairline rounded-md bg-panel px-3 py-2 font-mono text-xs text-move-blunder">
              {engineError}
            </p>
          )}
        </div>

        <div className="flex w-full flex-1 lg:min-h-0">
          <ReviewTimeline
            moves={displayMoves}
            currentIndex={currentIndex}
            onSelect={goTo}
            error={error || gameReview.reviewError}
            accuracy={gameReview.review?.accuracy}
            reviewing={gameReview.reviewing}
            progress={gameReview.progress}
            fallbackCount={gameReview.review?.fallbackCount}
          />
        </div>
      </main>
    </div>
  );
}

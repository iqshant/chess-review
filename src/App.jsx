import { useEffect, useRef, useState } from "react";
import Header from "./components/Header.jsx";
import BoardStage from "./components/BoardStage.jsx";
import PGNInputPanel from "./components/PGNInputPanel.jsx";
import ReviewTimeline from "./components/ReviewTimeline.jsx";
import { useChessGame } from "./hooks/useChessGame.js";
import { useStockfish } from "./hooks/useStockfish.js";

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

  const { status: engineStatus, error: engineError, evaluateFen } = useStockfish();
  const [evaluation, setEvaluation] = useState(null);
  const [engineThinking, setEngineThinking] = useState(false);
  const requestIdRef = useRef(0);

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

  // Live-evaluate whichever position is currently on the board. A request
  // id guards against a slower, stale search overwriting a newer click.
  useEffect(() => {
    if (engineStatus !== "ready") return;

    const requestId = ++requestIdRef.current;
    setEngineThinking(true);

    evaluateFen(currentFen, 20)
      .then((result) => {
        if (requestIdRef.current === requestId) {
          setEvaluation(result);
          setEngineThinking(false);
        }
      })
      .catch((err) => {
        console.error("Evaluation failed:", err);
        if (requestIdRef.current === requestId) setEngineThinking(false);
      });
  }, [currentFen, engineStatus, evaluateFen]);

  const moveLabel = hasGame
    ? currentIndex === -1
      ? "Start"
      : `Move ${currentIndex + 1} / ${moves.length}`
    : "";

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
            engineThinking={engineThinking}
            nav={{
              onFirst: first,
              onPrev: prev,
              onNext: next,
              onLast: last,
              canPrev: hasGame && currentIndex > -1,
              canNext: hasGame && currentIndex < moves.length - 1,
            }}
          />
          <PGNInputPanel onAnalyze={loadPgn} />
          {engineStatus === "error" && (
            <p className="hairline rounded-md bg-panel px-3 py-2 font-mono text-xs text-move-blunder">
              {engineError}
            </p>
          )}
        </div>

        <div className="flex w-full flex-1 lg:min-h-0">
          <ReviewTimeline
            moves={moves}
            currentIndex={currentIndex}
            onSelect={goTo}
            error={error}
          />
        </div>
      </main>
    </div>
  );
}

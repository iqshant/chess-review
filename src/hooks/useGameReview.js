import { useCallback, useRef, useState } from "react";
import { runGameReview } from "../engine/reviewEngine.js";

export function useGameReview(evaluateFen, newGame) {
  const [reviewing, setReviewing] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [review, setReview] = useState(null);
  const [reviewError, setReviewError] = useState(null);
  const cancelRef = useRef(false);
  const runIdRef = useRef(0);

  const start = useCallback(
    async (moves, searchOptions = { movetime: 1000 }) => {
      if (!moves?.length) return;

      const runId = ++runIdRef.current;
      cancelRef.current = false;
      setReviewing(true);
      setReviewError(null);
      setReview(null);
      setProgress({ done: 0, total: moves.length + 1 });

      try {
        const result = await runGameReview({
          moves,
          evaluateFen,
          newGame,
          searchOptions,
          onProgress: setProgress,
          isCancelled: () => cancelRef.current || runIdRef.current !== runId,
        });
        if (runIdRef.current === runId && result) {
          setReview(result);
        }
      } catch (err) {
        console.error("Game review failed:", err);
        if (runIdRef.current === runId) {
          setReviewError("Analysis hit a snag partway through — try again.");
        }
      } finally {
        if (runIdRef.current === runId) setReviewing(false);
      }
    },
    [evaluateFen, newGame]
  );

  const cancel = useCallback(() => {
    cancelRef.current = true;
    setReviewing(false);
  }, []);

  const reset = useCallback(() => {
    cancelRef.current = true;
    runIdRef.current++;
    setReview(null);
    setReviewError(null);
    setReviewing(false);
    setProgress({ done: 0, total: 0 });
  }, []);

  return { reviewing, progress, review, reviewError, start, cancel, reset };
}

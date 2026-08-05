import { useCallback, useEffect, useRef, useState } from "react";
import { StockfishClient, toWhitePerspective } from "../engine/stockfishClient.js";

export function useStockfish() {
  const clientRef = useRef(null);
  const [status, setStatus] = useState("loading"); // 'loading' | 'ready' | 'error'
  const [error, setError] = useState(null);

  useEffect(() => {
    const client = new StockfishClient();
    clientRef.current = client;

    client
      .init()
      .then(() => setStatus("ready"))
      .catch((err) => {
        console.error("Stockfish failed to start:", err);
        setError(
          "Couldn't start the engine — check public/stockfish/manifest.json picked the right file (see README)."
        );
        setStatus("error");
      });

    return () => client.terminate();
  }, []);

  const evaluateFen = useCallback(async (fen, options = {}) => {
    if (!clientRef.current) return null;
    const raw = await clientRef.current.evaluate(fen, options);
    return toWhitePerspective(raw, fen);
  }, []);

  const newGame = useCallback(async () => {
    if (!clientRef.current) return;
    await clientRef.current.newGame();
  }, []);

  return { status, error, evaluateFen, newGame };
}

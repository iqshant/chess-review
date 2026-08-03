// Thin UCI wrapper around the Stockfish Worker. Everything here runs off
// the main thread — the Worker does the actual searching, this just sends
// commands and parses the text protocol Stockfish speaks back.

let cachedEntryPromise = null;

async function resolveEngineEntry() {
  if (cachedEntryPromise) return cachedEntryPromise;

  cachedEntryPromise = fetch("/stockfish/manifest.json")
    .then((res) => {
      if (!res.ok) throw new Error("manifest missing");
      return res.json();
    })
    .then((manifest) => {
      const entry = manifest.jsEntries?.[0];
      if (!entry) {
        throw new Error(
          "No usable Stockfish entry file found in public/stockfish/. Check manifest.json and, if needed, hardcode the filename in stockfishClient.js."
        );
      }
      return `/stockfish/${entry}`;
    });

  return cachedEntryPromise;
}

/**
 * Parses one line of Stockfish's UCI output that looks like:
 *   "info depth 20 seldepth 28 multipv 1 score cp 34 nodes 1834021 ... pv e2e4 e7e5"
 *   "info depth 18 ... score mate 3 ... pv ..."
 * Returns { depth, type: 'cp'|'mate', value, bestMove } or null if the line
 * doesn't carry a score.
 */
function parseInfoLine(line) {
  if (!line.startsWith("info") || !line.includes(" score ")) return null;

  const depthMatch = line.match(/\bdepth (\d+)/);
  const cpMatch = line.match(/\bscore cp (-?\d+)/);
  const mateMatch = line.match(/\bscore mate (-?\d+)/);
  const pvMatch = line.match(/\bpv (\S+)/);

  if (!depthMatch || (!cpMatch && !mateMatch)) return null;

  return {
    depth: Number(depthMatch[1]),
    type: mateMatch ? "mate" : "cp",
    value: Number(mateMatch ? mateMatch[1] : cpMatch[1]),
    bestMove: pvMatch ? pvMatch[1] : null,
  };
}

export class StockfishClient {
  constructor() {
    this.worker = null;
    this.ready = false;
    this.queue = Promise.resolve();
    this.readyPromise = null;
  }

  async init() {
    if (this.readyPromise) return this.readyPromise;

    this.readyPromise = (async () => {
      const entryUrl = await resolveEngineEntry();
      this.worker = new Worker(entryUrl);

      await new Promise((resolve, reject) => {
        const onMessage = (e) => {
          const line = typeof e.data === "string" ? e.data : "";
          if (line === "uciok") {
            this.worker.postMessage("isready");
          }
          if (line === "readyok") {
            this.worker.removeEventListener("message", onMessage);
            resolve();
          }
        };
        this.worker.addEventListener("message", onMessage);
        this.worker.addEventListener("error", (err) => reject(err));
        this.worker.postMessage("uci");
      });

      this.worker.postMessage("ucinewgame");
      this.ready = true;
    })();

    return this.readyPromise;
  }

  /**
   * Evaluates a single FEN at the given depth. Calls are queued — Stockfish
   * can only run one search at a time — so it's safe to fire these off in a
   * loop (Step 4 will do exactly that, once per move in the game).
   */
  evaluate(fen, depth = 20, { onProgress } = {}) {
    const run = async () => {
      await this.init();

      return new Promise((resolve, reject) => {
        let latest = null;

        const onMessage = (e) => {
          const line = typeof e.data === "string" ? e.data : "";

          const info = parseInfoLine(line);
          if (info) {
            latest = info;
            onProgress?.(info);
            return;
          }

          if (line.startsWith("bestmove")) {
            this.worker.removeEventListener("message", onMessage);
            const bestMove = line.split(" ")[1];
            if (!latest) {
              // No `info` line ever arrived (can happen in forced/very
              // short lines) — fall back to a neutral 0cp read.
              resolve({ depth, type: "cp", value: 0, bestMove });
            } else {
              resolve({ ...latest, bestMove: bestMove ?? latest.bestMove });
            }
          }
        };

        this.worker.addEventListener("message", onMessage);
        this.worker.addEventListener("error", (err) => reject(err), { once: true });
        this.worker.postMessage(`position fen ${fen}`);
        this.worker.postMessage(`go depth ${depth}`);
      });
    };

    // Chain onto the queue so searches never overlap.
    const result = this.queue.then(run);
    this.queue = result.catch(() => {}); // don't let one failure jam the queue
    return result;
  }

  stop() {
    this.worker?.postMessage("stop");
  }

  terminate() {
    this.worker?.terminate();
    this.worker = null;
    this.ready = false;
    this.readyPromise = null;
  }
}

/** cp is from White's-perspective centipawns (already sign-normalized by the caller). */
export function centipawnsToWhiteWinPercent(cp) {
  const clamped = Math.max(-1000, Math.min(1000, cp));
  const pct = 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * clamped)) - 1);
  return pct;
}

/** Normalizes an engine result (which is relative to the side to move) to White's perspective. */
export function toWhitePerspective(evaluation, fen) {
  const sideToMove = fen.split(" ")[1]; // 'w' or 'b'
  if (sideToMove === "w") return evaluation;
  return { ...evaluation, value: -evaluation.value };
}

// Thin UCI wrapper around the Stockfish Worker. Everything here runs off
// the main thread — the Worker does the actual searching, this just sends
// commands and parses the text protocol Stockfish speaks back.
//
// Two big performance choices live here:
//  - Searches are TIME-bounded ("go movetime N"), not depth-bounded, by
//    default. Fixed-depth search has wildly variable real-world cost —
//    quiet positions reach depth 20 fast, sharp tactical ones can take far
//    longer — which is exactly why a full-game review at a strict depth
//    could crawl. Movetime gives a predictable total: N positions * T ms.
//  - Every result is cached by (fen, multiPv, search params), so the same
//    position always returns the exact same object — no re-searching, and
//    no chance of two different numbers for one position in one session.


let cachedEntryPromise = null;

async function resolveEngineEntry() {
  if (cachedEntryPromise) return cachedEntryPromise;

  const assetBase = import.meta.env.BASE_URL;

  cachedEntryPromise = fetch(
    `${assetBase}stockfish/manifest.json`
  )
    .then((res) => {
      if (!res.ok) {
        throw new Error(
          `Stockfish manifest failed: HTTP ${res.status}`
        );
      }
      return res.json();
    })
    .then((manifest) => {
      const entry =
        manifest.selectedEntry || manifest.jsEntries?.[0];

      if (!entry) {
        throw new Error("No Stockfish engine entry found.");
      }

      return `${assetBase}stockfish/${entry}`;
    })
    .catch((error) => {
      cachedEntryPromise = null;
      throw error;
    });

  return cachedEntryPromise;
}

/**
 * Parses one line of Stockfish's UCI output that looks like:
 *   "info depth 14 seldepth 22 multipv 1 score cp 34 nodes 812021 ... pv e2e4 e7e5"
 *   "info depth 12 ... multipv 2 ... score mate 3 ... pv ..."
 * Returns { depth, multipv, type: 'cp'|'mate', value, bestMove } or null if
 * the line doesn't carry a score.
 */
function parseInfoLine(line) {
  if (!line.startsWith("info") || !line.includes(" score ")) return null;

  const depthMatch = line.match(/\bdepth (\d+)/);
  const multipvMatch = line.match(/\bmultipv (\d+)/);
  const cpMatch = line.match(/\bscore cp (-?\d+)/);
  const mateMatch = line.match(/\bscore mate (-?\d+)/);
  const pvMatch = line.match(/\bpv (\S+)/);

  if (!depthMatch || (!cpMatch && !mateMatch)) return null;

  return {
    depth: Number(depthMatch[1]),
    multipv: multipvMatch ? Number(multipvMatch[1]) : 1,
    type: mateMatch ? "mate" : "cp",
    value: Number(mateMatch ? mateMatch[1] : cpMatch[1]),
    bestMove: pvMatch ? pvMatch[1] : null,
  };
}

function cacheKeyFor(fen, { depth, movetime, multiPv }) {
  const searchPart = movetime ? `mt${movetime}` : `d${depth}`;
  return `${fen}::mpv${multiPv}::${searchPart}`;
}

export class StockfishClient {
  constructor() {
    this.worker = null;
    this.ready = false;
    this.queue = Promise.resolve();
    this.readyPromise = null;
    this.currentMultiPv = 1;
    this.cache = new Map();
  }

  async init() {
    if (this.readyPromise) return this.readyPromise;

    this.readyPromise = (async () => {
      const entryUrl = await resolveEngineEntry();
      this.worker = new Worker(entryUrl);

      await new Promise((resolve, reject) => {
        const timeoutHandle = setTimeout(() => {
          this.worker.removeEventListener("message", onMessage);
          reject(new Error("Engine didn't respond to the UCI handshake within 15s."));
        }, 15000);

        const onMessage = (e) => {
          const line = typeof e.data === "string" ? e.data : "";
          if (line === "uciok") {
            this.worker.postMessage("isready");
          }
          if (line === "readyok") {
            clearTimeout(timeoutHandle);
            this.worker.removeEventListener("message", onMessage);
            resolve();
          }
        };
        this.worker.addEventListener("message", onMessage);
        this.worker.addEventListener("error", (err) => {
          clearTimeout(timeoutHandle);
          reject(err);
        });
        this.worker.postMessage("uci");
      });

      this.worker.postMessage("ucinewgame");
      this.ready = true;
    })();

    return this.readyPromise;
  }

  /**
   * Evaluates a single FEN. Pass either `depth` (fixed-depth search) or
   * `movetime` (milliseconds — search stops at the time limit regardless of
   * depth reached); movetime is what the review pass uses by default for
   * predictable total time. Pass multiPv: 2 to also get the second-best
   * line, needed to spot "Great" (only-move) situations.
   *
   * Resolves { bestMove, lines } where lines is sorted by multipv rank
   * (lines[0] is always the best line). Results are cached by
   * (fen, multiPv, search params) — repeat calls for the same position and
   * settings resolve instantly with the exact same object.
   */
  evaluate(fen, { depth, movetime, multiPv = 1, onProgress } = {}) {
    const cacheKey = cacheKeyFor(fen, { depth, movetime, multiPv });
    if (this.cache.has(cacheKey)) {
      return Promise.resolve(this.cache.get(cacheKey));
    }

    const run = async () => {
      await this.init();

      if (this.currentMultiPv !== multiPv) {
        this.worker.postMessage(`setoption name MultiPV value ${multiPv}`);
        this.currentMultiPv = multiPv;
      }

      return new Promise((resolve, reject) => {
        const linesByRank = {};
        let settled = false;

        // A search should never take dramatically longer than its own time
        // budget. If it does (missing NNUE data, a worker hiccup, whatever),
        // this fires instead of hanging the whole review forever.
        const timeoutMs = movetime ? movetime + 5000 : 25000;
        const timeoutHandle = setTimeout(() => {
          if (settled) return;
          settled = true;
          this.worker.removeEventListener("message", onMessage);
          this.worker.postMessage("stop");
          reject(new Error(`Search timed out after ${timeoutMs}ms for this position.`));
        }, timeoutMs);

        const onMessage = (e) => {
          const line = typeof e.data === "string" ? e.data : "";

          const info = parseInfoLine(line);
          if (info) {
            linesByRank[info.multipv] = info;
            onProgress?.(info);
            return;
          }

          if (line.startsWith("bestmove")) {
            if (settled) return;
            settled = true;
            clearTimeout(timeoutHandle);
            this.worker.removeEventListener("message", onMessage);
            const bestMove = line.split(" ")[1];
            const sorted = Object.keys(linesByRank)
              .sort((a, b) => Number(a) - Number(b))
              .map((k) => linesByRank[k]);

            const result =
              sorted.length === 0
                ? // No `info` line ever arrived (can happen on forced/instant
                  // positions) — fall back to a neutral 0cp read.
                  { bestMove, lines: [{ depth: depth ?? 0, multipv: 1, type: "cp", value: 0, bestMove }] }
                : { bestMove: bestMove ?? sorted[0].bestMove, lines: sorted };

            this.cache.set(cacheKey, result);
            resolve(result);
          }
        };

        this.worker.addEventListener("message", onMessage);
        this.worker.addEventListener(
          "error",
          (err) => {
            if (settled) return;
            settled = true;
            clearTimeout(timeoutHandle);
            reject(err);
          },
          { once: true }
        );
        this.worker.postMessage(`position fen ${fen}`);
        this.worker.postMessage(movetime ? `go movetime ${movetime}` : `go depth ${depth}`);
      });
    };

    // Chain onto the queue so searches never overlap.
    const result = this.queue.then(run);
    this.queue = result.catch(() => {}); // don't let one failure jam the queue
    return result;
  }

  /** Clears Stockfish's hash table / search history. Call before a fresh review pass. */
  newGame() {
    const run = async () => {
      await this.init();
      this.worker.postMessage("ucinewgame");
    };
    const result = this.queue.then(run);
    this.queue = result.catch(() => {});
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
    this.cache.clear();
  }
}

/** cp is from White's-perspective centipawns (already sign-normalized by the caller). */
export function centipawnsToWhiteWinPercent(cp) {
  const clamped = Math.max(-1000, Math.min(1000, cp));
  const pct = 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * clamped)) - 1);
  return pct;
}

/** Normalizes an engine result (relative to the side to move) to White's perspective. */
export function toWhitePerspective(result, fen) {
  const sideToMove = fen.split(" ")[1]; // 'w' or 'b'
  if (sideToMove === "w") return result;
  return { ...result, lines: result.lines.map((l) => ({ ...l, value: -l.value })) };
}

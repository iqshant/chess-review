import { Chessboard } from "react-chessboard";
import { centipawnsToWhiteWinPercent } from "../engine/stockfishClient.js";

// Eval bar is now driven by real Stockfish output (see App.jsx + useStockfish),
// board position and move nav come from useChessGame.

function PlayerPlate({ name, elo, accuracy, color }) {
  return (
    <div className="flex items-center justify-between px-1">
      <div className="flex items-center gap-2">
        <span
          className={`h-3 w-3 rounded-full border border-hairline ${
            color === "white" ? "bg-eval-white" : "bg-eval-black"
          }`}
        />
        <span className="font-body text-sm text-ink">{name}</span>
        {elo && <span className="font-mono text-xs text-ink-faint">{elo}</span>}
      </div>
      <div className="flex items-baseline gap-1.5">
        <span className="font-mono text-sm text-gold-bright tabular-nums">
          {accuracy}
        </span>
        <span className="font-mono text-[10px] uppercase tracking-wide text-ink-faint">
          acc.
        </span>
      </div>
    </div>
  );
}

function formatEvalLabel(evaluation) {
  if (!evaluation) return "···";
  if (evaluation.type === "mate") {
    return evaluation.value === 0
      ? "#"
      : `${evaluation.value > 0 ? "" : "-"}M${Math.abs(evaluation.value)}`;
  }
  const pawns = evaluation.value / 100;
  const sign = pawns > 0 ? "+" : "";
  return `${sign}${pawns.toFixed(1)}`;
}

function evalToWhitePercent(evaluation) {
  if (!evaluation) return 50;
  if (evaluation.type === "mate") {
    return evaluation.value > 0 ? 99 : evaluation.value < 0 ? 1 : 50;
  }
  return centipawnsToWhiteWinPercent(evaluation.value);
}

function EvalBar({ evaluation, thinking }) {
  const whitePercent = evalToWhitePercent(evaluation);
  const label = formatEvalLabel(evaluation);

  return (
    <div
      className={`hairline relative flex h-full w-6 flex-col overflow-hidden rounded-sm bg-eval-black transition-opacity ${
        thinking ? "opacity-70" : "opacity-100"
      }`}
    >
      {/* Black's share, top — mirrors the Black plate sitting above the board */}
      <div style={{ height: `${100 - whitePercent}%` }} />
      {/* White's share, bottom, grows/shrinks with the live evaluation */}
      <div
        className="w-full bg-eval-white transition-[height] duration-500 ease-out"
        style={{ height: `${whitePercent}%` }}
      />
      <div
        className="absolute left-1/2 -translate-x-1/2 rounded-sm bg-panel px-1 py-0.5 font-mono text-[9px] leading-none text-ink shadow-goldline"
        style={{ top: `calc(${100 - whitePercent}% - 8px)` }}
      >
        {label}
      </div>
    </div>
  );
}

function NavButton({ onClick, disabled, children, label }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className="hairline flex h-8 w-8 items-center justify-center rounded-sm bg-panel font-mono text-ink-muted transition-colors hover:border-gold-dim hover:text-gold-bright disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:border-hairline disabled:hover:text-ink-muted"
    >
      {children}
    </button>
  );
}

function MoveNav({ onFirst, onPrev, onNext, onLast, canPrev, canNext, moveLabel }) {
  return (
    <div className="flex items-center justify-between">
      <div className="flex gap-1.5">
        <NavButton onClick={onFirst} disabled={!canPrev} label="First move">«</NavButton>
        <NavButton onClick={onPrev} disabled={!canPrev} label="Previous move">‹</NavButton>
        <NavButton onClick={onNext} disabled={!canNext} label="Next move">›</NavButton>
        <NavButton onClick={onLast} disabled={!canNext} label="Last move">»</NavButton>
      </div>
      <span className="font-mono text-xs text-ink-faint">{moveLabel}</span>
    </div>
  );
}

export default function BoardStage({
  fen,
  headers,
  moveLabel,
  nav,
  evaluation,
  engineThinking,
  accuracy,
}) {
  const whiteName = headers?.White || "White";
  const blackName = headers?.Black || "Black";
  const whiteElo = headers?.WhiteElo;
  const blackElo = headers?.BlackElo;
  const whiteAcc = accuracy?.white != null ? `${accuracy.white.toFixed(1)}%` : "—";
  const blackAcc = accuracy?.black != null ? `${accuracy.black.toFixed(1)}%` : "—";

  return (
    <div className="flex flex-col gap-3">
      <PlayerPlate name={blackName} elo={blackElo} accuracy={blackAcc} color="black" />

      <div className="flex gap-3">
        <EvalBar evaluation={evaluation} thinking={engineThinking} />
        <div className="hairline shadow-lift flex-1 rounded-md bg-panel p-3">
          <Chessboard
            position={fen}
            arePiecesDraggable={false}
            boardOrientation="white"
            customBoardStyle={{ borderRadius: "2px" }}
            customDarkSquareStyle={{ backgroundColor: "#6E5A3E" }}
            customLightSquareStyle={{ backgroundColor: "#C9BFA8" }}
            customNotationStyle={{ fontFamily: "JetBrains Mono", fontSize: "10px" }}
            animationDuration={180}
          />
        </div>
      </div>

      <PlayerPlate name={whiteName} elo={whiteElo} accuracy={whiteAcc} color="white" />

      {nav && <MoveNav {...nav} moveLabel={moveLabel} />}
    </div>
  );
}

import { Chessboard } from "react-chessboard";

// The eval bar stays a static placeholder until Step 3 wires up the engine —
// everything else here (board position, player plates, move navigation) is
// now driven by real game state via useChessGame.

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

function EvalBar() {
  // Placeholder split — Step 3 drives this from live centipawn evaluation.
  return (
    <div className="hairline flex h-full w-6 flex-col overflow-hidden rounded-sm bg-eval-black">
      <div className="w-full bg-eval-white" style={{ height: "52%" }} />
      <div className="flex flex-1 items-start justify-center pt-1">
        <span className="font-mono text-[10px] text-ink-faint">+0.2</span>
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
}) {
  const whiteName = headers?.White || "White";
  const blackName = headers?.Black || "Black";
  const whiteElo = headers?.WhiteElo;
  const blackElo = headers?.BlackElo;

  return (
    <div className="flex flex-col gap-3">
      <PlayerPlate name={blackName} elo={blackElo} accuracy="—" color="black" />

      <div className="flex gap-3">
        <EvalBar />
        <div className="hairline shadow-lift flex-1 rounded-md bg-panel p-3">
          <Chessboard
            position={fen}
            arePiecesDraggable={false}
            boardOrientation="white"
            customBoardStyle={{ borderRadius: "2px" }}
            customDarkSquareStyle={{ backgroundColor: "#1A1815" }}
            customLightSquareStyle={{ backgroundColor: "#2A2824" }}
            customNotationStyle={{ fontFamily: "JetBrains Mono", fontSize: "10px" }}
            animationDuration={180}
          />
        </div>
      </div>

      <PlayerPlate name={whiteName} elo={whiteElo} accuracy="—" color="white" />

      {nav && <MoveNav {...nav} moveLabel={moveLabel} />}
    </div>
  );
}

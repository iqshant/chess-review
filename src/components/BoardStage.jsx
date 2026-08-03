// Static placeholder for now — chess.js + react-chessboard land in Step 2,
// and the eval bar's fill becomes live once the engine is wired up in Step 3.

function PlayerPlate({ name, rating, accuracy, color }) {
  return (
    <div className="flex items-center justify-between px-1">
      <div className="flex items-center gap-2">
        <span
          className={`h-3 w-3 rounded-full border border-hairline ${
            color === "white" ? "bg-eval-white" : "bg-eval-black"
          }`}
        />
        <span className="font-body text-sm text-ink">{name}</span>
        <span className="font-mono text-xs text-ink-faint">{rating}</span>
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
      <div className="flex-1 flex items-start justify-center pt-1">
        <span className="font-mono text-[10px] text-ink-faint rotate-0">
          +0.2
        </span>
      </div>
    </div>
  );
}

function BoardGrid() {
  const squares = Array.from({ length: 64 });
  return (
    <div className="grid grid-cols-8 grid-rows-8 aspect-square w-full overflow-hidden rounded-sm">
      {squares.map((_, i) => {
        const row = Math.floor(i / 8);
        const col = i % 8;
        const isLight = (row + col) % 2 === 0;
        return (
          <div
            key={i}
            className={isLight ? "bg-[#2A2824]" : "bg-[#1A1815]"}
          />
        );
      })}
    </div>
  );
}

export default function BoardStage() {
  return (
    <div className="flex flex-col gap-3">
      <PlayerPlate name="Black" rating="—" accuracy="—" color="black" />

      <div className="flex gap-3">
        <EvalBar />
        <div className="hairline shadow-lift flex-1 rounded-md bg-panel p-3">
          <BoardGrid />
        </div>
      </div>

      <PlayerPlate name="White" rating="—" accuracy="—" color="white" />
    </div>
  );
}

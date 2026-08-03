const CLASSIFICATIONS = [
  { label: "Brilliant", color: "bg-move-brilliant" },
  { label: "Great", color: "bg-move-great" },
  { label: "Best", color: "bg-move-best" },
  { label: "Excellent", color: "bg-move-excellent" },
  { label: "Good", color: "bg-move-good" },
  { label: "Inaccuracy", color: "bg-move-inaccuracy" },
  { label: "Mistake", color: "bg-move-mistake" },
  { label: "Miss", color: "bg-move-miss" },
  { label: "Blunder", color: "bg-move-blunder" },
];

function AccuracyCard({ name, color }) {
  return (
    <div className="hairline flex flex-1 flex-col items-center gap-1 rounded-md bg-panel py-3">
      <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-faint">
        {name}
      </span>
      <span className="font-display text-2xl text-gold-bright">—%</span>
      <span
        className={`h-1.5 w-6 rounded-full border border-hairline ${
          color === "white" ? "bg-eval-white" : "bg-eval-black"
        }`}
      />
    </div>
  );
}

// Groups the flat verbose move list into { number, white, black } pairs so
// the sidebar reads like a scoresheet: "12. Nf3   Nc6"
function pairMoves(moves) {
  const pairs = [];
  for (let i = 0; i < moves.length; i += 2) {
    pairs.push({
      number: i / 2 + 1,
      white: { move: moves[i], index: i },
      black: moves[i + 1] ? { move: moves[i + 1], index: i + 1 } : null,
    });
  }
  return pairs;
}

function MoveChip({ entry, isActive, onSelect }) {
  if (!entry) return <span className="flex-1" />;
  return (
    <button
      onClick={() => onSelect(entry.index)}
      className={`flex-1 rounded-sm px-2 py-1 text-left font-mono text-sm transition-colors ${
        isActive
          ? "bg-gold/15 text-gold-bright"
          : "text-ink hover:bg-panel2"
      }`}
    >
      {entry.move.san}
      {entry.move.isMate ? "#" : entry.move.isCheck ? "+" : ""}
    </button>
  );
}

export default function ReviewTimeline({ moves, currentIndex, onSelect, error }) {
  const pairs = pairMoves(moves);
  const hasGame = moves.length > 0;

  return (
    <aside className="hairline shadow-lift flex h-full flex-col rounded-md bg-panel">
      <div className="border-b border-hairline p-4">
        <h2 className="font-display text-lg text-ink mb-3">Review</h2>
        <div className="flex gap-2">
          <AccuracyCard name="White" color="white" />
          <AccuracyCard name="Black" color="black" />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-2 py-2">
        {error && (
          <p className="px-2 py-4 font-body text-sm text-move-blunder">{error}</p>
        )}

        {!hasGame && !error && (
          <p className="px-2 py-6 text-center font-body text-sm text-ink-faint">
            Paste a PGN and analyze to see the move-by-move breakdown here.
          </p>
        )}

        {pairs.map((pair) => (
          <div key={pair.number} className="flex items-center gap-1.5">
            <span className="w-6 flex-shrink-0 font-mono text-xs text-ink-faint tabular-nums">
              {pair.number}.
            </span>
            <MoveChip
              entry={pair.white}
              isActive={currentIndex === pair.white.index}
              onSelect={onSelect}
            />
            <MoveChip
              entry={pair.black}
              isActive={pair.black && currentIndex === pair.black.index}
              onSelect={onSelect}
            />
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-x-3 gap-y-1.5 border-t border-hairline p-3">
        {CLASSIFICATIONS.map((c) => (
          <span
            key={c.label}
            className="flex items-center gap-1.5 font-mono text-[10px] text-ink-faint"
          >
            <span className={`h-1.5 w-1.5 rounded-full ${c.color}`} />
            {c.label}
          </span>
        ))}
      </div>
    </aside>
  );
}

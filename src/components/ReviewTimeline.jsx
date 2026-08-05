const CLASSIFICATIONS = [
  { key: "brilliant", label: "Brilliant", dot: "bg-move-brilliant" },
  { key: "great", label: "Great", dot: "bg-move-great" },
  { key: "best", label: "Best", dot: "bg-move-best" },
  { key: "excellent", label: "Excellent", dot: "bg-move-excellent" },
  { key: "good", label: "Good", dot: "bg-move-good" },
  { key: "inaccuracy", label: "Inaccuracy", dot: "bg-move-inaccuracy" },
  { key: "mistake", label: "Mistake", dot: "bg-move-mistake" },
  { key: "miss", label: "Miss", dot: "bg-move-miss" },
  { key: "blunder", label: "Blunder", dot: "bg-move-blunder" },
];

// Tailwind's JIT scanner needs literal class strings in the source to
// generate the CSS for them — `bg-move-${classification}` would be invisible
// to it, so this maps classification -> a full literal class name instead.
const CLASSIFICATION_DOT_CLASS = Object.fromEntries(CLASSIFICATIONS.map((c) => [c.key, c.dot]));

function AccuracyCard({ name, color, value }) {
  return (
    <div className="hairline flex flex-1 flex-col items-center gap-1 rounded-md bg-panel py-3">
      <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-faint">
        {name}
      </span>
      <span className="font-display text-2xl text-gold-bright">
        {value != null ? `${value.toFixed(1)}%` : "—%"}
      </span>
      <span
        className={`h-1.5 w-6 rounded-full border border-hairline ${
          color === "white" ? "bg-eval-white" : "bg-eval-black"
        }`}
      />
    </div>
  );
}

// Groups the flat move list into { number, white, black } pairs so the
// sidebar reads like a scoresheet: "12. Nf3   Nc6"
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
  const { move } = entry;
  return (
    <button
      onClick={() => onSelect(entry.index)}
      className={`flex flex-1 items-center gap-1.5 rounded-sm px-2 py-1 text-left font-mono text-sm transition-colors ${
        isActive ? "bg-gold/15 text-gold-bright" : "text-ink hover:bg-panel2"
      }`}
    >
      {move.classification && (
        <span
          className={`h-1.5 w-1.5 flex-shrink-0 rounded-full ${
            CLASSIFICATION_DOT_CLASS[move.classification] ?? "bg-ink-faint"
          }`}
        />
      )}
      <span>
        {move.san}
        {move.isMate ? "#" : move.isCheck ? "+" : ""}
      </span>
    </button>
  );
}

function ReviewProgress({ progress }) {
  const pct = progress.total ? Math.round((progress.done / progress.total) * 100) : 0;
  return (
    <div className="px-2 py-6">
      <p className="mb-2 text-center font-mono text-xs text-ink-muted">
        Analyzing position {progress.done} / {progress.total}
      </p>
      <div className="h-1 w-full overflow-hidden rounded-full bg-panel2">
        <div
          className="h-full rounded-full bg-gold transition-all duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export default function ReviewTimeline({
  moves,
  currentIndex,
  onSelect,
  error,
  accuracy,
  reviewing,
  progress,
  fallbackCount,
}) {
  const pairs = pairMoves(moves);
  const hasGame = moves.length > 0;

  return (
    <aside className="hairline shadow-lift flex h-full flex-col rounded-md bg-panel">
      <div className="border-b border-hairline p-4">
        <h2 className="font-display text-lg text-ink mb-3">Review</h2>
        <div className="flex gap-2">
          <AccuracyCard name="White" color="white" value={accuracy?.white} />
          <AccuracyCard name="Black" color="black" value={accuracy?.black} />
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

        {!!fallbackCount && (
          <p className="px-2 py-2 font-mono text-[10px] text-gold-dim">
            {fallbackCount} position{fallbackCount > 1 ? "s" : ""} timed out and used a
            neutral fallback score — those specific move classifications may be off.
          </p>
        )}

        {hasGame && reviewing && <ReviewProgress progress={progress} />}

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
            key={c.key}
            className="flex items-center gap-1.5 font-mono text-[10px] text-ink-faint"
          >
            <span className={`h-1.5 w-1.5 rounded-full ${c.dot}`} />
            {c.label}
          </span>
        ))}
      </div>
    </aside>
  );
}

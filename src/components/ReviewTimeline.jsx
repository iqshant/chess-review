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
        className={`h-1.5 w-6 rounded-full ${
          color === "white" ? "bg-eval-white" : "bg-eval-black"
        } border border-hairline`}
      />
    </div>
  );
}

function MoveRowPlaceholder({ index }) {
  return (
    <div className="flex items-center gap-2.5 rounded-sm px-2 py-1.5 hover:bg-panel2 transition-colors">
      <span className="w-5 font-mono text-xs text-ink-faint tabular-nums">
        {index}
      </span>
      <span className="h-2 w-2 flex-shrink-0 rounded-full bg-ink-faint/40" />
      <span className="font-mono text-sm text-ink-muted">···</span>
      <span className="ml-auto font-mono text-xs text-ink-faint">—</span>
    </div>
  );
}

export default function ReviewTimeline() {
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
        <p className="px-2 py-6 text-center font-body text-sm text-ink-faint">
          Paste a PGN and analyze to see the move-by-move breakdown here.
        </p>
        {/* Placeholder rows — replaced by real move data in Step 4 */}
        {Array.from({ length: 6 }).map((_, i) => (
          <MoveRowPlaceholder key={i} index={i + 1} />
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

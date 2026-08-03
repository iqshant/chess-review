export default function Header({ engineStatus }) {
  const statusColor =
    engineStatus === "ready"
      ? "bg-move-best"
      : engineStatus === "error"
      ? "bg-move-blunder"
      : "bg-gold/70 animate-pulse";
  const statusLabel =
    engineStatus === "ready" ? "engine ready" : engineStatus === "error" ? "engine error" : "loading engine";

  return (
    <header className="border-b border-hairline bg-void/95 backdrop-blur px-6 py-4 flex items-center justify-between">
      <div className="flex items-baseline gap-3">
        <h1 className="font-display text-2xl tracking-wide text-ink">
          Game Review
        </h1>
        <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-gold-dim">
          engine-graded analysis
        </span>
      </div>
      <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-ink-muted">
        <span className={`h-1.5 w-1.5 rounded-full ${statusColor}`} />
        {statusLabel} · depth 20
      </div>
    </header>
  );
}

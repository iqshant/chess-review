import { useState } from "react";

export default function PGNInputPanel() {
  const [pgn, setPgn] = useState("");

  const handleAnalyze = () => {
    // Parsing + engine analysis are wired up in Steps 2–4.
    console.log("PGN submitted:", pgn);
  };

  return (
    <div className="hairline shadow-lift rounded-md bg-panel p-4">
      <div className="mb-2 flex items-center justify-between">
        <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-muted">
          Paste PGN
        </span>
        <span className="font-mono text-[11px] text-ink-faint">
          {pgn.length} chars
        </span>
      </div>
      <textarea
        value={pgn}
        onChange={(e) => setPgn(e.target.value)}
        placeholder={`1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 ...`}
        rows={5}
        className="w-full resize-none rounded-sm border border-hairline bg-void px-3 py-2 font-mono text-sm text-ink placeholder:text-ink-faint focus:border-gold-dim outline-none"
      />
      <div className="mt-3 flex items-center justify-end gap-2">
        <button
          onClick={() => setPgn("")}
          className="rounded-sm px-3 py-1.5 font-body text-sm text-ink-muted hover:text-ink transition-colors"
        >
          Clear
        </button>
        <button
          onClick={handleAnalyze}
          disabled={!pgn.trim()}
          className="rounded-sm bg-gold px-4 py-1.5 font-body text-sm font-medium text-void transition-colors hover:bg-gold-bright disabled:cursor-not-allowed disabled:bg-gold-dim disabled:text-ink-faint"
        >
          Analyze Game
        </button>
      </div>
    </div>
  );
}

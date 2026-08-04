import { useState } from "react";

const SAMPLE_PGN = `[Event "Sample Game"]
[White "Kasparov"]
[Black "Topalov"]
[Result "1-0"]

1. e4 d6 2. d4 Nf6 3. Nc3 g6 4. Be3 Bg7 5. Qd2 c6 6. f3 b5 7. Nge2 Nbd7
8. Bh6 Bxh6 9. Qxh6 Bb7 10. a3 e5 11. O-O-O Qe7 12. Kb1 a6 13. Nc1 O-O-O
14. Nb3 exd4 15. Rxd4 c5 16. Rd1 Nb6 17. g3 Kb8 18. Na5 Ba8 19. Bh3 d5
20. Qf4+ Ka7 21. Rhe1 d4 22. Nd5 Nbxd5 23. exd5 Qd6 24. Rxd4 cxd4
25. Re7+ Kb6 26. Qxd4+ Kxa5 27. b4+ Ka4 28. Qc3 Qxd5 29. Ra7 Bb7
30. Rxb7 Qc4 31. Qxf6 Kxa3 32. Qxa6+ Kxb4 33. c3+ Kxc3 34. Qa1+ Kd2
35. Qb2+ Kd1 36. Bf1 Rd2 37. Rd7 Rxd7 38. Bxc4 bxc4 39. Qxh8 Rd3
40. Qa8 c3 41. Qa4+ Ke1 42. f4 f5 43. Kc1 Rd2 44. Qa7 1-0`;

const SPEED_OPTIONS = [
  { key: "lightning", label: "Lightning", options: { movetime: 500 }, estimate: "~20s for 40 moves" },
  { key: "balanced", label: "Balanced", options: { movetime: 1000 }, estimate: "~40s for 40 moves" },
  { key: "deep", label: "Deep", options: { depth: 20 }, estimate: "slow — matches depth 20 exactly" },
];

export default function PGNInputPanel({ onAnalyze }) {
  const [pgn, setPgn] = useState("");
  const [speedKey, setSpeedKey] = useState("balanced");

  const handleAnalyze = () => {
    const selected = SPEED_OPTIONS.find((s) => s.key === speedKey);
    onAnalyze(pgn, selected.options);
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

      <div className="mt-3 flex items-center justify-between">
        <span className="font-mono text-[10px] uppercase tracking-wide text-ink-faint">
          Analysis speed
        </span>
        <div className="flex gap-1">
          {SPEED_OPTIONS.map((opt) => (
            <button
              key={opt.key}
              onClick={() => setSpeedKey(opt.key)}
              title={opt.estimate}
              className={`rounded-sm px-2 py-1 font-mono text-[11px] transition-colors ${
                speedKey === opt.key
                  ? "bg-gold/15 text-gold-bright"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>
      <p className="mt-1 text-right font-mono text-[10px] text-ink-faint">
        {SPEED_OPTIONS.find((s) => s.key === speedKey).estimate}
      </p>

      <div className="mt-3 flex items-center justify-between gap-2">
        <button
          onClick={() => setPgn(SAMPLE_PGN)}
          className="font-mono text-[11px] uppercase tracking-wide text-gold-dim hover:text-gold-bright transition-colors"
        >
          Try a sample game
        </button>
        <div className="flex items-center gap-2">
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
    </div>
  );
}

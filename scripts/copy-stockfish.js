// Stockfish ships its engine as a Worker script + WASM binary inside
// node_modules. Browsers can't spin up a Worker from there directly, so
// this copies whatever build the installed version shipped into
// public/stockfish/, then writes a manifest.json describing what's there.
// stockfishClient.js reads that manifest at runtime and picks the best
// entry file automatically — see the README if it ever picks the wrong one.

import { existsSync, mkdirSync, readdirSync, copyFileSync, statSync, writeFileSync } from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");

const candidateDirs = [
  path.join(root, "node_modules/stockfish/src"),
  path.join(root, "node_modules/stockfish/dist"),
  path.join(root, "node_modules/stockfish"),
];

const sourceDir = candidateDirs.find((d) => existsSync(d));

if (!sourceDir) {
  console.warn(
    "[copy-stockfish] Couldn't find the stockfish package under node_modules — did `npm install` run? Skipping."
  );
  process.exit(0);
}

const destDir = path.join(root, "public/stockfish");
mkdirSync(destDir, { recursive: true });

const engineFileExtensions = [".js", ".wasm", ".worker.js", ".data"];

const files = readdirSync(sourceDir).filter((f) => {
  const full = path.join(sourceDir, f);
  if (!statSync(full).isFile()) return false;
  return engineFileExtensions.some((ext) => f.endsWith(ext));
});

if (files.length === 0) {
  console.warn(
    `[copy-stockfish] Found the stockfish package at ${sourceDir} but no .js/.wasm files inside it. You may need to point scripts/copy-stockfish.js at a different folder for this version.`
  );
  process.exit(0);
}

files.forEach((f) => {
  copyFileSync(path.join(sourceDir, f), path.join(destDir, f));
});

// Rank .js entry points so the client can auto-pick the safest one:
// prefer a "single-threaded" build (works with no special server headers)
// over a multi-threaded one, and prefer a plain "stockfish*.js" name over
// anything that's clearly a worker-internal helper file.
const jsEntries = files.filter((f) => f.endsWith(".js") && !f.endsWith(".worker.js"));

function rank(name) {
  const n = name.toLowerCase();
  if (n.includes("single")) return 0;
  if (n.includes("lite")) return 1;
  if (!n.includes("worker") && n.startsWith("stockfish")) return 2;
  return 3;
}

jsEntries.sort((a, b) => rank(a) - rank(b));
const selectedEntry = jsEntries[0];

if (!selectedEntry) {
  throw new Error("No Stockfish JS engine found.");
}
const selectedBase = selectedEntry.replace(/\.js$/i, "");
const matchingWasm = files.find(
  (f) => f === `${selectedBase}.wasm`
);
if (!matchingWasm) {
  throw new Error(`Missing WASM for ${selectedEntry}`);
}
copyFileSync(
  path.join(sourceDir, matchingWasm),
  path.join(destDir, "stockfish.wasm")
);

writeFileSync(
  path.join(destDir, "manifest.json"),
  JSON.stringify({
  sourceDir,
  selectedEntry,
  wasmEntry: matchingWasm,
  files: [...files, "stockfish.wasm"],
  jsEntries
}, null, 2)
);

console.log(
  `[copy-stockfish] Copied ${files.length} file(s) from ${sourceDir} to public/stockfish/. Preferred entry: ${
    jsEntries[0] ?? "(none found — check public/stockfish/manifest.json)"
  }`
);

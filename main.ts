// Turkey Escape — Thanksgiving Getaway: the program that hands the game in.
//
// The entry is plain static files (game/index.html and its modules, no library,
// no network request when opened) plus the screenshots this repository holds.
// Running this file copies both folders into the output directory and writes
// /output/dossier.json with the make.fun library vendored at vendor/makefun-game.ts.
//
// Run it locally to check the exact output the grader will see:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output.
// Serve the game for a play-test with any static server, e.g.
//   python3 -m http.server 8123 --directory game
// and open http://127.0.0.1:8123/.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function copyTree(name) {
  const from = join(repoRoot, name);
  const to = join(outputDir, name);
  mkdirSync(to, { recursive: true });
  if (existsSync(from)) cpSync(from, to, { recursive: true });
}

mkdirSync(outputDir, { recursive: true });
copyTree('game');
copyTree('screenshots');

// The scorer's own caps (from the competition's gate): only text_max_bytes
// shapes the dossier's bytes; the rest refuse an entry the scorer would refuse
// (more than 4 screenshots or one over 256 KiB; game/ past 993 files or 48 MiB,
// or a path under game/ over 1000 bytes).
const dossier = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
writeFileSync(join(outputDir, 'dossier.json'), dossier);

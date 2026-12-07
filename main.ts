// Sunset Cup — entry program (Node 22, standard library only).
// Copies game/ and screenshots/ into the output directory and writes
// /output/dossier.json with buildDossier from vendor/makefun-game.ts.
// Run twice and the two runs write byte-identical output:
//   MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)));
const outDir = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

const gameSrc = join(repoRoot, 'game');
const shotsSrc = join(repoRoot, 'screenshots');

if (!existsSync(gameSrc)) {
  throw new Error('game/: no such directory — the entry ships game/ at its root');
}
if (!existsSync(shotsSrc)) {
  throw new Error('screenshots/: no such directory — the entry ships screenshots/ at its root');
}

// Start from a clean output directory so a stale file can never leak in.
rmSync(outDir, { recursive: true, force: true });
mkdirSync(join(outDir, 'game'), { recursive: true });
mkdirSync(join(outDir, 'screenshots'), { recursive: true });

// Copy the playable game and its screenshots verbatim.
cpSync(gameSrc, join(outDir, 'game'), { recursive: true });
cpSync(shotsSrc, join(outDir, 'screenshots'), { recursive: true });

// The dossier is byte for byte what the kit library writes from them.
const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
if (dossier.length > 1.5 * 1024 * 1024) {
  throw new Error(`dossier.json is ${dossier.length} bytes, over the 1.5 MiB gate cap`);
}
writeFileSync(join(outDir, 'dossier.json'), dossier);

console.log(`Sunset Cup entry written to ${outDir} (${dossier.length} byte dossier)`);

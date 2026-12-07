// Pixel Soccer Lite — the entry program (Node 22, standard library only).
//
// The game itself is the static game/ folder beside this file: an
// index.html plus plain JavaScript a desktop browser loads offline. This
// program is only the hand-in: it copies game/ and screenshots/ into the
// output directory and writes /output/dossier.json, the summary the judge
// reads, using the vendored make.fun dossier library.
//
// Run it locally with MAKEFUN_OUTPUT_DIR set:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// The grader runs it with /output as the target instead.

import {
  cpSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps for this competition: the text budget shapes the
// dossier, the rest refuse an entry the scorer would refuse.
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

// Walk a directory tree and return every plain file under it, as paths
// relative to the tree root, with sizes. Links and special files are
// reported as problems instead of being followed.
function walkTree(root) {
  const files = [];
  const problems = [];
  const stack = [''];
  while (stack.length > 0) {
    const rel = stack.pop();
    const dir = rel === '' ? root : join(root, rel);
    let entries;
    try {
      entries = readdirSync(dir, { withFileTypes: true });
    } catch {
      problems.push(`${root}: cannot be read`);
      continue;
    }
    for (const entry of entries) {
      const path = rel === '' ? entry.name : `${rel}/${entry.name}`;
      const full = join(root, path);
      const st = lstatSync(full);
      if (st.isDirectory()) stack.push(path);
      else if (st.isFile()) files.push({ path, bytes: st.size });
      else problems.push(`${root}/${path}: not a plain file`);
    }
  }
  return { files, problems };
}

function isImage(path) {
  const head = readFileSync(path).subarray(0, 8);
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  return head.equals(png) || (head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff);
}

// My own pre-flight pass: the same refusals buildDossier would make, in
// plain words, so a local run shows every problem at once instead of
// stopping at the first.
function preflight() {
  const found = [];
  const gameRoot = join(outDir, 'game');
  if (!existsSync(gameRoot)) {
    found.push('game/ is missing (it holds index.html and the game files)');
    return found;
  }
  const { files, problems } = walkTree(gameRoot);
  found.push(...problems.map((p) => `game: ${p}`));
  const tooLong = files.filter((f) => Buffer.byteLength(f.path) > caps.game_path_max_bytes);
  for (const f of tooLong.slice(0, 5)) {
    found.push(`game/${f.path}: path is over ${caps.game_path_max_bytes} bytes`);
  }
  if (files.length > caps.game_max_files) {
    found.push(`game/ holds ${files.length} files (max ${caps.game_max_files})`);
  }
  const total = files.reduce((sum, f) => sum + f.bytes, 0);
  if (total > caps.game_max_bytes) {
    found.push(`game/ files come to ${total} bytes (max ${caps.game_max_bytes})`);
  }
  const index = files.find((f) => f.path === 'index.html');
  if (!index) found.push('game/index.html is missing (the page a browser opens)');
  const shotsRoot = join(outDir, 'screenshots');
  if (!existsSync(shotsRoot)) {
    found.push('screenshots/ is missing (the first image by name is the cover)');
  } else {
    const shots = readdirSync(shotsRoot, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (shots.length === 0) found.push('screenshots/ holds no image');
    if (shots.length > caps.screenshots.max) {
      found.push(`screenshots/ holds ${shots.length} images (max ${caps.screenshots.max})`);
    }
    for (const name of shots) {
      const full = join(shotsRoot, name);
      if (lstatSync(full).size > caps.screenshots.max_bytes) {
        found.push(`screenshots/${name} is over ${caps.screenshots.max_bytes} bytes`);
      }
      if (!isImage(full)) found.push(`screenshots/${name} is neither a PNG nor a JPEG`);
    }
  }
  return found;
}

mkdirSync(outDir, { recursive: true });
cpSync(join(here, 'game'), join(outDir, 'game'), { recursive: true });
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
}

const early = preflight();
if (early.length > 0) {
  console.error('main.ts: no dossier.json written:');
  for (const line of early) console.error(`  ${line}`);
  process.exitCode = 1;
} else {
  try {
    writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, caps));
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`main.ts: no dossier.json written: ${err.message}`);
      process.exitCode = 1;
    } else {
      throw err;
    }
  }
}

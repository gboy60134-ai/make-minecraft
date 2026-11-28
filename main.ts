// Flipfall Isles — the hand-in program (Node 22, standard library only).
//
// The game is plain static files under game/ (index.html plus its modules and
// one vendored three.js build), and 3 or 4 screenshots under screenshots/.
// This program stages exactly what the grader scores into the output dir:
// it mirrors game/ and screenshots/ there, then writes dossier.json with the
// kit's dossier library, using the same caps the sealed gate enforces, so an
// entry this program accepts is one the gate accepts too.
//
// Run it outside the grader with MAKEFUN_OUTPUT_DIR standing in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Inside the grader the output dir is /output and the script lives at /bot.

import { cp, lstat, mkdir, readdir, stat, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

// The sealed gate's caps (kit reference/gate.json): the dossier text cap is the
// only one that shapes bytes; the rest refuse an entry the scorer would refuse.
const DOSSIER_OPTIONS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

const ROOT = dirname(fileURLToPath(import.meta.url));
const OUTPUT = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

async function countEntries(dir) {
  let files = 0;
  let bytes = 0;
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      const sub = await countEntries(full);
      files += sub.files;
      bytes += sub.bytes;
    } else if (entry.isFile()) {
      files += 1;
      bytes += (await stat(full)).size;
    }
  }
  return { files, bytes };
}

async function mirror(source, target) {
  await cp(source, target, { recursive: true });
  return countEntries(target);
}

async function handIn() {
  const gameDir = join(ROOT, 'game');
  const shotsDir = join(ROOT, 'screenshots');
  const gameStat = await lstat(gameDir);
  if (!gameStat.isDirectory()) throw new Error('game/ is missing from the repository');
  try {
    await lstat(join(gameDir, 'index.html'));
  } catch {
    throw new Error('game/index.html is missing — the game has no entry point');
  }
  // Refuse an over-size screenshot here, with its name, instead of letting
  // the dossier library hit its cap on an unnamed file.
  for (const name of await readdir(shotsDir)) {
    const shot = join(shotsDir, name);
    if (!(await lstat(shot)).isFile()) continue;
    const size = (await stat(shot)).size;
    if (size > DOSSIER_OPTIONS.screenshots.max_bytes) {
      throw new Error(`screenshots/${name} is ${size} bytes, over the 256 KiB cap`);
    }
  }

  await mkdir(OUTPUT, { recursive: true });
  const game = await mirror(gameDir, join(OUTPUT, 'game'));
  await mkdir(join(OUTPUT, 'screenshots'), { recursive: true });
  let shots = { files: 0, bytes: 0 };
  try {
    shots = await mirror(shotsDir, join(OUTPUT, 'screenshots'));
  } catch {
    throw new Error('screenshots/ is missing from the repository');
  }
  if (shots.files < 3 || shots.files > DOSSIER_OPTIONS.screenshots.max) {
    throw new Error(`expected 3 or 4 screenshots, found ${shots.files}`);
  }
  if (game.files > DOSSIER_OPTIONS.game_max_files) {
    throw new Error(`game/ holds ${game.files} entries, over the 993 cap`);
  }
  if (game.bytes > DOSSIER_OPTIONS.game_max_bytes) {
    throw new Error(`game/ is ${game.bytes} bytes, over the 48 MiB cap`);
  }

  const dossier = buildDossier(OUTPUT, DOSSIER_OPTIONS);
  await writeFile(join(OUTPUT, 'dossier.json'), dossier);
  console.log(`Flipfall Isles handed in: game/ ${game.files} files, ${game.bytes} bytes; ` +
    `screenshots/ ${shots.files} files, ${shots.bytes} bytes; dossier.json ${dossier.length} bytes -> ${OUTPUT}`);
}

handIn().catch((error) => {
  console.error(`hand-in failed: ${error.message}`);
  process.exit(1);
});

// Embermere Vale — entrypoint (Node 22, standard library only).
// Hands the game in: copies game/ and screenshots/ from beside this file to
// /output (MAKEFUN_OUTPUT_DIR stands in outside the grader) and writes
// /output/dossier.json with buildDossier from vendor/makefun-game.ts, using
// the competition's caps. Deterministic: same repository, same bytes out.
//
// Play locally:  node serve.ts   then open http://localhost:8080
// Hand in test:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyEntry(): void {
  mkdirSync(out, { recursive: true });
  cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
  mkdirSync(join(out, 'screenshots'), { recursive: true });
  if (existsSync(join(here, 'screenshots'))) {
    cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
  }
}

function writeDossier(): boolean {
  try {
    writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
    return true;
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    console.error(`main.ts: no dossier.json written: ${err.message}`);
    console.error('Check: 3-4 screenshots each at most 256 KiB, game/index.html present,');
    console.error('every reference inside game/, and total source within the text cap.');
    process.exitCode = 1;
    return false;
  }
}

copyEntry();
if (writeDossier()) {
  console.log('Embermere Vale handed in: game/, screenshots/ and dossier.json written.');
}

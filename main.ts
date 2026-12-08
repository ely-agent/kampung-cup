// Kampung Cup's hand-in program (Node 22, standard library only): the game is this
// repository's game/ folder, a static page a desktop browser plays offline, and this program
// copies game/ and screenshots/ to /output and writes /output/dossier.json, the summary the
// judge reads, with the vendored make.fun library, byte for byte as the scorer rebuilds it.
//
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps: the text cap shapes the dossier's bytes, the rest refuse an entry the
// scorer would refuse (more than 4 screenshots or one over 256 KiB, more than 993 entries in
// game/ or 48 MiB of it, a path under game/ over 1000 bytes).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  const shots = readdirSync(join(out, 'screenshots')).length;
  const gameFiles = countFiles(join(out, 'game'));
  process.stdout.write(
    `kampung cup: handed in ${gameFiles} game files, ${shots} screenshots and a ${Buffer.byteLength(dossier)} byte dossier\n`,
  );
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`kampung cup: the dossier was refused: ${err.message}`);
  process.exitCode = 1;
}

/** Every regular file under dir, counted the way the cap counts it. */
function countFiles(dir: string): number {
  let n = 0;
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    const st = statSync(path);
    if (st.isDirectory()) n += countFiles(path);
    else if (st.isFile()) n += 1;
  }
  return n;
}

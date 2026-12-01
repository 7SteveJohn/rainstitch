// Hand the static garden and its screenshots to the make.fun dossier builder.
// Node 22+ runs this TypeScript directly; no install or build step is needed.
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

const project = fileURLToPath(new URL('.', import.meta.url));
const destination = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');
mkdirSync(destination, { recursive: true });

cpSync(join(project, 'game'), join(destination, 'game'), { recursive: true, force: true });
const outputShots = join(destination, 'screenshots');
mkdirSync(outputShots, { recursive: true });
const projectShots = join(project, 'screenshots');
if (existsSync(projectShots)) {
  cpSync(projectShots, outputShots, { recursive: true, force: true });
}

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

writeFileSync(join(destination, 'dossier.json'), buildDossier(destination, caps));

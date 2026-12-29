// Fabrique les icônes PNG de l'app à partir de src/images/loir.svg : `npm run icones`.
// Edge (déjà présent sur Windows) fait le dessin, sans rien installer de plus.
// iPhone : pas de transparence, et pas de coins arrondis, car il les découpe lui-même.

import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
// Le dessin garde sa place dans le carré de 512 : on relit ses dimensions dans son « viewBox ».
const loir = readFileSync('src/images/loir.svg', 'utf8').replace(/viewBox="(\d+) (\d+) (\d+) (\d+)"/, 'x="$1" y="$2" width="$3" height="$4" $&');
const dossier = mkdtempSync(join(tmpdir(), 'icones-'));

for (const taille of [180, 192, 512]) {
  const page = join(dossier, `${taille}.html`);
  writeFileSync(
    page,
    `<body style="margin:0"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="${taille}" height="${taille}" style="display:block">
      <linearGradient id="nuit" x2="0" y2="1"><stop stop-color="#352747"/><stop offset="1" stop-color="#1d1528"/></linearGradient>
      <rect width="512" height="512" fill="url(#nuit)"/>${loir}</svg>`,
  );
  execFileSync(EDGE, [
    '--headless=new',
    '--hide-scrollbars',
    '--force-device-scale-factor=1',
    `--user-data-dir=${join(dossier, 'edge')}`,
    `--window-size=${taille},${taille}`,
    `--screenshot=${join(process.cwd(), 'public', `icone-${taille}.png`)}`,
    pathToFileURL(page).href,
  ], { stdio: 'ignore' });
}

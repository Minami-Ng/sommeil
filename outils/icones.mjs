// Fabrique les icônes PNG de l'app à partir de src/images/IconeZuzu.tsx : `npm run icones`.
// Vite lit le dessin, et Edge (déjà présent sur Windows) en fait des images, sans rien installer de plus.
// iPhone : pas de transparence, et pas de coins arrondis, car il les découpe lui-même.

import { execFile } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';

const vite = await createServer({ configFile: false, appType: 'custom', logLevel: 'error', server: { middlewareMode: true } });
const { IconeZuzu } = await vite.ssrLoadModule('/src/images/IconeZuzu.tsx');
const dessin = renderToStaticMarkup(createElement(IconeZuzu));
await vite.close();

const dossier = mkdtempSync(join(tmpdir(), 'icones-'));
await Promise.all(
  [180, 192, 512].map(async (taille) => {
    const page = join(dossier, `${taille}.html`);
    writeFileSync(page, `<style>body{margin:0}svg{display:block;width:${taille}px;height:${taille}px}</style>${dessin}`);
    await promisify(execFile)(EDGE, [
      '--headless=new',
      '--hide-scrollbars',
      '--force-device-scale-factor=1',
      `--user-data-dir=${join(dossier, `edge-${taille}`)}`,
      `--window-size=${taille},${taille}`,
      `--screenshot=${join(process.cwd(), 'public', `icone-${taille}.png`)}`,
      pathToFileURL(page).href,
    ]);
  }),
);

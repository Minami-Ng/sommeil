import { expect, test } from 'vitest';
import page from '../../index.html?raw';
import config from '../../vite.config.ts?raw';
import { BaseSommeil } from '../donnees/base';
import { ecrireSauvegarde, lireSauvegarde } from '../donnees/sauvegarde';
import { REGLAGES_PAR_DEFAUT } from '../domaine/types';
import styles from '../styles.css?raw';
import { t } from '.';

/** Tous les textes, y compris ceux qui attendent un nombre ou un nom. */
function tousLesTextes(x: unknown, chemin = 't'): [chemin: string, texte: string][] {
  if (typeof x === 'string') return [[chemin, x]];
  if (typeof x === 'function') return tousLesTextes((x as (...a: unknown[]) => unknown)(2, 3, 4), `${chemin}()`);
  if (typeof x === 'object' && x !== null) return Object.entries(x).flatMap(([cle, v]) => tousLesTextes(v, `${chemin}.${cle}`));
  return [];
}
const TEXTES = tousLesTextes(t).filter(([, texte]) => texte !== t.app.slogan);

test('aucune ligne ne peut être coupée avant ? ! : ; » ni après «', () => {
  expect(TEXTES.length).toBeGreaterThan(250);
  expect(TEXTES.filter(([, texte]) => / [?!:;»%]|« /.test(texte))).toEqual([]);
});

test('le gras est toujours refermé, et aucun texte n’est vide', () => {
  expect(TEXTES.filter(([, texte]) => texte.split('**').length % 2 === 0 || texte.trim() === '')).toEqual([]);
});

test('le nom et la couleur de fond sont les mêmes partout', () => {
  const fond = /--fond: (#[0-9a-f]{6});/.exec(styles)![1]!;
  expect(page).toContain(`<title>${t.app.nom}</title>`);
  expect(page).toContain(`name="apple-mobile-web-app-title" content="${t.app.nom}"`);
  expect(page).toContain(`name="theme-color" content="${fond}"`);
  for (const cle of ['name', 'short_name']) expect(config).toContain(`${cle}: '${t.app.nom}'`);
  for (const cle of ['background_color', 'theme_color']) expect(config).toContain(`${cle}: '${fond}'`);
});

test('changer de nom ne change ni la base, ni les sauvegardes', () => {
  expect(new BaseSommeil().name).toBe('sommeil');
  const fichier = ecrireSauvegarde({ nuits: [], reglages: REGLAGES_PAR_DEFAUT }, '2026-06-10');
  expect(JSON.parse(fichier).application).toBe('sommeil');
  expect(lireSauvegarde(fichier).ok).toBe(true);
});

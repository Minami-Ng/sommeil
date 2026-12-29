import { describe, expect, test } from 'vitest';
import { CONSEILS, type Conseil } from './conseils';
import { difficultesDurables, nuitDifficile, raisonsDeConsulter } from './consulter';
import { nuit } from './fabrique';
import { ajouterJours } from './temps';
import type { Nuit } from './types';

const JOUR = '2026-06-10';
const SANS = { respiration: null, somnolenceVolant: null };

test.each(Object.entries<Conseil>(CONSEILS))('%s : au moins une source, en https', (_, conseil) => {
  expect(conseil.sources.length).toBeGreaterThan(0);
  for (const s of conseil.sources) {
    expect(new URL(s.url).protocol).toBe('https:');
    expect(s.organisme && s.titre).toBeTruthy();
  }
});

describe('quand consulter', () => {
  /** `parSemaine[0]` = la semaine la plus récente ; la valeur = nombre de nuits difficiles. */
  const historique = (parSemaine: number[]): Nuit[] =>
    parSemaine.flatMap((difficiles, s) =>
      Array.from({ length: 7 }, (_, j) =>
        nuit({ dateReveil: ajouterJours(JOUR, -(7 * s + j)), minutesEndormissement: j < difficiles ? 45 : 10 }),
      ),
    );

  test('nuit difficile : au-delà de 30 minutes, pas à 30', () => {
    expect(nuitDifficile(nuit({ minutesEndormissement: 30 }))).toBe(false);
    expect(nuitDifficile(nuit({ minutesEndormissement: 31 }))).toBe(true);
    expect(nuitDifficile(nuit({ nombreReveils: 2, minutesReveils: 40 }))).toBe(true);
  });

  test.each<[string, number[], boolean]>([
    ['13 semaines à 3 nuits', Array(13).fill(3), true],
    ['13 semaines à 2 nuits', Array(13).fill(2), false],
    ['12 semaines seulement', Array(12).fill(5), false],
    ['une semaine calme au milieu', [3, 3, 3, 0, 3, 3, 3, 3, 3, 3, 3, 3, 3], true],
    ['une semaine calme au début', [...Array(12).fill(3), 0, 3], true],
    ['4 semaines calmes', [0, 0, 0, 0, 3, 3, 3, 3, 3, 3, 3, 3, 3], false],
    ['aucune nuit', [], false],
  ])('%s', (_, parSemaine, attendu) => {
    expect(difficultesDurables(historique(parSemaine), JOUR)).toBe(attendu);
  });

  test('les signes déclarés suffisent, « non » et « pas répondu » ne disent rien', () => {
    expect(raisonsDeConsulter([], SANS, JOUR)).toEqual([]);
    expect(raisonsDeConsulter([], { respiration: false, somnolenceVolant: false }, JOUR)).toEqual([]);
    expect(raisonsDeConsulter([], { respiration: true, somnolenceVolant: true }, JOUR)).toEqual([
      'consulter-volant',
      'consulter-respiration',
    ]);
  });
});

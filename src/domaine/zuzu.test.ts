import { describe, expect, test } from 'vitest';
import { nuit, nuitBlanche } from './fabrique';
import { nuitEnCours } from './soir';
import type { Heure, Nuit } from './types';
import { palierDuNid, zuzuApres, zuzuMaintenant, type Humeur, type Palier, type Parole } from './zuzu';

describe('sa réaction à une nuit notée', () => {
  test.each<[Nuit['qualite'], Humeur, Parole | null]>([
    [5, 'en-forme', 'en-forme'],
    [4, 'en-forme', 'en-forme'],
    [3, 'calme', 'calme'],
    [2, 'decoiffe', 'decoiffe'],
    [1, 'decoiffe', 'decoiffe'],
    [null, 'calme', null],
  ])('qualité %s -> %s', (qualite, humeur, parole) => {
    expect(zuzuApres(nuit({ qualite }))).toEqual({ humeur, parole });
  });

  test('seule la qualité ressentie compte, pas les heures ni les réveils', () => {
    const courte = { miseAuLit: '02:00', essaiDormir: '03:30', minutesEndormissement: 90, nombreReveils: 4, minutesReveils: 60 };
    for (const qualite of [1, 2, 3, 4, 5, null] as const) {
      expect(zuzuApres(nuit({ ...courte, qualite }))).toEqual(zuzuApres(nuit({ qualite })));
    }
  });

  test('nuit blanche : la même règle, et aucun commentaire sans réponse', () => {
    expect(zuzuApres(nuitBlanche())).toEqual({ humeur: 'calme', parole: null });
    expect(zuzuApres(nuitBlanche({ qualite: 1 }))).toEqual({ humeur: 'decoiffe', parole: 'decoiffe' });
  });
});

describe('Zuzu à l’accueil', () => {
  /** Coucher conseillé et lever habituel, écrans éteints une heure avant. */
  const a = (
    heure: Heure,
    notee: Nuit | undefined,
    { coucher = '23:30', lever = '07:30', attendreSomnolence = false, nombreDeNuits = 10, finDesEcrans = 60 } = {},
  ) =>
    zuzuMaintenant({
      heure,
      nombreDeNuits,
      nuit: notee,
      estLaNuit: nuitEnCours(heure, { coucher, lever }, notee !== undefined),
      soir: { coucher, finDesEcrans, attendreSomnolence },
    });
  const bonne = nuit({ qualite: 5 });

  test('sans nuit notée ce matin, il dort et propose de la noter', () => {
    expect(a('09:00', undefined)).toEqual({ humeur: 'endormi', parole: 'oubli' });
  });

  test('avant la toute première nuit, il dort sans rien dire', () => {
    expect(a('09:00', undefined, { nombreDeNuits: 0 })).toEqual({ humeur: 'endormi', parole: null });
    expect(a('23:00', undefined, { nombreDeNuits: 0 })).toEqual({ humeur: 'endormi', parole: null });
  });

  test.each<[Heure, Humeur, Parole | null]>([
    ['05:30', 'en-forme', 'en-forme'],
    ['12:00', 'en-forme', 'en-forme'],
    ['22:29', 'en-forme', 'en-forme'],
    ['22:30', 'baille', 'soir'],
    ['23:29', 'baille', 'soir'],
    ['23:30', 'endormi', null],
    ['00:15', 'endormi', null],
    ['04:59', 'endormi', null],
  ])('coucher à 23:30, bonne nuit notée : à %s, %s', (heure, humeur, parole) => {
    expect(a(heure, bonne)).toEqual({ humeur, parole });
  });

  test.each<[Heure, Humeur]>([
    ['23:14', 'en-forme'],
    ['23:15', 'baille'],
    ['00:00', 'baille'],
    ['00:29', 'baille'],
    ['00:30', 'endormi'],
  ])('coucher après minuit (0:30), écrans éteints 1 h 15 avant : à %s, %s', (heure, humeur) => {
    expect(a(heure, bonne, { coucher: '00:30', lever: '08:30', finDesEcrans: 75 }).humeur).toBe(humeur);
  });

  test('quand le plan dit d’attendre le sommeil, il bâille mais n’appelle pas au lit', () => {
    expect(a('23:00', bonne, { attendreSomnolence: true })).toEqual({ humeur: 'baille', parole: null });
  });

  test('sans coucher conseillé, pas de soirée', () => {
    const sansPlan = { nombreDeNuits: 2, nuit: bonne, soir: null };
    expect(zuzuMaintenant({ ...sansPlan, heure: '23:00', estLaNuit: false }).humeur).toBe('en-forme');
    expect(zuzuMaintenant({ ...sansPlan, heure: '01:00', estLaNuit: true })).toEqual({ humeur: 'endormi', parole: null });
  });
});

describe('son nid', () => {
  test.each<[number, Palier]>([
    [0, 'aucun'],
    [1, 'feuille'],
    [6, 'feuille'],
    [7, 'hamac'],
    [20, 'hamac'],
    [21, 'cabane'],
    [59, 'cabane'],
    [60, 'palais'],
    [1000, 'palais'],
  ])('%i nuits : %s', (nuits, palier) => {
    expect(palierDuNid(nuits)).toBe(palier);
  });

  test('une nuit de plus ne fait jamais reculer le nid', () => {
    const ordre: Palier[] = ['aucun', 'feuille', 'hamac', 'cabane', 'palais'];
    const rangs = Array.from({ length: 100 }, (_, n) => ordre.indexOf(palierDuNid(n)));
    expect(rangs).toEqual([...rangs].sort((x, y) => x - y));
  });
});

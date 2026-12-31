import { describe, expect, test } from 'vitest';
import { tempsDeSommeil } from './calculs';
import { nuit, nuitBlanche, semaine } from './fabrique';
import { nuitEnCours } from './soir';
import { enHeure } from './temps';
import type { Heure, Nuit, NuitDormie } from './types';
import { palierDuNid, zuzuApres, zuzuMaintenant, type Humeur, type Palier, type Parole } from './zuzu';

/** Une nuit de tant de minutes de sommeil, commencée à 22:00. */
function dormi(minutes: number, qualite: Nuit['qualite'] = null): NuitDormie {
  const reveil = enHeure(22 * 60 + minutes);
  return nuit({ miseAuLit: '22:00', essaiDormir: '22:00', minutesEndormissement: 0, reveilFinal: reveil, sortieDuLit: reveil, qualite });
}

describe('son commentaire sur une nuit notée', () => {
  test.each<[minutes: number, Parole]>([
    [60, 'moins-de-3h'],
    [179, 'moins-de-3h'],
    [180, 'moins-de-5h'],
    [299, 'moins-de-5h'],
    [300, 'moins-de-6h'],
    [359, 'moins-de-6h'],
    [360, 'moins-de-7h'],
    [419, 'moins-de-7h'],
    [420, 'belle'],
    [480, 'belle'],
    [540, 'belle'],
    [541, 'plus-de-9h'],
    [660, 'plus-de-9h'],
  ])('%i min de sommeil : %s', (minutes, parole) => {
    expect(tempsDeSommeil(dormi(minutes))).toBe(minutes);
    expect(zuzuApres(dormi(minutes), []).parole).toBe(parole);
  });

  test('nuit blanche : toujours le même mot, quelle que soit la qualité', () => {
    for (const qualite of [null, 1, 5] as const) {
      expect(zuzuApres(nuitBlanche({ qualite }), [])).toEqual({ humeur: 'decoiffe', parole: 'blanche', ecart: null });
    }
  });

  test('assez d’heures mais mal dormi : il ne dit jamais que c’est une belle nuit', () => {
    for (const minutes of [420, 480, 600]) {
      for (const qualite of [1, 2] as const) expect(zuzuApres(dormi(minutes, qualite), []).parole).toBe('compliquee');
    }
    expect(zuzuApres(dormi(480, 3), []).parole).toBe('tranquille');
    expect(zuzuApres(dormi(480, 5), []).parole).toBe('belle');
  });

  test('peu d’heures mais bien dormi : il le reconnaît, sauf sous 3 h', () => {
    expect(zuzuApres(dormi(200, 4), []).parole).toBe('court-mais-bon');
    expect(zuzuApres(dormi(350, 5), []).parole).toBe('court-mais-bon');
    expect(zuzuApres(dormi(120, 5), []).parole).toBe('moins-de-3h');
    expect(zuzuApres(dormi(350, 3), []).parole).toBe('moins-de-6h');
  });
});

describe('son humeur après une nuit notée', () => {
  test.each<[Nuit['qualite'], Humeur]>([
    [5, 'en-forme'],
    [4, 'en-forme'],
    [3, 'calme'],
    [2, 'decoiffe'],
    [1, 'decoiffe'],
    [null, 'calme'],
  ])('dès 5 h, la qualité ressentie décide : %s -> %s', (qualite, humeur) => {
    for (const minutes of [300, 400, 480, 600]) expect(zuzuApres(dormi(minutes, qualite), []).humeur).toBe(humeur);
  });

  test('sous 5 h, son air va avec ses mots', () => {
    for (const qualite of [null, 1, 3] as const) expect(zuzuApres(dormi(250, qualite), []).humeur).toBe('decoiffe');
    expect(zuzuApres(dormi(120, 5), []).humeur).toBe('decoiffe');
    expect(zuzuApres(dormi(250, 5), [])).toMatchObject({ humeur: 'en-forme', parole: 'court-mais-bon' });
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
      nuits: semaine('2026-06-10', Array<Heure>(nombreDeNuits).fill('23:00')),
      nuit: notee,
      estLaNuit: nuitEnCours(heure, { coucher, lever }, notee !== undefined),
      soir: { coucher, finDesEcrans, attendreSomnolence },
    });
  const bonne = nuit({ qualite: 5 });
  const OUBLI = { humeur: 'endormi', parole: 'oubli', ecart: null };
  const MUET = { humeur: 'endormi', parole: null, ecart: null };

  test('sans nuit notée ce matin, il dort et propose de la noter', () => {
    expect(a('09:00', undefined)).toEqual(OUBLI);
  });

  test('avant la toute première nuit, il dort sans rien dire', () => {
    expect(a('09:00', undefined, { nombreDeNuits: 0 })).toEqual(MUET);
    expect(a('23:00', undefined, { nombreDeNuits: 0 })).toEqual(MUET);
  });

  test.each<[Heure, Humeur, Parole | null]>([
    ['05:30', 'en-forme', 'belle'],
    ['12:00', 'en-forme', 'belle'],
    ['22:29', 'en-forme', 'belle'],
    ['22:30', 'baille', 'soir'],
    ['23:29', 'baille', 'soir'],
    ['23:30', 'endormi', null],
    ['00:15', 'endormi', null],
    ['04:59', 'endormi', null],
  ])('coucher à 23:30, bonne nuit notée : à %s, %s', (heure, humeur, parole) => {
    expect(a(heure, bonne)).toEqual({ humeur, parole, ecart: null });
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
    expect(a('23:00', bonne, { attendreSomnolence: true })).toEqual({ humeur: 'baille', parole: null, ecart: null });
  });

  test('l’écart avec d’habitude suit son commentaire, et disparaît le soir', () => {
    const longue = nuit({ miseAuLit: '22:00', essaiDormir: '22:00' });
    expect(a('09:00', longue)).toEqual({ humeur: 'calme', parole: 'belle', ecart: 60 });
    expect(a('23:00', longue).ecart).toBeNull();
  });

  test('sans coucher conseillé, pas de soirée', () => {
    const sansPlan = { nuits: [bonne], nuit: bonne, soir: null };
    expect(zuzuMaintenant({ ...sansPlan, heure: '23:00', estLaNuit: false }).humeur).toBe('en-forme');
    expect(zuzuMaintenant({ ...sansPlan, heure: '01:00', estLaNuit: true })).toEqual(MUET);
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

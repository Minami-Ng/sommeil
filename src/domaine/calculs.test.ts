import { describe, expect, test } from 'vitest';
import {
  decomposerRetard,
  ecartType,
  efficacite,
  nuitsDeLaPeriode,
  placerNuit,
  regularite,
  tempsAuLit,
  tempsDeSommeil,
} from './calculs';
import { nuit, nuitBlanche, semaine } from './fabrique';

describe('une nuit', () => {
  test('exemple complet, calculé à la main', () => {
    const n = nuit({
      miseAuLit: '23:15',
      essaiDormir: '23:45',
      minutesEndormissement: 20,
      nombreReveils: 2,
      minutesReveils: 25,
      reveilFinal: '07:30',
      sortieDuLit: '07:45',
    });
    expect(tempsAuLit(n)).toBe(510); // 23:15 -> 07:45 = 8 h 30
    expect(tempsDeSommeil(n)).toBe(420); // 7 h 45 - 20 min - 25 min = 7 h 00
    expect(efficacite(n)).toBeCloseTo(82.35, 2); // 420 / 510
  });

  test('coucher avant minuit', () => {
    const n = nuit({ miseAuLit: '23:30', essaiDormir: '23:30' });
    expect(placerNuit(n).essaiDormir.position).toBe(-30);
    expect(tempsDeSommeil(n)).toBe(435);
  });

  test('coucher après minuit', () => {
    const n = nuit({ miseAuLit: '00:30', essaiDormir: '00:30' });
    expect(placerNuit(n).essaiDormir.position).toBe(30);
    expect(tempsDeSommeil(n)).toBe(375);
  });

  test('au lit avant minuit, endormissement après minuit', () => {
    const n = nuit({ miseAuLit: '23:40', essaiDormir: '01:10' });
    expect(tempsAuLit(n)).toBe(440);
    expect(tempsDeSommeil(n)).toBe(335);
  });

  test('coucher à 4 h', () => {
    const n = nuit({
      miseAuLit: '04:00',
      essaiDormir: '04:00',
      reveilFinal: '11:30',
      sortieDuLit: '11:45',
    });
    expect(tempsAuLit(n)).toBe(465);
    expect(tempsDeSommeil(n)).toBe(435);
  });

  test('nuit blanche : 0 h de sommeil, efficacité non calculable', () => {
    expect(tempsDeSommeil(nuitBlanche())).toBe(0);
    expect(efficacite(nuitBlanche())).toBeNull();
  });
});

describe("changement d'heure à Paris en 2026", () => {
  const heures = { miseAuLit: '23:00', essaiDormir: '23:00', minutesEndormissement: 0 };

  test("passage à l'heure d'été (29 mars) : une heure de moins", () => {
    expect(tempsDeSommeil(nuit({ ...heures, dateReveil: '2026-03-28' }))).toBe(480);
    expect(tempsDeSommeil(nuit({ ...heures, dateReveil: '2026-03-29' }))).toBe(420);
    expect(tempsDeSommeil(nuit({ ...heures, dateReveil: '2026-03-30' }))).toBe(480);
  });

  test("passage à l'heure d'hiver (25 octobre) : une heure de plus", () => {
    expect(tempsDeSommeil(nuit({ ...heures, dateReveil: '2026-10-24' }))).toBe(480);
    expect(tempsDeSommeil(nuit({ ...heures, dateReveil: '2026-10-25' }))).toBe(540);
  });

  test('coucher à 4 h, après le changement : durée normale', () => {
    const tard = { miseAuLit: '04:00', essaiDormir: '04:00', reveilFinal: '11:00', sortieDuLit: '11:00' };
    expect(tempsAuLit(nuit({ ...tard, dateReveil: '2026-03-29' }))).toBe(420);
    expect(tempsAuLit(nuit({ ...tard, dateReveil: '2026-10-25' }))).toBe(420);
  });

  test("2 h 30 n'existe pas le 29 mars : comprise comme 3 h 30", () => {
    const n = nuit({ dateReveil: '2026-03-29', miseAuLit: '02:30', essaiDormir: '02:30', reveilFinal: '09:30', sortieDuLit: '09:30' });
    expect(tempsAuLit(n)).toBe(360);
  });

  test("l'horloge recule entre la mise au lit et l'essai : l'ordre reste bon", () => {
    // Au lit à 2 h 50 (heure d'été), essai à 2 h 10 (heure d'hiver), soit 20 minutes plus tard.
    const n = nuit({ dateReveil: '2026-10-25', miseAuLit: '02:50', essaiDormir: '02:10', reveilFinal: '09:10', sortieDuLit: '09:10' });
    expect(decomposerRetard(n, '02:00').auLitAvantEssai).toBe(20);
    expect(tempsAuLit(n)).toBe(440);
  });

  test("les horaires d'horloge ne bougent pas : la régularité n'est pas faussée", () => {
    const r = regularite(semaine('2026-03-31', Array(7).fill('23:00')), '2026-03-31');
    expect(r).toMatchObject({ nombreNuits: 7, coucher: 0, lever: 0 });
  });
});

describe('retard', () => {
  test('les trois morceaux restent séparés', () => {
    const n = nuit({ miseAuLit: '00:20', essaiDormir: '01:20', minutesEndormissement: 40 });
    expect(decomposerRetard(n, '23:50')).toEqual({
      miseAuLit: 30,
      auLitAvantEssai: 60,
      endormissement: 40,
    });
  });

  test('au lit en avance : écart négatif', () => {
    expect(decomposerRetard(nuit({ miseAuLit: '23:30' , essaiDormir: '23:30' }), '00:15').miseAuLit).toBe(-45);
  });
});

describe('une période', () => {
  test('nuit manquante : ignorée, ni comptée comme 0 ni remplacée', () => {
    const nuits = semaine('2026-06-10', Array(7).fill('23:00')).filter(
      (n) => n.dateReveil !== '2026-06-07',
    );
    expect(nuitsDeLaPeriode(nuits, '2026-06-10', 7)).toHaveLength(6);
    expect(regularite(nuits, '2026-06-10')!.nombreNuits).toBe(6);
  });

  test('7 jours = la date de fin et les 6 jours précédents', () => {
    const dates = nuitsDeLaPeriode(semaine('2026-06-10', Array(10).fill('23:00')), '2026-06-10', 7);
    expect(dates.map((n) => n.dateReveil)).toEqual([
      '2026-06-04', '2026-06-05', '2026-06-06', '2026-06-07', '2026-06-08', '2026-06-09', '2026-06-10',
    ]);
  });

  test('régularité de part et d’autre de minuit', () => {
    // Positions : -60, -30, 0, 30, 60. Écart-type (n - 1) = racine(9000 / 4) = 47,43
    const nuits = semaine('2026-06-10', ['23:00', '23:30', '00:00', '00:30', '01:00']);
    const r = regularite(nuits, '2026-06-10')!;
    expect(r.coucher).toBeCloseTo(47.43, 2);
    expect(r.lever).toBe(0);
  });

  test('la nuit blanche ne compte pas dans la régularité', () => {
    const nuits = [...semaine('2026-06-10', Array(4).fill('23:00')), nuitBlanche({ dateReveil: '2026-06-06' })];
    expect(regularite(nuits, '2026-06-10')!.nombreNuits).toBe(4);
  });

  test('moins de 4 nuits : pas de conclusion', () => {
    expect(regularite(semaine('2026-06-10', ['23:00', '23:30', '00:00']), '2026-06-10')).toBeNull();
  });

  test('écart-type identique à pandas', () => {
    expect(ecartType([2, 4, 4, 4, 5, 5, 7, 9])).toBeCloseTo(2.13809, 5);
    expect(ecartType([5])).toBeNull();
  });
});

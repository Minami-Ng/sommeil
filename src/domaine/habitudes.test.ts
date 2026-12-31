import { describe, expect, test } from 'vitest';
import { nuit, nuitBlanche, semaine } from './fabrique';
import { SOMMEIL_MINIMUM, ecartHabituel, sommeilPrevu } from './habitudes';

const DEMAIN = '2026-06-11';
/** Réveil à 7 h, 20 min sans dormir par nuit. */
const NUITS = semaine('2026-06-10', Array(5).fill('00:30'), {
  minutesEndormissement: 15,
  nombreReveils: 1,
  minutesReveils: 5,
  reveilFinal: '07:00',
  sortieDuLit: '07:20',
});

describe('ce que donne une heure de coucher avec le réveil habituel', () => {
  test.each([
    ['23:30', 430],
    ['22:40', 480],
    ['01:00', 340],
  ])('coucher à %s : %i min de sommeil', (coucher, minutes) => {
    expect(sommeilPrevu(NUITS, coucher, DEMAIN)).toMatchObject({ reveil: '07:00', minutes });
  });

  test('l’heure proposée laisse toujours le minimum conseillé', () => {
    for (let sansDormir = 0; sansDormir <= 90; sansDormir++) {
      const nuits = NUITS.map((n) => ({ ...n, minutesEndormissement: sansDormir, minutesReveils: 0 }));
      const { coucherConseille } = sommeilPrevu(nuits, '23:30', DEMAIN)!;
      expect(sommeilPrevu(nuits, coucherConseille, DEMAIN)!.minutes).toBeGreaterThanOrEqual(SOMMEIL_MINIMUM);
    }
    expect(sommeilPrevu(NUITS, '01:00', DEMAIN)!.coucherConseille).toBe('23:40');
  });

  test('sans nuit dormie, on ne prévoit rien', () => {
    expect(sommeilPrevu([], '23:30', DEMAIN)).toBeNull();
    expect(sommeilPrevu([nuitBlanche()], '23:30', DEMAIN)).toBeNull();
  });
});

describe('écart avec le sommeil habituel', () => {
  /** Les nuits d'avant font 6 h 10. */
  const derniere = (coucher: string) =>
    nuit({ dateReveil: DEMAIN, miseAuLit: coucher, essaiDormir: coucher, minutesEndormissement: 0, reveilFinal: '07:00' });

  test.each([
    ['00:20', 30],
    ['00:23', null],
    ['00:50', null],
    ['01:15', null],
    ['01:20', -30],
    ['22:50', 120],
    ['04:00', -190],
  ])('coucher à %s : %s min', (coucher, ecart) => {
    expect(ecartHabituel(NUITS, derniere(coucher))).toBe(ecart);
  });

  test('il faut 4 nuits dormies avant celle-ci, sans compter les suivantes', () => {
    const longue = derniere('22:50');
    expect(ecartHabituel(NUITS.slice(0, 4), longue)).toBe(120);
    expect(ecartHabituel(NUITS.slice(0, 3), longue)).toBeNull();
    expect(ecartHabituel([...NUITS.slice(0, 3), nuitBlanche(), longue], longue)).toBeNull();
    expect(ecartHabituel(NUITS, { ...longue, dateReveil: '2026-06-08' })).toBeNull();
  });

  test('une nuit exceptionnelle ne change pas l’habitude, et une nuit blanche ne se compare pas', () => {
    expect(ecartHabituel([...NUITS.slice(1), nuit({ reveilFinal: '12:00', dateReveil: '2026-06-01' })], derniere('22:50'))).toBe(120);
    expect(ecartHabituel(NUITS, nuitBlanche({ dateReveil: DEMAIN }))).toBeNull();
  });
});

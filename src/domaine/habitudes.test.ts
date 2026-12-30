import { describe, expect, test } from 'vitest';
import { nuitBlanche, semaine } from './fabrique';
import { SOMMEIL_MINIMUM, sommeilPrevu } from './habitudes';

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

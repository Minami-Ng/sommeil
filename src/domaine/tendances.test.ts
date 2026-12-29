import { describe, expect, test } from 'vitest';
import { activitesApresReveil, activitesAuLit, compter } from './activites';
import { estDormie } from './calculs';
import { inventerExemple } from './exemple';
import { nuit, nuitBlanche, semaine } from './fabrique';
import { joursDeTendance, matinDeWeekend, periodeDeDepart, resumer } from './tendances';
import { ajouterJours, ecartHoraire, enMinutes } from './temps';
import { estEnregistrable, verifierNuit } from './verification';

const FIN = '2026-06-10';
/** 23:00 -> 07:00, endormi en 15 min : 465 minutes de sommeil. */
const SOMMEIL = 465;
const dernier = (nuits: Parameters<typeof joursDeTendance>[0], cibles: Parameters<typeof joursDeTendance>[1] = []) =>
  joursDeTendance(nuits, cibles, FIN, 7).at(-1)!;

describe('une ligne par jour', () => {
  test('les jours sans nuit restent vides, ils ne valent pas zéro', () => {
    const jours = joursDeTendance([nuit(), nuit({ dateReveil: '2026-06-08' })], [], FIN, 7);
    expect(jours.map((j) => j.date)).toEqual([4, 5, 6, 7, 8, 9, 10].map((d) => `2026-06-${String(d).padStart(2, '0')}`));
    expect(jours.map((j) => j.sommeil)).toEqual([null, null, null, null, SOMMEIL, null, SOMMEIL]);
    expect(resumer(jours, 'sommeil')).toEqual({ valeur: SOMMEIL, nuits: 2 });
    expect(resumer(joursDeTendance([], [], FIN, 30), 'sommeil')).toEqual({ valeur: null, nuits: 0 });
  });

  test('nuit blanche : 0 minute de sommeil, mais ni coucher, ni endormissement, ni efficacité', () => {
    const j = dernier([nuitBlanche()]);
    expect([j.sommeil, j.coucher, j.lever, j.endormissement, j.efficacite]).toEqual([0, null, null, null, null]);
  });
});

describe('moyenne mobile sur 7 jours', () => {
  test('rien avec 3 nuits, une moyenne à partir de 4', () => {
    expect(dernier(semaine(FIN, ['23:00', '23:00', '23:00'])).sommeilMoyen).toBeNull();
    expect(dernier(semaine(FIN, ['22:00', '23:00', '23:00', '00:00'])).sommeilMoyen).toBe(SOMMEIL);
  });

  test('compte les nuits d’avant la période, mais pas au-delà de 7 jours', () => {
    const nuits = semaine(FIN, ['20:00', ...Array(7).fill('23:00')]);
    const jours = joursDeTendance(nuits, [], FIN, 7);
    expect(jours.at(-1)!.sommeilMoyen).toBe(SOMMEIL);
    // La veille, la nuit commencée à 20 h (3 h de plus) compte encore.
    expect(jours.at(-2)!.sommeilMoyen).toBeCloseTo(SOMMEIL + 180 / 7);
  });

  test('la nuit blanche compte pour 0 h de sommeil, pas dans l’efficacité', () => {
    const j = dernier([...semaine('2026-06-09', Array(4).fill('23:00')), nuitBlanche()]);
    expect(j.sommeilMoyen).toBe((SOMMEIL * 4) / 5);
    expect(j.efficaciteMoyenne).toBeCloseTo((SOMMEIL / 480) * 100);
  });
});

describe('retards, chacun de son côté', () => {
  const tardive = nuit({ miseAuLit: '23:40', essaiDormir: '00:10', minutesEndormissement: 25 });

  test('sans plan : pas de retard de mise au lit, les deux autres sont connus', () => {
    const j = dernier([tardive]);
    expect([j.retardMiseAuLit, j.avantExtinction, j.endormissement]).toEqual([null, 30, 25]);
  });

  test('comparé à la cible de cette nuit-là, pas à la dernière', () => {
    const cibles = [
      { depuis: '2026-06-01', coucher: '23:30', lever: '07:30' },
      { depuis: '2026-06-10', coucher: '23:00', lever: '07:15' },
    ];
    const jours = joursDeTendance([{ ...tardive, dateReveil: '2026-06-09' }, tardive], cibles, FIN, 7);
    expect(jours.slice(-2).map((j) => j.retardMiseAuLit)).toEqual([10, 40]);
    expect(jours.slice(-2).map((j) => [j.coucherCible, j.leverCible])).toEqual([[-30, 450], [-60, 435]]);
  });

  test('une cible après minuit reste après minuit', () => {
    const j = dernier([tardive], [{ depuis: FIN, coucher: '00:20', lever: '08:00' }]);
    expect([j.coucher, j.coucherCible, j.retardMiseAuLit]).toEqual([10, 20, -40]);
  });
});

test('week-end = matins de samedi et de dimanche', () => {
  // Le 10 juin 2026 est un mercredi.
  const semaineDuDix = [10, 11, 12, 13, 14, 15].map((d) => matinDeWeekend(`2026-06-${d}`));
  expect(semaineDuDix).toEqual([false, false, false, true, true, false]);
});

test('période de départ : 7 jours au début, puis 30', () => {
  expect(periodeDeDepart([], FIN)).toBe(7);
  expect(periodeDeDepart([nuit({ dateReveil: '2026-06-04' })], FIN)).toBe(7);
  expect(periodeDeDepart([nuit({ dateReveil: '2026-06-03' })], FIN)).toBe(30);
});

describe('exemple inventé', () => {
  const { nuits, reglages } = inventerExemple(FIN);

  test('toujours le même, valable, et assez varié pour essayer chaque graphique', () => {
    expect(inventerExemple(FIN)).toEqual({ nuits, reglages });
    for (const n of nuits) expect(estEnregistrable(verifierNuit(n, FIN))).toBe(true);
    const jours = joursDeTendance(nuits, reglages.cibles, FIN, 90);
    expect(jours.some((j) => j.nuit === null)).toBe(true);
    expect(jours.filter((j) => j.nuit?.type === 'blanche')).toHaveLength(1);
    expect(jours.every((j) => j.coucherCible !== null)).toBe(true);
    const dormies = nuits.filter(estDormie);
    const reponses = [nuits.map((n) => n.avantLit), dormies.map(activitesAuLit), nuits.map((n) => n.etats), dormies.map(activitesApresReveil)];
    for (const r of reponses) expect(Object.keys(compter<string>(r).parReponse).length).toBeGreaterThan(2);
  });

  test('il respecte les règles du plan : le coucher cible ne recule jamais', () => {
    expect(reglages.cibles.length).toBeGreaterThan(3);
    reglages.cibles.slice(1).forEach((c, i) => {
      expect(ecartHoraire(enMinutes(c.coucher), reglages.cibles[i]!.coucher)).toBeLessThanOrEqual(0);
    });
  });

  test('il se termine à la date demandée, même un autre jour', () => {
    const autre = ajouterJours(FIN, 200);
    expect(inventerExemple(autre).nuits.at(-1)!.dateReveil <= autre).toBe(true);
  });
});

import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { nuit, nuitBlanche, semaine } from '../domaine/fabrique';
import { FACTEURS_VIDES, REGLAGES_PAR_DEFAUT, type Nuit, type Reglages } from '../domaine/types';
import { BaseSommeil, changerReglages, effacerTout, lireReglages, lireTout, restaurer } from './base';
import { ecrireCSV } from './csv';
import { ecrireSauvegarde, lireSauvegarde, rappelSauvegarde } from './sauvegarde';

const NUITS: Nuit[] = [
  ...semaine('2026-06-09', ['23:00', '00:30', '04:00'], { reveilFinal: '11:00', sortieDuLit: '11:10' }),
  nuit({
    causes: ['occupe', 'au-lit-sans-dormir'],
    qualite: 2,
    note: 'Bruit, "voisins"\net chaleur é',
    facteurs: {
      dernierCafe: '16:30',
      alcool: false,
      sport: 'aucun',
      ecranDerniereHeure: true,
      siesteMinutes: 0,
      personnalises: { f1: true },
    },
  }),
  nuitBlanche({ dateReveil: '2026-06-11', causes: ['pas-sommeil'] }),
];
const REGLAGES: Reglages = {
  facteursPersonnalises: [{ id: 'f1', nom: 'Lecture', actif: true }],
  derniereSauvegarde: '2026-05-01',
};

describe('base de données et sauvegarde', () => {
  let b: BaseSommeil;
  beforeEach(() => {
    b = new BaseSommeil('test');
  });
  afterEach(() => b.delete());

  test('export, effacement puis import : tout revient à l’identique', async () => {
    await b.nuits.bulkAdd(NUITS);
    await changerReglages(REGLAGES, b);
    const fichier = ecrireSauvegarde(await lireTout(b), '2026-06-11');

    await effacerTout(b);
    expect(await lireTout(b)).toEqual({ nuits: [], reglages: REGLAGES_PAR_DEFAUT });

    const lecture = lireSauvegarde(fichier);
    if (!lecture.ok) throw new Error(lecture.erreur);
    await restaurer(lecture.contenu, b);
    expect(await lireTout(b)).toEqual({
      nuits: NUITS,
      reglages: { ...REGLAGES, derniereSauvegarde: '2026-06-11' },
    });
  });

  test('restaurer remplace les nuits déjà présentes, sans les mélanger', async () => {
    await b.nuits.bulkAdd([nuit({ qualite: 1 }), nuit({ dateReveil: '2026-06-20' })]);
    await changerReglages(REGLAGES, b);
    const contenu = { nuits: [nuit({ qualite: 5 })], reglages: REGLAGES_PAR_DEFAUT };
    await restaurer(contenu, b);
    expect(await lireTout(b)).toEqual(contenu);
  });

  test('un import qui échoue en route ne perd rien', async () => {
    await b.nuits.bulkAdd(NUITS);
    const enDouble = { nuits: [nuit(), nuit()], reglages: REGLAGES_PAR_DEFAUT };
    await expect(restaurer(enDouble, b)).rejects.toThrow();
    expect((await lireTout(b)).nuits).toEqual(NUITS);
  });

  test('réenregistrer la même date corrige la nuit sans la dupliquer', async () => {
    await b.nuits.put(nuit({ qualite: 2 }));
    await b.nuits.put(nuit({ qualite: 4 }));
    expect(await b.nuits.toArray()).toEqual([nuit({ qualite: 4 })]);
  });

  test('changer un réglage garde les autres', async () => {
    await changerReglages(REGLAGES, b);
    await changerReglages({ derniereSauvegarde: '2026-06-10' }, b);
    expect(await lireReglages(b)).toEqual({ ...REGLAGES, derniereSauvegarde: '2026-06-10' });
  });
});

describe('fichiers refusés', () => {
  const avec = (modifs: object) =>
    JSON.stringify({ ...JSON.parse(ecrireSauvegarde({ nuits: [nuit()], reglages: REGLAGES }, '2026-06-10')), ...modifs });

  test('le fichier de base est accepté', () => {
    expect(lireSauvegarde(avec({})).ok).toBe(true);
  });

  test.each<[string, string]>([
    ['pas du JSON', 'bonjour'],
    ['fichier tronqué', avec({}).slice(0, -20)],
    ['autre application', avec({ application: 'autre' })],
    ['version inconnue', avec({ version: 99 })],
    ['nuit incomplète', avec({ nuits: [{ dateReveil: '2026-06-10' }] })],
    ['mauvais type', avec({ nuits: [{ ...nuit(), minutesEndormissement: '15' }] })],
    ['nuit impossible', avec({ nuits: [nuit({ minutesEndormissement: 900 })] })],
    ['cause inconnue', avec({ nuits: [{ ...nuit(), causes: ['pluie'] }] })],
    ['date en double', avec({ nuits: [nuit(), nuit()] })],
    ['réglages absents', avec({ reglages: null })],
  ])('%s', (_, texte) => {
    expect(lireSauvegarde(texte).ok).toBe(false);
  });
});

describe('rappel de sauvegarde', () => {
  test.each<[string, string | null, string | null, number | null]>([
    ['aucune nuit : pas de rappel', null, null, null],
    ['aucune nuit mais une ancienne sauvegarde', null, '2026-01-01', null],
    ['13 jours : pas encore', '2026-05-01', '2026-05-28', null],
    ['14 jours : rappel', '2026-05-01', '2026-05-27', 14],
    ['jamais sauvegardé : compté depuis la première nuit', '2026-05-20', null, 21],
    ['jamais sauvegardé, début récent', '2026-06-05', null, null],
  ])('%s', (_, premiere, derniere, attendu) => {
    expect(rappelSauvegarde(premiere, derniere, '2026-06-10')).toBe(attendu);
  });
});

describe('CSV', () => {
  const lignes = (nuits: Nuit[]) => ecrireCSV(nuits, REGLAGES.facteursPersonnalises).split('\r\n');

  test('une nuit dormie : valeurs saisies et calculées, dans les bonnes colonnes', () => {
    const [entete, ligne] = lignes([nuit({ causes: ['occupe'], facteurs: { ...FACTEURS_VIDES, dernierCafe: 'aucun', alcool: true } })]);
    const cellules = ligne!.split(',');
    const lire = (nom: string) => cellules[entete!.replace('\uFEFF', '').split(',').indexOf(nom)];
    expect(cellules).toHaveLength(entete!.split(',').length);
    expect(lire('temps_sommeil_min')).toBe('465');
    expect(lire('temps_au_lit_min')).toBe('480');
    expect(lire('efficacite_pct')).toBe('97');
    expect([lire('cause_occupe'), lire('cause_au_lit_sans_dormir')]).toEqual(['1', '0']);
    expect([lire('cafe'), lire('cafe_heure'), lire('alcool'), lire('sport')]).toEqual(['0', '', '1', '']);
    expect(lire('facteur: Lecture')).toBe('');
  });

  test('guillemets, virgules et retours à la ligne dans une note', () => {
    expect(ecrireCSV([NUITS[3]!], [])).toContain('"Bruit, ""voisins""\net chaleur é"');
  });

  test('nuit blanche : 0 minute de sommeil, heures vides', () => {
    expect(lignes([nuitBlanche()])[1]).toMatch(/^2026-06-10,1,,,,,,,,,,0,,/);
  });
});

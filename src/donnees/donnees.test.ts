import 'fake-indexeddb/auto';
import { Dexie } from 'dexie';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { nuit, nuitBlanche, semaine } from '../domaine/fabrique';
import {
  APRES_REVEIL,
  AU_LIT,
  AVANT_LIT,
  ETATS,
  FACTEURS_VIDES,
  REGLAGES_PAR_DEFAUT,
  type Cible,
  type Nuit,
  type Reglages,
} from '../domaine/types';
import { coucherDepuisAncienObjectif } from './ancienBut';
import {
  BaseSommeil,
  changerReglages,
  effacerTout,
  lireReglages,
  lireTout,
  mettreLePlanAJour,
  restaurer,
} from './base';
import { ecrireCSV } from './csv';
import { NOM_BASE_EXEMPLE, effacerExemple, ouvrirExemple } from './exemple';
import { ecrireSauvegarde, lireSauvegarde, rappelSauvegarde } from './sauvegarde';

const NUITS: Nuit[] = [
  ...semaine('2026-06-09', ['23:00', '00:30', '04:00'], { reveilFinal: '11:00', sortieDuLit: '11:10' }),
  nuit({
    noteeLe: '2026-06-11',
    miseAuLit: '22:40',
    sortieDuLit: '07:25',
    avantLit: ['videos', 'travail'],
    auLit: ['reseaux'],
    etats: ['pas-sommeil', 'pensees'],
    plusTard: true,
    apresReveil: ['reseaux', 'bien-au-lit'],
    obligation: false,
    qualite: 2,
    note: 'Bruit, "voisins"\net chaleur é',
    facteurs: {
      dernierCafe: '16:30',
      alcool: false,
      sport: 'aucun',
      ecranDerniereHeure: null,
      siesteMinutes: 0,
      inhabituel: true,
      personnalises: { f1: true },
    },
  }),
  nuitBlanche({ dateReveil: '2026-06-11', avantLit: ['jeux'], etats: ['gene'], obligation: true }),
  // Une nuit d'avant les questions actuelles : ses réponses doivent traverser les sauvegardes.
  nuit({ dateReveil: '2026-06-12', causes: ['videos', 'au-lit-sans-dormir'], raisonsLever: ['reseaux', 'bien-au-lit'] }),
];
const REGLAGES: Reglages = {
  facteursPersonnalises: [{ id: 'f1', nom: 'Lecture', actif: true }],
  derniereSauvegarde: '2026-05-01',
  coucherSouhaite: '23:10',
  cibles: [
    { depuis: '2026-05-20', coucher: '00:45', lever: '08:30' },
    { depuis: '2026-05-28', coucher: '00:30', lever: '08:15' },
  ],
  finDesEcrans: 90,
  signes: { respiration: false, somnolenceVolant: null },
};
/** Les réglages des versions 2 à 4. */
const REGLAGES_V2 = {
  facteursPersonnalises: REGLAGES.facteursPersonnalises,
  derniereSauvegarde: REGLAGES.derniereSauvegarde,
  objectif: { dureeVisee: 480, leverSouhaite: '07:25' }, // 7 h 25 - 8 h - 15 min = 23 h 10
  cibles: REGLAGES.cibles,
  reponseLever: { jour: '2026-05-27', accepte: true },
  routine: { finActivites: 90, preparation: 20 },
  casesDuSoir: ['Volets fermés'],
  casesFaites: { jour: '2026-06-10', cases: ['Volets fermés'] },
  signes: REGLAGES.signes,
};
/** Des nuits telles que l'app les enregistrait, écrites en toutes lettres : ce passé ne change plus. */
const REPONSES_V4 = {
  commun: { noteeLe: '2026-06-12', avantLit: ['videos'], etats: ['pensees'], obligation: true },
  dormie: { auLit: ['reseaux'], plusTard: true, apresReveil: ['bien-au-lit'] },
};
const commun = (dateReveil: string, version: number) => ({
  dateReveil,
  fuseau: 'Europe/Paris',
  causes: version < 3 ? ['occupe', 'pas-sommeil'] : ['videos', 'au-lit-sans-dormir'],
  facteurs: {
    dernierCafe: '16:30',
    alcool: false,
    sport: 'aucun',
    ecranDerniereHeure: true,
    siesteMinutes: 0,
    personnalises: { f1: true },
    ...(version >= 4 && { inhabituel: false }),
  },
  qualite: 3,
  note: 'bruit',
  ...(version >= 4 && REPONSES_V4.commun),
});
const anciennesNuits = (version: number) => [
  {
    ...commun('2026-06-09', version),
    type: 'dormie',
    miseAuLit: '23:50',
    essaiDormir: '00:30',
    minutesEndormissement: 25,
    nombreReveils: 1,
    minutesReveils: 10,
    reveilFinal: '08:00',
    sortieDuLit: '08:20',
    ...(version >= 3 && { raisonsLever: ['reseaux'] }),
    ...(version >= 4 && REPONSES_V4.dormie),
  },
  { ...commun('2026-06-11', version), type: 'blanche' },
];
/** Les mêmes après la mise à jour : rien de perdu, et « pas répondu » aux nouvelles questions. */
const aJour = (version: number) => {
  if (version >= 4) return anciennesNuits(version);
  return anciennesNuits(version).map((n) => ({
    ...n,
    noteeLe: null,
    avantLit: [],
    etats: [],
    obligation: null,
    facteurs: { ...n.facteurs, inhabituel: null },
    ...(n.type === 'dormie' && {
      auLit: [],
      plusTard: null,
      apresReveil: [],
      raisonsLever: version >= 3 ? ['reseaux'] : [],
    }),
  }));
};

/** Ce que l'app enregistrait dans les réglages avant l'étape 5. */
const REGLAGES_V1 = {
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

test('deux réponses données en même temps sont gardées toutes les deux', async () => {
  const b = new BaseSommeil('course');
  await Promise.all([
    changerReglages((r) => ({ signes: { ...r.signes, respiration: true } }), b),
    changerReglages((r) => ({ signes: { ...r.signes, somnolenceVolant: false } }), b),
  ]);
  expect((await lireReglages(b)).signes).toEqual({ respiration: true, somnolenceVolant: false });
  await b.delete();
});

describe('mise à jour d’une ancienne base', () => {
  afterEach(() => Dexie.delete('ancienne'));

  /** Fabrique une base telle qu'une version publiée de l'app l'a laissée sur le téléphone. */
  const ancienneBase = async (version: number, reglages: object | null) => {
    const ancienne = new Dexie('ancienne');
    ancienne.version(version).stores({ nuits: 'dateReveil', reglages: 'cle' });
    await ancienne.table('nuits').bulkAdd(anciennesNuits(version));
    if (reglages) await ancienne.table('reglages').add({ ...reglages, cle: 'principal' });
    ancienne.close();
  };

  test.each<[number, object | null, Reglages]>([
    [1, REGLAGES_V1, { ...REGLAGES_PAR_DEFAUT, ...REGLAGES_V1 }],
    [1, null, REGLAGES_PAR_DEFAUT],
    [2, REGLAGES_V2, REGLAGES],
    [2, null, REGLAGES_PAR_DEFAUT],
    [3, REGLAGES_V2, REGLAGES],
    [3, null, REGLAGES_PAR_DEFAUT],
    [4, REGLAGES_V2, REGLAGES],
    [4, null, REGLAGES_PAR_DEFAUT],
  ])('depuis la version %i : aucune nuit ni aucun réglage perdu', async (version, avant, apres) => {
    await ancienneBase(version, avant);
    const b = new BaseSommeil('ancienne');
    expect(await lireTout(b)).toEqual({ nuits: aJour(version), reglages: apres });
    expect(b.verno).toBe(5);
    b.close();
  });

  test('rouvrir ne relance pas la mise à jour', async () => {
    await ancienneBase(1, REGLAGES_V1);
    const b = new BaseSommeil('ancienne');
    await changerReglages({ coucherSouhaite: '22:50' }, b);
    await b.nuits.put(nuit({ avantLit: ['reseaux'] }));
    b.close();
    const encore = new BaseSommeil('ancienne');
    expect((await lireReglages(encore)).coucherSouhaite).toBe('22:50');
    expect(await encore.nuits.get('2026-06-10')).toEqual(nuit({ avantLit: ['reseaux'] }));
    encore.close();
  });

  test.each<[number, object, Reglages]>([
    [1, REGLAGES_V1, { ...REGLAGES_PAR_DEFAUT, ...REGLAGES_V1 }],
    [2, REGLAGES_V2, REGLAGES],
    [3, REGLAGES_V2, REGLAGES],
    [4, REGLAGES_V2, REGLAGES],
  ])('un fichier de sauvegarde de version %i se restaure', (version, avant, reglages) => {
    const fichier = { application: 'sommeil', version, exporteLe: '2026-06-11', nuits: anciennesNuits(version), reglages: avant };
    expect(lireSauvegarde(JSON.stringify(fichier))).toEqual({ ok: true, contenu: { nuits: aJour(version), reglages } });
  });
});

test.each<[string, Parameters<typeof coucherDepuisAncienObjectif>[0], Cible[], string | null]>([
  ['rien de réglé : rien à convertir', null, [], null],
  ['lever à 7 h, 7 h 30 de sommeil', { dureeVisee: 450, leverSouhaite: '07:00' }, [], '23:15'],
  ['coucher conseillé plus tardif : le but reste devant', { dureeVisee: 450, leverSouhaite: '07:00' }, [{ depuis: '2026-06-01', coucher: '00:30', lever: '08:30' }], '23:15'],
  ['coucher conseillé déjà plus tôt : on le garde', { dureeVisee: 450, leverSouhaite: '08:00' }, [{ depuis: '2026-06-08', coucher: '23:45', lever: '08:00' }, { depuis: '2026-06-01', coucher: '00:30', lever: '08:30' }], '23:45'],
])('ancien objectif, %s', (_, objectif, cibles, attendu) => {
  expect(coucherDepuisAncienObjectif(objectif, cibles)).toBe(attendu);
});

describe('plan enregistré', () => {
  test('une seule ligne, même si la mise à jour part plusieurs fois en même temps', async () => {
    const b = new BaseSommeil('plan');
    await b.nuits.bulkAdd(semaine('2026-06-10', ['00:30', '00:30', '00:30', '00:30']));
    await changerReglages({ coucherSouhaite: '23:00' }, b);
    await Promise.all([1, 2, 3].map(() => mettreLePlanAJour('2026-06-10', b)));
    const { cibles, coucherSouhaite } = await lireReglages(b);
    expect(cibles).toEqual([{ depuis: '2026-06-11', coucher: '00:30', lever: '07:00' }]);
    expect(coucherSouhaite).toBe('23:00');
    await b.delete();
  });
});

test('l’exemple vit dans sa propre base et ne touche jamais aux vraies nuits', async () => {
  const vraie = new BaseSommeil(); // Le vrai nom de base, celui de l'app.
  await vraie.nuits.bulkAdd(NUITS);
  await changerReglages(REGLAGES, vraie);
  const avant = await lireTout(vraie);

  const exemple = await ouvrirExemple('2026-06-11');
  expect(exemple.nuits.length).toBeGreaterThan(60);
  expect(await ouvrirExemple('2026-06-11')).toEqual(exemple); // Rouvrir ne duplique rien.
  expect(await lireTout(vraie)).toEqual(avant);
  expect(NOM_BASE_EXEMPLE).not.toBe(vraie.name);

  await effacerExemple();
  expect(await Dexie.exists(NOM_BASE_EXEMPLE)).toBe(false);
  expect(await lireTout(vraie)).toEqual(avant);
  await vraie.delete();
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
    ['activité inconnue, avant le lit', avec({ nuits: [{ ...nuit(), avantLit: ['pluie'] }] })],
    ['activité inconnue, au lit', avec({ nuits: [{ ...nuit(), auLit: ['douche'] }] })],
    ['activité inconnue, au réveil', avec({ nuits: [{ ...nuit(), apresReveil: ['pluie'] }] })],
    ['état inconnu', avec({ nuits: [{ ...nuit(), etats: ['pluie'] }] })],
    ['réponses de la soirée absentes', avec({ nuits: [{ ...nuit(), avantLit: undefined }] })],
    ['oui / non illisible', avec({ nuits: [{ ...nuit(), plusTard: 'oui' }] })],
    ['obligation illisible', avec({ nuits: [{ ...nuit(), obligation: 1 }] })],
    ['nuit inhabituelle illisible', avec({ nuits: [{ ...nuit(), facteurs: { ...FACTEURS_VIDES, inhabituel: 'oui' } }] })],
    ['jour de saisie impossible', avec({ nuits: [{ ...nuit(), noteeLe: '2026-02-30' }] })],
    ['date en double', avec({ nuits: [nuit(), nuit()] })],
    ['réglages absents', avec({ reglages: null })],
    ['réglages incomplets', avec({ reglages: REGLAGES_V1 })],
    ['heure de coucher impossible', avec({ reglages: { ...REGLAGES, coucherSouhaite: '25:00' } })],
    ['fin des écrans absente', avec({ reglages: { ...REGLAGES, finDesEcrans: undefined } })],
    ['ancien lever impossible', avec({ version: 4, reglages: { ...REGLAGES_V2, objectif: { dureeVisee: 450, leverSouhaite: '25:00' } } })],
    ['cible illisible', avec({ reglages: { ...REGLAGES, cibles: [{ depuis: '2026-02-30', coucher: '00:30', lever: '08:00' }] } })],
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
    const [entete, ligne] = lignes([nuit({ facteurs: { ...FACTEURS_VIDES, dernierCafe: 'aucun', alcool: true } })]);
    const cellules = ligne!.split(',');
    const lire = (nom: string) => cellules[entete!.replace('\uFEFF', '').split(',').indexOf(nom)];
    expect(cellules).toHaveLength(entete!.split(',').length);
    expect(lire('temps_sommeil_min')).toBe('465');
    expect(lire('temps_au_lit_min')).toBe('480');
    expect(lire('efficacite_pct')).toBe('97');
    expect([lire('cafe'), lire('cafe_heure'), lire('alcool'), lire('sport')]).toEqual(['0', '', '1', '']);
    expect(lire('facteur: Lecture')).toBe('');
  });

  test('soirée et matin : 1 ou 0 si la question a une réponse, vide sinon', () => {
    const [entete, ...reste] = lignes([
      nuit({
        noteeLe: '2026-06-12',
        miseAuLit: '22:30',
        sortieDuLit: '07:20',
        avantLit: ['lecture'],
        auLit: ['reseaux'],
        etats: ['sommeil', 'pensees'],
        plusTard: true,
        apresReveil: ['videos'],
        obligation: false,
      }),
      nuit({ miseAuLit: '22:30', causes: ['occupe', 'pas-sommeil'], raisonsLever: ['reseaux'] }), // Ancienne nuit.
      nuitBlanche({ avantLit: ['jeux'] }),
    ]);
    const colonnes = entete!.split(',');
    const lire = (nom: string) => {
      expect(colonnes).toContain(nom);
      return reste.slice(0, 3).map((l) => l.split(',')[colonnes.indexOf(nom)]);
    };
    expect(lire('avant_lit_lecture')).toEqual(['1', '', '0']);
    expect(lire('au_lit_reseaux')).toEqual(['1', '', '']);
    expect(lire('ecran_avant_lit')).toEqual(['0', '', '1']);
    expect(lire('ecran_au_lit')).toEqual(['1', '', '']);
    expect(lire('ecran_soir')).toEqual(['1', '', '1']);
    expect(lire('etat_pensees')).toEqual(['1', '', '']);
    expect(lire('etat_pas_sommeil')).toEqual(['0', '', '']);
    expect(lire('eteint_plus_tard_que_voulu')).toEqual(['1', '', '']);
    expect(lire('au_lit_avant_essai_min')).toEqual(['30', '30', '']);
    expect(lire('au_lit_apres_reveil_min')).toEqual(['20', '0', '']);
    expect(lire('apres_reveil_videos')).toEqual(['1', '0', '']);
    expect(lire('apres_reveil_rien')).toEqual(['0', '1', '']); // Debout tout de suite.
    expect(lire('obligation_matin')).toEqual(['0', '', '']);
    expect(lire('notee_apres_jours')).toEqual(['2', '', '']);
    expect(lire('ancienne_question_retard')).toEqual(['', 'occupe | pas-sommeil', '']);
    expect(lire('ancienne_question_lever')).toEqual(['', 'reseaux', '']);
    const attendues = { avant_lit: AVANT_LIT, au_lit: AU_LIT, etat: ETATS, apres_reveil: APRES_REVEIL };
    for (const [prefixe, choix] of Object.entries(attendues)) {
      for (const c of choix) expect(colonnes).toContain(`${prefixe}_${c.replaceAll('-', '_')}`);
    }
    expect(new Set(colonnes).size).toBe(colonnes.length); // Aucun nom en double.
  });

  test('guillemets, virgules et retours à la ligne dans une note', () => {
    expect(ecrireCSV([NUITS[3]!], [])).toContain('"Bruit, ""voisins""\net chaleur é"');
  });

  test('nuit blanche : 0 minute de sommeil, heures vides', () => {
    expect(lignes([nuitBlanche()])[1]).toMatch(/^2026-06-10,1,,,,,,,,,,,0,,/);
  });
});

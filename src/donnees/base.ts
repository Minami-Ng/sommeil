// La base de données du navigateur (IndexedDB), pilotée avec Dexie.
//
// ATTENTION : à partir de l'étape 4, cette base contient de vraies nuits.
// Ne jamais modifier une version déjà publiée : en ajouter une avec sa migration et un test.

import { Dexie, type EntityTable } from 'dexie';
import { ciblesAJour } from '../domaine/soir';
import { REGLAGES_PAR_DEFAUT, type DateLocale, type Nuit, type Reglages } from '../domaine/types';
import { coucherDepuisAncienObjectif } from './ancienBut';
import type { Contenu } from './sauvegarde';

type LigneReglages = Reglages & { cle: 'principal' };

export class BaseSommeil extends Dexie {
  nuits!: EntityTable<Nuit, 'dateReveil'>;
  reglages!: EntityTable<LigneReglages, 'cle'>;

  constructor(nom = 'sommeil') {
    super(nom);
    this.version(1).stores({ nuits: 'dateReveil', reglages: 'cle' });
    // Étape 5 : objectif, plan, routine et signes. Les nuits ne sont pas touchées.
    // Valeurs écrites en toutes lettres : une migration publiée ne doit plus jamais changer.
    this.version(2).upgrade((t) =>
      t.table('reglages').toCollection().modify((ligne) => {
        Object.assign(ligne, {
          objectif: null,
          cibles: [],
          reponseLever: null,
          routine: { finActivites: 60, preparation: 30 },
          casesDuSoir: ['Jeu ou retouche arrêtés', 'Lumières baissées', 'Téléphone hors du lit'],
          casesFaites: null,
          signes: { respiration: null, somnolenceVolant: null },
        });
      }),
    );
    // Raisons du lever tardif : « pas répondu » pour les nuits déjà notées. Rien d'autre ne change.
    this.version(3).upgrade((t) =>
      t.table('nuits').toCollection().modify((nuit) => {
        if (nuit.type === 'dormie') nuit.raisonsLever = [];
      }),
    );
    // Questions neutres sur la soirée et le matin : « pas répondu » pour les nuits déjà notées.
    // Les anciennes réponses (causes, raisonsLever, ecranDerniereHeure) restent à leur place.
    this.version(4).upgrade((t) =>
      t.table('nuits').toCollection().modify((nuit) => {
        Object.assign(nuit, { noteeLe: null, avantLit: [], etats: [], obligation: null });
        nuit.facteurs.inhabituel = null;
        if (nuit.type === 'dormie') Object.assign(nuit, { auLit: [], plusTard: null, apresReveil: [] });
      }),
    );
    // Un seul but, « Je veux dormir à », à la place du lever et de la durée. La liste du soir disparaît.
    // Les nuits ne sont pas touchées.
    this.version(5).upgrade((t) =>
      t.table('reglages').toCollection().modify((ligne) => {
        ligne.coucherSouhaite = coucherDepuisAncienObjectif(ligne.objectif, ligne.cibles);
        ligne.finDesEcrans = ligne.routine.finActivites;
        for (const champ of ['objectif', 'reponseLever', 'routine', 'casesDuSoir', 'casesFaites']) delete ligne[champ];
      }),
    );
  }
}

export const base = new BaseSommeil();

export async function lireReglages(b: BaseSommeil = base): Promise<Reglages> {
  const ligne = await b.reglages.get('principal');
  if (!ligne) return REGLAGES_PAR_DEFAUT;
  const { cle: _cle, ...reglages } = ligne;
  return reglages;
}

/**
 * Si la nouvelle valeur dépend de l'ancienne, passer une fonction : elle reçoit les réglages
 * relus à l'instant, et deux appuis rapprochés ne s'écrasent pas.
 */
export async function changerReglages(
  modifs: Partial<Reglages> | ((actuels: Reglages) => Partial<Reglages>),
  b: BaseSommeil = base,
): Promise<void> {
  await b.transaction('rw', b.reglages, async () => {
    const actuels = await lireReglages(b);
    const nouveaux = typeof modifs === 'function' ? modifs(actuels) : modifs;
    await b.reglages.put({ ...actuels, ...nouveaux, cle: 'principal' });
  });
}

/**
 * Met le plan à jour pour la nuit qui vient. Lecture et écriture se font d'un bloc,
 * et relancer la fonction ne change rien de plus.
 */
export async function mettreLePlanAJour(jour: DateLocale, b: BaseSommeil = base): Promise<void> {
  await b.transaction('rw', b.nuits, b.reglages, async () => {
    const { nuits, reglages } = await lireTout(b);
    const cibles = ciblesAJour(nuits, reglages, jour);
    if (cibles) await changerReglages({ cibles }, b);
  });
}

export async function lireTout(b: BaseSommeil = base): Promise<Contenu> {
  return b.transaction('r', b.nuits, b.reglages, async () => ({
    nuits: await b.nuits.orderBy('dateReveil').toArray(),
    reglages: await lireReglages(b),
  }));
}

/** Remplace tout. En cas d'échec, rien n'est modifié : la transaction est annulée en entier. */
export async function restaurer(contenu: Contenu, b: BaseSommeil = base): Promise<void> {
  await b.transaction('rw', b.nuits, b.reglages, async () => {
    await b.nuits.clear();
    await b.reglages.clear();
    await b.nuits.bulkAdd(contenu.nuits);
    await b.reglages.add({ ...contenu.reglages, cle: 'principal' });
  });
}

export async function effacerTout(b: BaseSommeil = base): Promise<void> {
  await b.transaction('rw', b.nuits, b.reglages, async () => {
    await b.nuits.clear();
    await b.reglages.clear();
  });
}

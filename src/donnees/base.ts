// La base de données du navigateur (IndexedDB), pilotée avec Dexie.
//
// ATTENTION : à partir de l'étape 4, cette base contient de vraies nuits.
// Ne jamais modifier `version(1)` : ajouter `version(2)` avec sa migration et un test.

import { Dexie, type EntityTable } from 'dexie';
import { REGLAGES_PAR_DEFAUT, type Nuit, type Reglages } from '../domaine/types';
import type { Contenu } from './sauvegarde';

type LigneReglages = Reglages & { cle: 'principal' };

export class BaseSommeil extends Dexie {
  nuits!: EntityTable<Nuit, 'dateReveil'>;
  reglages!: EntityTable<LigneReglages, 'cle'>;

  constructor(nom = 'sommeil') {
    super(nom);
    this.version(1).stores({ nuits: 'dateReveil', reglages: 'cle' });
  }
}

export const base = new BaseSommeil();

export async function lireReglages(b: BaseSommeil = base): Promise<Reglages> {
  const ligne = await b.reglages.get('principal');
  if (!ligne) return REGLAGES_PAR_DEFAUT;
  const { cle: _cle, ...reglages } = ligne;
  return reglages;
}

export async function changerReglages(modifs: Partial<Reglages>, b: BaseSommeil = base): Promise<void> {
  await b.transaction('rw', b.reglages, async () => {
    await b.reglages.put({ ...(await lireReglages(b)), ...modifs, cle: 'principal' });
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

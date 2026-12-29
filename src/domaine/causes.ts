// Les causes de retard, regroupées en deux familles qui n'appellent pas les mêmes conseils.

import {
  ACTIVITES,
  ACTIVITES_DU_MATIN,
  CAUSES,
  RAISONS_LEVER,
  SANS_SOMMEIL,
  type Cause,
  type Nuit,
  type RaisonLever,
} from './types';

const COMPORTEMENT: readonly Cause[] = ACTIVITES;
const ENDORMISSEMENT: readonly Cause[] = SANS_SOMMEIL;
/** `occupe` en fait partie : sur les anciennes nuits, il voulait surtout dire « jeu ou téléphone ». */
const ECRANS: readonly Cause[] = ['videos', 'reseaux', 'jeux', 'messages', 'occupe'];
const DU_MATIN: readonly RaisonLever[] = ACTIVITES_DU_MATIN;

export interface Familles {
  /** J'étais occupé. */
  comportement: boolean;
  /** J'ai eu du mal à m'endormir. */
  endormissement: boolean;
}

/** Une même nuit peut appartenir aux deux familles. */
export function famillesDeCauses(causes: readonly Cause[]): Familles {
  return {
    comportement: causes.some((c) => COMPORTEMENT.includes(c)),
    endormissement: causes.some((c) => ENDORMISSEMENT.includes(c)),
  };
}

/** Le conseil d'arrêter les écrans n'a pas de sens pour un livre ou une soirée entre amis. */
export function retardeParUnEcran(causes: readonly Cause[]): boolean {
  return causes.some((c) => ECRANS.includes(c));
}

export function activiteDuMatin(raison: RaisonLever): boolean {
  return DU_MATIN.includes(raison);
}

/** « Rien » exclut les autres réponses. Un second appui retire la réponse. */
export function basculerRaison<T extends string>(raisons: readonly T[], raison: T): T[] {
  if (raisons.includes(raison)) return raisons.filter((r) => r !== raison);
  if (raison === 'rien') return [raison];
  return [...raisons.filter((r) => r !== 'rien'), raison];
}

export interface Comptage<T extends string> {
  /** Nuits où la question a reçu une réponse. C'est la base des pourcentages. */
  nombreNuits: number;
  parRaison: Record<T, number>;
}

function compter<T extends string>(choix: readonly T[], reponses: readonly (readonly T[])[]): Comptage<T> {
  const repondues = reponses.filter((r) => r.length > 0);
  return {
    nombreNuits: repondues.length,
    parRaison: Object.fromEntries(
      choix.map((c) => [c, repondues.filter((r) => r.includes(c)).length]),
    ) as Record<T, number>,
  };
}

export interface RepartitionCauses extends Comptage<Cause> {
  comportement: number;
  endormissement: number;
  /** Nuits comptées dans les deux familles : le total peut donc dépasser 100 %. */
  lesDeux: number;
}

export function repartitionCauses(nuits: readonly Nuit[]): RepartitionCauses {
  const familles = nuits.map((n) => famillesDeCauses(n.causes));
  return {
    ...compter(CAUSES, nuits.map((n) => n.causes)),
    comportement: familles.filter((f) => f.comportement).length,
    endormissement: familles.filter((f) => f.endormissement).length,
    lesDeux: familles.filter((f) => f.comportement && f.endormissement).length,
  };
}

/** Une nuit blanche n'a pas de réveil : elle ne compte pas. */
export function repartitionLever(nuits: readonly Nuit[]): Comptage<RaisonLever> {
  return compter(RAISONS_LEVER, nuits.flatMap((n) => (n.type === 'dormie' ? [n.raisonsLever] : [])));
}

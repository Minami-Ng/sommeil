// Ce qu'on fait avant de dormir et après le réveil, noté chaque jour, même après une bonne nuit :
// sans les bons soirs, on ne pourrait rien comparer.

import { estDormie } from './calculs';
import {
  SUR_ECRAN,
  type ApresReveil,
  type AuLit,
  type AvantLit,
  type Cause,
  type Etat,
  type Nuit,
  type NuitDormie,
} from './types';

const ECRANS: readonly string[] = SUR_ECRAN;
/** Anciennes réponses : `occupe` y voulait surtout dire « jeu ou téléphone ». */
const ANCIENS_ECRANS: readonly Cause[] = [...SUR_ECRAN, 'occupe'];

/** `null` = pas répondu. */
function avecEcran(activites: readonly (AvantLit | AuLit)[]): boolean | null {
  return activites.length === 0 ? null : activites.some((a) => ECRANS.includes(a));
}

/** Lumière éteinte dès la mise au lit : il n'y a rien eu entre les deux, la question n'est pas posée. */
export function activitesAuLit(nuit: NuitDormie): AuLit[] {
  return nuit.miseAuLit === nuit.essaiDormir ? ['rien'] : nuit.auLit;
}

/** Même principe : debout dès le réveil. « Debout tout de suite » peut aussi se répondre : même sens, même valeur. */
export function activitesApresReveil(nuit: NuitDormie): ApresReveil[] {
  return nuit.reveilFinal === nuit.sortieDuLit ? ['rien'] : nuit.apresReveil;
}

export function ecranAvantLit(nuit: Nuit): boolean | null {
  return avecEcran(nuit.avantLit);
}

export function ecranAuLit(nuit: NuitDormie): boolean | null {
  return avecEcran(activitesAuLit(nuit));
}

/** Avant le lit ou dedans. Les anciennes nuits ont répondu à une question directe. */
export function ecranLeSoir(nuit: Nuit): boolean | null {
  const reponses = [ecranAvantLit(nuit), estDormie(nuit) ? ecranAuLit(nuit) : null];
  if (reponses.includes(true)) return true;
  return reponses.includes(null) ? nuit.facteurs.ecranDerniereHeure : false;
}

/** Un écran ne pose problème que si la lumière s'est éteinte plus tard que voulu. */
export function retardeParUnEcran(nuit: NuitDormie): boolean {
  if (nuit.causes.some((c) => ANCIENS_ECRANS.includes(c))) return true;
  return nuit.plusTard === true && ecranLeSoir(nuit) === true;
}

/** « Rien » exclut les autres réponses. Un second appui retire la réponse. */
export function basculer<T extends string>(reponses: readonly T[], choix: T): T[] {
  if (reponses.includes(choix)) return reponses.filter((r) => r !== choix);
  if (choix === 'rien') return [choix];
  return [...reponses.filter((r) => r !== 'rien'), choix];
}

const CONTRAIRES: Partial<Record<Etat, Etat>> = { sommeil: 'pas-sommeil', 'pas-sommeil': 'sommeil' };

/** Avoir sommeil et ne pas avoir sommeil s'excluent. Le reste se cumule. */
export function basculerEtat(etats: readonly Etat[], choix: Etat): Etat[] {
  return basculer(etats.filter((e) => e !== CONTRAIRES[choix]), choix);
}

export function etatContradictoire(etats: readonly Etat[]): boolean {
  return etats.includes('sommeil') && etats.includes('pas-sommeil');
}

export interface Comptage<T extends string> {
  /** Nuits où la question a reçu une réponse. */
  nombreNuits: number;
  parReponse: Partial<Record<T, number>>;
}

export function compter<T extends string>(reponses: readonly (readonly T[])[]): Comptage<T> {
  const parReponse: Partial<Record<T, number>> = {};
  for (const r of reponses.flat()) parReponse[r] = (parReponse[r] ?? 0) + 1;
  return { nombreNuits: reponses.filter((r) => r.length > 0).length, parReponse };
}

// Calculs sur une nuit, puis sur une période.

import {
  ajouterJours,
  dernierAvant,
  dureeEnMinutes,
  ecartHoraire,
  premierApres,
  repereLeJour,
  type Repere,
} from './temps';
import type { DateLocale, Heure, Nuit, NuitDormie } from './types';

/** En dessous de ce nombre de nuits sur 7 jours, on ne conclut rien. */
export const NUITS_MINIMUM = 4;

// --- Une nuit ---

export interface NuitPlacee {
  miseAuLit: Repere;
  essaiDormir: Repere;
  reveilFinal: Repere;
  sortieDuLit: Repere;
}

/**
 * Retrouve le jour de chaque heure, en partant du réveil et en remontant le temps.
 * C'est ce qui permet de saisir 23:30, 00:30 ou 04:00 sans jamais demander la date.
 */
export function placerNuit(nuit: NuitDormie): NuitPlacee {
  const { dateReveil, fuseau } = nuit;
  const reveilFinal = repereLeJour(dateReveil, nuit.reveilFinal, fuseau);
  const essaiDormir = dernierAvant(nuit.essaiDormir, reveilFinal, dateReveil, fuseau);
  const miseAuLit = dernierAvant(nuit.miseAuLit, essaiDormir, dateReveil, fuseau);
  const sortieDuLit = premierApres(nuit.sortieDuLit, reveilFinal, dateReveil, fuseau);
  return { miseAuLit, essaiDormir, reveilFinal, sortieDuLit };
}

/** Temps au lit = sortie du lit - mise au lit. */
export function tempsAuLit(nuit: NuitDormie): number {
  const { miseAuLit, sortieDuLit } = placerNuit(nuit);
  return dureeEnMinutes(miseAuLit, sortieDuLit);
}

/** Temps de sommeil = réveil final - heure d'essai - endormissement - réveils. Nuit blanche = 0. */
export function tempsDeSommeil(nuit: Nuit): number {
  if (nuit.type === 'blanche') return 0;
  const { essaiDormir, reveilFinal } = placerNuit(nuit);
  return (
    dureeEnMinutes(essaiDormir, reveilFinal) - nuit.minutesEndormissement - nuit.minutesReveils
  );
}

/** Efficacité = temps de sommeil / temps au lit x 100. `null` si elle n'est pas calculable. */
export function efficacite(nuit: Nuit): number | null {
  if (nuit.type === 'blanche') return null;
  const auLit = tempsAuLit(nuit);
  return auLit > 0 ? (tempsDeSommeil(nuit) / auLit) * 100 : null;
}

export interface Retard {
  /** Écart entre la mise au lit et l'heure cible. Négatif = au lit en avance. */
  miseAuLit: number;
  /** Temps passé au lit avant d'essayer de dormir (téléphone…) : côté « occupé ». */
  auLitAvantEssai: number;
  /** Temps mis à s'endormir : côté « du mal à m'endormir ». */
  endormissement: number;
}

/** Les trois morceaux du retard, jamais additionnés : ils n'appellent pas les mêmes conseils. */
export function decomposerRetard(nuit: NuitDormie, coucherCible: Heure): Retard {
  const { miseAuLit, essaiDormir } = placerNuit(nuit);
  return {
    miseAuLit: ecartHoraire(miseAuLit.position, coucherCible),
    auLitAvantEssai: dureeEnMinutes(miseAuLit, essaiDormir),
    endormissement: nuit.minutesEndormissement,
  };
}

// --- Une période ---

/** Nuits des N derniers jours, date de fin comprise. Les nuits manquantes sont ignorées. */
export function nuitsDeLaPeriode(nuits: readonly Nuit[], fin: DateLocale, jours: number): Nuit[] {
  const debut = ajouterJours(fin, 1 - jours);
  return nuits
    .filter((n) => n.dateReveil >= debut && n.dateReveil <= fin)
    .sort((a, b) => a.dateReveil.localeCompare(b.dateReveil));
}

export function estDormie(nuit: Nuit): nuit is NuitDormie {
  return nuit.type === 'dormie';
}

export function moyenne(valeurs: readonly number[]): number | null {
  if (valeurs.length === 0) return null;
  return valeurs.reduce((somme, v) => somme + v, 0) / valeurs.length;
}

/** Écart-type d'échantillon (division par n - 1), comme `Series.std()` dans pandas. */
export function ecartType(valeurs: readonly number[]): number | null {
  const m = moyenne(valeurs);
  if (m === null || valeurs.length < 2) return null;
  const sommeDesCarres = valeurs.reduce((somme, v) => somme + (v - m) ** 2, 0);
  return Math.sqrt(sommeDesCarres / (valeurs.length - 1));
}

export interface Regularite {
  nombreNuits: number;
  /** Écart-type de l'heure où j'ai essayé de dormir, en minutes. */
  coucher: number;
  /** Écart-type de l'heure de sortie du lit, en minutes. */
  lever: number;
}

/** Régularité sur 7 jours. `null` s'il y a trop peu de nuits pour conclure. */
export function regularite(nuits: readonly Nuit[], fin: DateLocale): Regularite | null {
  const placees = nuitsDeLaPeriode(nuits, fin, 7).filter(estDormie).map(placerNuit);
  if (placees.length < NUITS_MINIMUM) return null;
  return {
    nombreNuits: placees.length,
    coucher: ecartType(placees.map((p) => p.essaiDormir.position))!,
    lever: ecartType(placees.map((p) => p.sortieDuLit.position))!,
  };
}

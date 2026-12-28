// Heures habituelles, pour préremplir la saisie du matin.

import { estDormie, placerNuit } from './calculs';
import { enHeure } from './temps';
import type { DateLocale, Heure, Nuit } from './types';

const NUITS_REGARDEES = 14;
const ARRONDI = 5;

export interface Habitudes {
  miseAuLit: Heure;
  essaiDormir: Heure;
  reveilFinal: Heure;
  sortieDuLit: Heure;
  cafe: Heure;
  sport: Heure;
}

/** Valeurs de départ neutres, tant qu'aucune nuit n'est enregistrée. */
const SANS_HISTORIQUE: Habitudes = {
  miseAuLit: '23:30',
  essaiDormir: '23:30',
  reveilFinal: '07:30',
  sortieDuLit: '07:30',
  cafe: '14:00',
  sport: '18:00',
};

/**
 * Heure du milieu (médiane) des 14 dernières nuits avant la date donnée.
 * Contrairement à la moyenne, elle n'est pas déplacée par une nuit exceptionnelle.
 */
export function heuresHabituelles(nuits: readonly Nuit[], avant: DateLocale): Habitudes {
  const recentes = nuits
    .filter((n) => n.dateReveil < avant)
    .sort((a, b) => b.dateReveil.localeCompare(a.dateReveil))
    .slice(0, NUITS_REGARDEES);
  const facteurs = recentes.map((n) => n.facteurs);
  const cafe = facteurs.map((f) => f.dernierCafe).find(estUneHeure) ?? SANS_HISTORIQUE.cafe;
  const sport = facteurs.map((f) => f.sport).find(estUneHeure) ?? SANS_HISTORIQUE.sport;

  const placees = recentes.filter(estDormie).map(placerNuit);
  if (placees.length === 0) return { ...SANS_HISTORIQUE, cafe, sport };
  const habituelle = (champ: keyof (typeof placees)[number]) =>
    enHeure(Math.round(mediane(placees.map((p) => p[champ].position)) / ARRONDI) * ARRONDI);
  return {
    miseAuLit: habituelle('miseAuLit'),
    essaiDormir: habituelle('essaiDormir'),
    reveilFinal: habituelle('reveilFinal'),
    sortieDuLit: habituelle('sortieDuLit'),
    cafe,
    sport,
  };
}

function estUneHeure(valeur: string | null): valeur is Heure {
  return valeur !== null && valeur !== 'aucun';
}

function mediane(valeurs: readonly number[]): number {
  const triees = [...valeurs].sort((a, b) => a - b);
  const milieu = Math.floor(triees.length / 2);
  return triees.length % 2 === 1 ? triees[milieu]! : (triees[milieu - 1]! + triees[milieu]!) / 2;
}

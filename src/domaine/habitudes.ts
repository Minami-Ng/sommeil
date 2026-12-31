// Heures habituelles, pour préremplir la saisie du matin et prévoir la durée du sommeil.

import { NUITS_MINIMUM, estDormie, placerNuit, tempsDeSommeil } from './calculs';
import { MINUTES_PAR_JOUR, enHeure, enMinutes } from './temps';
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
  const recentes = dernieresNuits(nuits, avant);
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

/** Le minimum conseillé aux adultes, voir conseils.ts. */
export const SOMMEIL_MINIMUM = 420;

export interface SommeilPrevu {
  reveil: Heure;
  /** Temps de sommeil, arrondi à 5 minutes. */
  minutes: number;
  /** Heure de coucher qui laisse le minimum conseillé. */
  coucherConseille: Heure;
}

/**
 * Ce que donne une heure de coucher avec le réveil habituel, une fois retirés le temps
 * pour s'endormir et les réveils de la nuit. `null` sans aucune nuit dormie.
 */
export function sommeilPrevu(nuits: readonly Nuit[], coucher: Heure, avant: DateLocale): SommeilPrevu | null {
  const dormies = dernieresNuits(nuits, avant).filter(estDormie);
  if (dormies.length === 0) return null;
  const reveil = heuresHabituelles(nuits, avant).reveilFinal;
  const sansDormir = mediane(dormies.map((n) => n.minutesEndormissement + n.minutesReveils));
  const auLit = (enMinutes(reveil) - enMinutes(coucher) + MINUTES_PAR_JOUR) % MINUTES_PAR_JOUR;
  return {
    reveil,
    minutes: Math.max(0, Math.round((auLit - sansDormir) / ARRONDI) * ARRONDI),
    coucherConseille: enHeure(Math.floor((enMinutes(reveil) - SOMMEIL_MINIMUM - sansDormir) / ARRONDI) * ARRONDI),
  };
}

/** Un écart plus petit ne se remarque pas : il change tous les jours. */
const ECART_NOTABLE = 30;

/**
 * Minutes de sommeil en plus (ou en moins, négatif) que d'habitude : la médiane des 14 nuits d'avant, à 5 minutes près.
 * `null` si l'écart est petit, après une nuit blanche, ou avec moins de 4 nuits dormies pour comparer.
 */
export function ecartHabituel(nuits: readonly Nuit[], nuit: Nuit): number | null {
  const avant = dernieresNuits(nuits, nuit.dateReveil).filter(estDormie);
  if (!estDormie(nuit) || avant.length < NUITS_MINIMUM) return null;
  const ecart = Math.round((tempsDeSommeil(nuit) - mediane(avant.map(tempsDeSommeil))) / ARRONDI) * ARRONDI;
  return Math.abs(ecart) >= ECART_NOTABLE ? ecart : null;
}

function dernieresNuits(nuits: readonly Nuit[], avant: DateLocale): Nuit[] {
  return nuits
    .filter((n) => n.dateReveil < avant)
    .sort((a, b) => b.dateReveil.localeCompare(a.dateReveil))
    .slice(0, NUITS_REGARDEES);
}

function estUneHeure(valeur: string | null): valeur is Heure {
  return valeur !== null && valeur !== 'aucun';
}

function mediane(valeurs: readonly number[]): number {
  const triees = [...valeurs].sort((a, b) => a - b);
  const milieu = Math.floor(triees.length / 2);
  return triees.length % 2 === 1 ? triees[milieu]! : (triees[milieu - 1]! + triees[milieu]!) / 2;
}

// Jusqu'au 30 décembre 2026, on réglait une heure de lever et une durée de sommeil.
// Il n'y a plus qu'une heure de coucher : cette conversion sert à la mise à jour de la base
// et à la lecture des anciennes sauvegardes. PUBLIÉE = FIGÉE, elle ne doit plus changer.

import { ecartHoraire, enHeure, enMinutes } from '../domaine/temps';
import type { Cible, Heure } from '../domaine/types';

export interface AncienObjectif {
  dureeVisee: number;
  leverSouhaite: Heure;
}

/** Temps compté pour s'endormir. */
const ENDORMISSEMENT = 15;

/**
 * L'heure de coucher qui permettait la durée visée avant le lever souhaité.
 * Si le coucher conseillé était déjà plus tôt, on le garde : la mise à jour ne retarde personne.
 */
export function coucherDepuisAncienObjectif(objectif: AncienObjectif | null, cibles: readonly Cible[]): Heure | null {
  if (!objectif) return null;
  const coucher = enHeure(enMinutes(objectif.leverSouhaite) - objectif.dureeVisee - ENDORMISSEMENT);
  const derniere = cibles.reduce<Cible | null>((d, c) => (d === null || c.depuis >= d.depuis ? c : d), null);
  return derniere && ecartHoraire(enMinutes(derniere.coucher), coucher) < 0 ? derniere.coucher : coucher;
}

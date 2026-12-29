// Quand suggérer d'en parler à un médecin. Ce n'est jamais un diagnostic.

import { estDormie, nuitsDeLaPeriode } from './calculs';
import type { IdConseil } from './conseils';
import { ajouterJours } from './temps';
import type { DateLocale, Nuit, Signes } from './types';

const LONG = 30;
const NUITS_PAR_SEMAINE = 3;
/** Trois mois = 13 semaines. On en tolère 3 moins difficiles, ou pas notées. */
const SEMAINES = 13;
const SEMAINES_DIFFICILES = 10;

/** Nuit difficile : plus de 30 min pour s'endormir, ou plus de 30 min de réveils. */
export function nuitDifficile(nuit: Nuit): boolean {
  return estDormie(nuit) && (nuit.minutesEndormissement > LONG || nuit.minutesReveils > LONG);
}

/** Difficultés au moins 3 nuits par semaine pendant 3 mois. */
export function difficultesDurables(nuits: readonly Nuit[], jour: DateLocale): boolean {
  const difficiles = nuits.filter(nuitDifficile);
  const semaines = Array.from({ length: SEMAINES }, (_, i) =>
    nuitsDeLaPeriode(difficiles, ajouterJours(jour, -7 * i), 7),
  ).filter((s) => s.length >= NUITS_PAR_SEMAINE);
  // Dix semaines ne font pas trois mois : il faut aussi des nuits difficiles vers le début.
  const debut = nuitsDeLaPeriode(difficiles, ajouterJours(jour, -7 * (SEMAINES - 1)), 14);
  return semaines.length >= SEMAINES_DIFFICILES && debut.length > 0;
}

export function raisonsDeConsulter(nuits: readonly Nuit[], signes: Signes, jour: DateLocale): IdConseil[] {
  const raisons: IdConseil[] = [];
  if (signes.somnolenceVolant) raisons.push('consulter-volant');
  if (signes.respiration) raisons.push('consulter-respiration');
  if (difficultesDurables(nuits, jour)) raisons.push('consulter-insomnie');
  return raisons;
}

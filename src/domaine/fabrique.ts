// Fabrique de nuits FICTIVES pour les tests. Aucune ne vient de vraies données.

import { ajouterJours } from './temps';
import type { DateLocale, Facteurs, NuitBlanche, NuitDormie } from './types';

export const FACTEURS_VIDES: Facteurs = {
  dernierCafe: null,
  alcool: null,
  sport: null,
  ecranDerniereHeure: null,
  siesteMinutes: null,
  personnalises: {},
};

const COMMUN = {
  dateReveil: '2026-06-10',
  fuseau: 'Europe/Paris',
  causes: [],
  facteurs: FACTEURS_VIDES,
  qualite: null,
  note: '',
};

/** Nuit simple : 23:00 -> 07:00, endormi en 15 min, sans réveil. On ne précise que ce qui change. */
export function nuit(modifs: Partial<NuitDormie> = {}): NuitDormie {
  return {
    ...COMMUN,
    type: 'dormie',
    miseAuLit: '23:00',
    essaiDormir: '23:00',
    minutesEndormissement: 15,
    nombreReveils: 0,
    minutesReveils: 0,
    reveilFinal: '07:00',
    sortieDuLit: '07:00',
    ...modifs,
  };
}

export function nuitBlanche(modifs: Partial<NuitBlanche> = {}): NuitBlanche {
  return { ...COMMUN, type: 'blanche', ...modifs };
}

/** Une nuit par heure de coucher donnée ; la dernière se termine à la date `fin`. */
export function semaine(
  fin: DateLocale,
  couchers: readonly string[],
  modifs: Partial<NuitDormie> = {},
): NuitDormie[] {
  return couchers.map((heure, i) =>
    nuit({
      miseAuLit: heure,
      essaiDormir: heure,
      ...modifs,
      dateReveil: ajouterJours(fin, i - couchers.length + 1),
    }),
  );
}

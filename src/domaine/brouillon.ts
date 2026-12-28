// Le brouillon : l'état du formulaire du matin, avant l'enregistrement.
// Une nuit enregistrée est toujours complète ; un brouillon peut avoir des trous.

import type { Habitudes } from './habitudes';
import { MINUTES_PAR_JOUR, enHeure, enMinutes, heureValide } from './temps';
import {
  FACTEURS_VIDES,
  type Cause,
  type DateLocale,
  type Facteurs,
  type Heure,
  type Nuit,
  type NuitDormie,
} from './types';

export type ChampHeure = 'miseAuLit' | 'essaiDormir' | 'reveilFinal' | 'sortieDuLit';

export interface Brouillon {
  pasDormi: boolean;
  heures: Record<ChampHeure, Heure>;
  /**
   * Minutes entre la mise au lit et l'essai, puis entre le réveil et la sortie du lit.
   * Tant qu'on n'a pas réglé la seconde heure soi-même, elle suit la première.
   * `null` = réglée à la main, elle ne bouge plus.
   */
  ecartEssai: number | null;
  ecartSortie: number | null;
  minutesEndormissement: number | null;
  nombreReveils: number | null;
  minutesReveils: number | null;
  causes: Cause[];
  facteurs: Facteurs;
  qualite: number | null;
  note: string;
}

export function nouveauBrouillon(habitudes: Habitudes): Brouillon {
  const { miseAuLit, essaiDormir, reveilFinal, sortieDuLit } = habitudes;
  return {
    pasDormi: false,
    heures: { miseAuLit, essaiDormir, reveilFinal, sortieDuLit },
    ecartEssai: minutesEntre(miseAuLit, essaiDormir),
    ecartSortie: minutesEntre(reveilFinal, sortieDuLit),
    // Jamais préremplis : une valeur proposée serait validée sans y penser.
    minutesEndormissement: null,
    nombreReveils: null,
    minutesReveils: null,
    causes: [],
    facteurs: FACTEURS_VIDES,
    qualite: null,
    note: '',
  };
}

/** Pour corriger une nuit déjà enregistrée : rien ne bouge tout seul. */
export function brouillonDepuis(nuit: Nuit, habitudes: Habitudes): Brouillon {
  const { causes, facteurs, qualite, note } = nuit;
  const base = { ...nouveauBrouillon(habitudes), causes, facteurs, qualite, note };
  if (nuit.type === 'blanche') return { ...base, pasDormi: true };
  return {
    ...base,
    heures: {
      miseAuLit: nuit.miseAuLit,
      essaiDormir: nuit.essaiDormir,
      reveilFinal: nuit.reveilFinal,
      sortieDuLit: nuit.sortieDuLit,
    },
    ecartEssai: null,
    ecartSortie: null,
    minutesEndormissement: nuit.minutesEndormissement,
    nombreReveils: nuit.nombreReveils,
    minutesReveils: nuit.minutesReveils,
  };
}

export function changerHeure(b: Brouillon, champ: ChampHeure, heure: Heure): Brouillon {
  const heures = { ...b.heures, [champ]: heure };
  if (champ === 'essaiDormir') return { ...b, heures, ecartEssai: null };
  if (champ === 'sortieDuLit') return { ...b, heures, ecartSortie: null };
  if (heureValide(heure)) {
    if (champ === 'miseAuLit' && b.ecartEssai !== null) {
      heures.essaiDormir = enHeure(enMinutes(heure) + b.ecartEssai);
    }
    if (champ === 'reveilFinal' && b.ecartSortie !== null) {
      heures.sortieDuLit = enHeure(enMinutes(heure) + b.ecartSortie);
    }
  }
  return { ...b, heures };
}

/** « Rien » exclut les autres réponses. Un second appui retire la réponse. */
export function basculerCause(causes: readonly Cause[], cause: Cause): Cause[] {
  if (causes.includes(cause)) return causes.filter((c) => c !== cause);
  if (cause === 'rien') return ['rien'];
  return [...causes.filter((c) => c !== 'rien'), cause];
}

export type ChampManquant = 'minutesEndormissement' | 'nombreReveils' | 'minutesReveils';

/** Les seules réponses indispensables : sans elles, le temps de sommeil n'est pas calculable. */
export function champsManquants(b: Brouillon): ChampManquant[] {
  if (b.pasDormi) return [];
  const manquants: ChampManquant[] = [];
  if (b.minutesEndormissement === null) manquants.push('minutesEndormissement');
  if (b.nombreReveils === null) manquants.push('nombreReveils');
  else if (b.nombreReveils > 0 && b.minutesReveils === null) manquants.push('minutesReveils');
  return manquants;
}

/** Transforme le brouillon en nuit. `null` s'il manque une réponse indispensable. */
export function enNuit(b: Brouillon, dateReveil: DateLocale, fuseau: string): Nuit | null {
  if (champsManquants(b).length > 0) return null;
  const commun = {
    dateReveil,
    fuseau,
    causes: b.causes,
    facteurs: b.facteurs,
    qualite: b.qualite,
    note: b.note.trim(),
  };
  if (b.pasDormi) return { ...commun, type: 'blanche' };
  const nuit: NuitDormie = {
    ...commun,
    type: 'dormie',
    ...b.heures,
    minutesEndormissement: b.minutesEndormissement!,
    nombreReveils: b.nombreReveils!,
    minutesReveils: b.nombreReveils === 0 ? 0 : b.minutesReveils!,
  };
  return nuit;
}

function minutesEntre(debut: Heure, fin: Heure): number {
  return (enMinutes(fin) - enMinutes(debut) + MINUTES_PAR_JOUR) % MINUTES_PAR_JOUR;
}

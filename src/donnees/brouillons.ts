// Les réponses en cours, gardées à chaque appui jusqu'à l'enregistrement de la nuit.
// On peut donc changer d'onglet, de nuit, ou fermer l'app sans rien perdre.
//
// Dans `localStorage` et non dans la base : la lecture est immédiate, et le formulaire
// s'ouvre directement avec les bonnes réponses. Rien ne quitte le téléphone.

import type { Brouillon } from '../domaine/brouillon';
import type { DateLocale } from '../domaine/types';

const CLE = 'sommeil-brouillons';
/** À augmenter si la forme de `Brouillon` change : un brouillon d'une autre version est ignoré. */
const VERSION = 1;

type Stockage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
type Brouillons = Record<DateLocale, Brouillon>;

export function lireBrouillon(date: DateLocale, s: Stockage = localStorage): Brouillon | null {
  return lire(s)[date] ?? null;
}

export function garderBrouillon(date: DateLocale, brouillon: Brouillon, s: Stockage = localStorage): void {
  ecrire({ ...lire(s), [date]: brouillon }, s);
}

/** Une fois la nuit enregistrée, ou la modification annulée. */
export function oublierBrouillon(date: DateLocale, s: Stockage = localStorage): void {
  const { [date]: _oublie, ...autres } = lire(s);
  ecrire(autres, s);
}

/** Quand toutes les données sont remplacées ou supprimées. */
export function oublierTousLesBrouillons(s: Stockage = localStorage): void {
  ecrire({}, s);
}

function lire(s: Stockage): Brouillons {
  try {
    const garde = JSON.parse(s.getItem(CLE) ?? 'null') as { version: number; brouillons: Brouillons } | null;
    return garde?.version === VERSION ? garde.brouillons : {};
  } catch {
    return {};
  }
}

function ecrire(brouillons: Brouillons, s: Stockage): void {
  try {
    if (Object.keys(brouillons).length === 0) s.removeItem(CLE);
    else s.setItem(CLE, JSON.stringify({ version: VERSION, brouillons }));
  } catch {
    // Mémoire pleine ou refusée : la saisie marche toujours, mais sans cette sécurité.
  }
}

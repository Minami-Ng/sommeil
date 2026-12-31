// Ce que montre Zuzu, le loir. Trois règles, sans aucun lien avec le plan ni avec les conseils :
// - son commentaire vient des heures dormies, corrigé par la qualité que tu as ressentie ;
// - son humeur vient de cette qualité, sauf sous 5 h, où il a l'air d'avoir dormi comme toi ;
// - son nid vient du nombre de nuits notées, jamais de leur qualité.

import { tempsDeSommeil } from './calculs';
import { SOMMEIL_MINIMUM, ecartHabituel } from './habitudes';
import { MINUTES_PAR_JOUR, enMinutes } from './temps';
import type { Heure, Nuit } from './types';

/** Jamais triste, jamais fâché, jamais déçu. */
export type Humeur = 'en-forme' | 'calme' | 'decoiffe' | 'endormi' | 'baille';

/** Ce qu'il dit : les phrases sont dans `t.zuzu`. */
export type Parole =
  | 'blanche'
  | 'moins-de-3h'
  | 'moins-de-5h'
  | 'moins-de-6h'
  | 'court-mais-bon'
  | 'moins-de-7h'
  | 'belle'
  | 'tranquille'
  | 'compliquee'
  | 'plus-de-9h'
  | 'oubli'
  | 'soir';

export interface Zuzu {
  humeur: Humeur;
  /** `null` = il ne dit rien. */
  parole: Parole | null;
  /** Minutes de sommeil en plus ou en moins que d'habitude : voir `ecartHabituel`. */
  ecart: number | null;
}

const ENDORMI: Zuzu = { humeur: 'endormi', parole: null, ecart: null };

/**
 * Les seuils viennent d'études, relues le 31 décembre 2026 (résumés) :
 * - 7 à 9 h : durée conseillée aux adultes (https://doi.org/10.1016/j.sleh.2015.10.004) ;
 * - 6 h ou moins, nuit après nuit : l'attention baisse, sans qu'on s'en rende bien compte
 *   (https://doi.org/10.1093/sleep/26.2.117) ;
 * - 3 h ou 5 h au lit : plus de moments d'absence, et de plus en plus avec 3 h
 *   (https://doi.org/10.1046/j.1365-2869.2003.00337.x).
 * Ses phrases s'en amusent, sans jamais donner de conseil ni parler de santé.
 */
function commentaire(sommeil: number, { type, qualite }: Nuit): Parole {
  if (type === 'blanche') return 'blanche';
  if (sommeil < 180) return 'moins-de-3h';
  if (sommeil < 360 && qualite !== null && qualite >= 4) return 'court-mais-bon';
  if (sommeil < 300) return 'moins-de-5h';
  if (sommeil < 360) return 'moins-de-6h';
  if (sommeil < SOMMEIL_MINIMUM) return 'moins-de-7h';
  // Assez d'heures ne veut pas dire bonne nuit : ce que tu as ressenti passe avant.
  if (qualite !== null && qualite <= 2) return 'compliquee';
  if (sommeil > 540) return 'plus-de-9h';
  return qualite === 3 ? 'tranquille' : 'belle';
}

const DECOIFFANTES: readonly Parole[] = ['blanche', 'moins-de-3h', 'moins-de-5h'];

/** Sa réaction à une nuit notée. `nuits` : toutes les nuits, pour savoir ce qui est habituel. */
export function zuzuApres(nuit: Nuit, nuits: readonly Nuit[]): Zuzu {
  const { qualite } = nuit;
  const parole = commentaire(tempsDeSommeil(nuit), nuit);
  const ressentie = qualite === null || qualite === 3 ? 'calme' : qualite >= 4 ? 'en-forme' : 'decoiffe';
  return { humeur: DECOIFFANTES.includes(parole) ? 'decoiffe' : ressentie, parole, ecart: ecartHabituel(nuits, nuit) };
}

interface Moment {
  heure: Heure;
  /** Toutes les nuits notées. */
  nuits: readonly Nuit[];
  /** La nuit dernière, si elle est notée. */
  nuit: Nuit | undefined;
  /** Du coucher conseillé au lever habituel : voir `nuitEnCours`. */
  estLaNuit: boolean;
  /** `null` tant qu'il n'y a pas de coucher conseillé. */
  soir: {
    coucher: Heure;
    /** Minutes entre la fin des écrans et le coucher. */
    finDesEcrans: number;
    /** Le plan conseille d'attendre d'avoir sommeil : Zuzu ne doit pas appeler au lit. */
    attendreSomnolence: boolean;
  } | null;
}

/** Zuzu à l'accueil, à cette heure-ci. */
export function zuzuMaintenant({ heure, nuits, nuit, estLaNuit, soir }: Moment): Zuzu {
  if (nuits.length === 0 || estLaNuit) return ENDORMI;
  if (soir) {
    const avantLeCoucher = (enMinutes(soir.coucher) - enMinutes(heure) + MINUTES_PAR_JOUR) % MINUTES_PAR_JOUR;
    if (avantLeCoucher > 0 && avantLeCoucher <= soir.finDesEcrans) {
      return { humeur: 'baille', parole: soir.attendreSomnolence ? null : 'soir', ecart: null };
    }
  }
  return nuit ? zuzuApres(nuit, nuits) : { humeur: 'endormi', parole: 'oubli', ecart: null };
}

export type Palier = 'aucun' | 'feuille' | 'hamac' | 'cabane' | 'palais';

/** Du plus grand au plus petit. */
const PALIERS: readonly [nuits: number, palier: Palier][] = [
  [60, 'palais'],
  [21, 'cabane'],
  [7, 'hamac'],
  [1, 'feuille'],
];

/** Le nid grandit avec le nombre total de nuits notées. Des jours oubliés ne le font pas reculer. */
export function palierDuNid(nombreDeNuits: number): Palier {
  return PALIERS.find(([nuits]) => nombreDeNuits >= nuits)?.[1] ?? 'aucun';
}

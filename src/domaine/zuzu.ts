// Ce que montre Zuzu, le loir. Deux règles, sans aucun lien avec les calculs ni avec les conseils :
// - son humeur vient de la qualité que tu as ressentie, jamais des durées ni des heures ;
// - son nid vient du nombre de nuits notées, jamais de leur qualité.

import { MINUTES_PAR_JOUR, enMinutes } from './temps';
import type { Heure, Nuit } from './types';

/** Jamais triste, jamais fâché, jamais déçu. */
export type Humeur = 'en-forme' | 'calme' | 'decoiffe' | 'endormi' | 'baille';

/** Ce qu'il dit : les phrases sont dans `t.zuzu`. */
export type Parole = 'en-forme' | 'calme' | 'decoiffe' | 'oubli' | 'soir';

export interface Zuzu {
  humeur: Humeur;
  /** `null` = il ne dit rien. */
  parole: Parole | null;
}

const ENDORMI: Zuzu = { humeur: 'endormi', parole: null };

/** Sa réaction à une nuit notée, nuit blanche comprise. Qualité pas répondue : il ne commente pas. */
export function zuzuApres({ qualite }: Pick<Nuit, 'qualite'>): Zuzu {
  if (qualite === null) return { humeur: 'calme', parole: null };
  const humeur = qualite >= 4 ? 'en-forme' : qualite === 3 ? 'calme' : 'decoiffe';
  return { humeur, parole: humeur };
}

interface Moment {
  heure: Heure;
  nombreDeNuits: number;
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
export function zuzuMaintenant({ heure, nombreDeNuits, nuit, estLaNuit, soir }: Moment): Zuzu {
  if (nombreDeNuits === 0 || estLaNuit) return ENDORMI;
  if (soir) {
    const avantLeCoucher = (enMinutes(soir.coucher) - enMinutes(heure) + MINUTES_PAR_JOUR) % MINUTES_PAR_JOUR;
    if (avantLeCoucher > 0 && avantLeCoucher <= soir.finDesEcrans) {
      return { humeur: 'baille', parole: soir.attendreSomnolence ? null : 'soir' };
    }
  }
  return nuit ? zuzuApres(nuit) : { humeur: 'endormi', parole: 'oubli' };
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

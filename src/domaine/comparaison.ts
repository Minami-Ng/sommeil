// Compare les nuits avec et sans chaque facteur de la veille.
// Le résultat montre un lien, jamais une cause : aucun conseil ne doit en être tiré.

import { ecartType, estDormie, moyenne, tempsDeSommeil } from './calculs';
import type { FacteurPersonnalise, Facteurs, Nuit } from './types';

/** Il faut 10 nuits avec ET 10 nuits sans. En dessous, aucun chiffre n'est donné. */
export const NUITS_PAR_GROUPE = 10;
/**
 * Écart « net » au-delà de 3 erreurs types, au lieu des 2 habituelles, car l'écran fait jusqu'à
 * 14 comparaisons à la fois. Mesuré en distribuant les réponses au hasard : avec 2, au moins une
 * fausse alerte une fois sur deux ; avec 3, entre 5 et 8 %.
 */
const SEUIL = 3;

export const FACTEURS_FIXES = ['cafe', 'alcool', 'sport', 'ecran', 'sieste'] as const;
export type FacteurFixe = (typeof FACTEURS_FIXES)[number];

/** Oui, non, ou `null` = pas répondu. */
const REPONSES: Record<FacteurFixe, (f: Facteurs) => boolean | null> = {
  cafe: (f) => (f.dernierCafe === null ? null : f.dernierCafe !== 'aucun'),
  alcool: (f) => f.alcool,
  sport: (f) => (f.sport === null ? null : f.sport !== 'aucun'),
  ecran: (f) => f.ecranDerniereHeure,
  sieste: (f) => (f.siesteMinutes === null ? null : f.siesteMinutes > 0),
};

export interface Mesure {
  /** Moyennes, en minutes. */
  avec: number;
  sans: number;
  /** Faux : l'écart reste dans ce que le hasard peut donner avec si peu de nuits. */
  net: boolean;
}

export interface Comparaison {
  /** Facteur fixe, ou identifiant du facteur personnalisable. */
  id: string;
  nuitsAvec: number;
  nuitsSans: number;
  mesures: { sommeil: Mesure; endormissement: Mesure } | null;
}

/**
 * Seulement les nuits dormies avec une réponse. Une nuit blanche (0 h) pèserait à elle seule
 * plus que tout le reste, et n'a pas de temps d'endormissement.
 */
export function comparerFacteurs(
  nuits: readonly Nuit[],
  personnalises: readonly FacteurPersonnalise[],
): Comparaison[] {
  const dormies = nuits.filter(estDormie);
  const comparer = (id: string, reponse: (f: Facteurs) => boolean | null): Comparaison => {
    const avec = dormies.filter((n) => reponse(n.facteurs) === true);
    const sans = dormies.filter((n) => reponse(n.facteurs) === false);
    const assez = Math.min(avec.length, sans.length) >= NUITS_PAR_GROUPE;
    return {
      id,
      nuitsAvec: avec.length,
      nuitsSans: sans.length,
      mesures: assez
        ? {
            sommeil: mesurer(avec.map(tempsDeSommeil), sans.map(tempsDeSommeil)),
            endormissement: mesurer(
              avec.map((n) => n.minutesEndormissement),
              sans.map((n) => n.minutesEndormissement),
            ),
          }
        : null,
    };
  };
  return [
    ...FACTEURS_FIXES.map((id) => comparer(id, REPONSES[id])),
    ...personnalises.filter((p) => p.actif).map((p) => comparer(p.id, (f) => f.personnalises[p.id] ?? null)),
  ];
}

/**
 * L'erreur type dit de combien l'écart peut bouger par hasard, selon le nombre de nuits.
 * La variation d'une nuit à l'autre est estimée sur les deux groupes réunis (test de Student) :
 * estimée groupe par groupe, 10 nuits très semblables suffiraient à déclencher une fausse alerte.
 */
function mesurer(avec: number[], sans: number[]): Mesure {
  const [a, s] = [moyenne(avec)!, moyenne(sans)!];
  const carres = (groupe: number[]) => (groupe.length - 1) * ecartType(groupe)! ** 2;
  const variance = (carres(avec) + carres(sans)) / (avec.length + sans.length - 2);
  const erreurType = Math.sqrt(variance * (1 / avec.length + 1 / sans.length));
  return { avec: a, sans: s, net: Math.abs(a - s) > SEUIL * erreurType };
}

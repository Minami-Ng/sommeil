// Le plan progressif : quelle heure de coucher conseiller, et quand proposer d'avancer le lever.
//
// Règles, dans l'ordre :
//   0. Moins de 4 nuits dormies sur 7 jours : aucune conclusion.
//   1. Endormissement moyen de plus de 30 min : ne pas avancer le coucher.
//      (Une cible est ensuite gardée au moins 7 nuits avant d'être réévaluée.)
//   2. Au moins 4 nuits proches de la cible : coucher moyen réel - 15 min.
//   3. Sinon : garder la même cible.
//
// Garanties, vérifiées par les tests :
//   - la cible de coucher ne recule jamais ;
//   - l'app ne propose jamais un lever qui laisserait moins que la durée de sommeil visée.

import { NUITS_MINIMUM, estDormie, moyenne, nuitsDeLaPeriode, placerNuit } from './calculs';
import { MINUTES_PAR_JOUR, ajouterJours, ecartHoraire, enHeure, enMinutes, joursEntre } from './temps';
import type { Cible, DateLocale, Heure, Nuit, Objectif } from './types';

export const ENDORMISSEMENT_LONG = 30;
export const ECART_PROCHE = 30;
export const NUITS_PROCHES_REQUISES = 4;
export const PAS = 15;
export const NUITS_PAR_PALIER = 7;
/** Avance maximale du coucher sur ce qu'exige le lever cible actuel. */
export const AVANCE_MAX_SUR_LE_LEVER = 30;
/** Les heures conseillées sont arrondies à 5 minutes, pour rester lisibles. */
const ARRONDI = 5;

export type Raison =
  | 'pas-assez-de-nuits'
  | 'endormissement-long'
  | 'palier-en-cours'
  | 'cible-pas-tenue'
  | 'coucher-moyen-trop-tard'
  | 'limite-atteinte'
  | 'coucher-avance';

/** Les chiffres qui expliquent la décision, à montrer tels quels. */
export interface Bilan {
  nuitsDormies: number;
  nuitsProches: number;
  coucherMoyen: Heure | null;
  endormissementMoyen: number | null;
  reveilsMoyens: number | null;
}

export interface Decision {
  raison: Raison;
  /** Coucher conseillé : identique à la cible actuelle, sauf si `raison` vaut 'coucher-avance'. */
  coucher: Heure;
  /** Vrai : conseiller d'aller au lit seulement quand la somnolence arrive. */
  attendreSomnolence: boolean;
  /** Lever proposé, à accepter ou refuser. `null` = pas de proposition. */
  leverPropose: Heure | null;
  bilan: Bilan;
}

export function evaluerPlan(
  nuits: readonly Nuit[],
  cible: Cible,
  objectif: Objectif,
  aujourdhui: DateLocale,
): Decision {
  const mesures = mesurer(nuits, aujourdhui);
  const ecarts = mesures.couchers.map((position) => ecartHoraire(position, cible.coucher));
  const nuitsProches = ecarts.filter((ecart) => Math.abs(ecart) <= ECART_PROCHE).length;

  const garder = (raison: Raison, leverPropose: Heure | null = null): Decision => ({
    raison,
    coucher: cible.coucher,
    attendreSomnolence: raison === 'endormissement-long',
    leverPropose,
    bilan: {
      nuitsDormies: mesures.couchers.length,
      nuitsProches,
      coucherMoyen: mesures.moyennes && enHeure(mesures.moyennes.coucher),
      endormissementMoyen: mesures.moyennes && mesures.moyennes.endormissement,
      reveilsMoyens: mesures.moyennes && mesures.moyennes.reveils,
    },
  });

  if (!mesures.moyennes || mesures.couchers.length < NUITS_MINIMUM) {
    return garder('pas-assez-de-nuits');
  }
  const { coucher: coucherMoyen, endormissement, reveils } = mesures.moyennes;

  // Règle 1
  if (endormissement > ENDORMISSEMENT_LONG) return garder('endormissement-long');

  // `depuis` est la première nuit du palier : la septième se termine 6 jours plus tard.
  if (joursEntre(cible.depuis, aujourdhui) < NUITS_PAR_PALIER - 1) return garder('palier-en-cours');

  // On place toutes les heures sur le même axe que le coucher moyen (minutes depuis minuit).
  const coucherCible = coucherMoyen - ecartHoraire(coucherMoyen, cible.coucher);
  const leverCible = coucherCible + minutesApres(cible.coucher, cible.lever);
  const leverSouhaite = leverCible - ecartHoraire(leverCible, objectif.leverSouhaite);
  // Temps nécessaire entre le coucher et le lever pour dormir la durée visée.
  const besoin = endormissement + reveils + objectif.dureeVisee;

  // Lever : proposé seulement si le coucher réel laisse déjà la place à la durée visée.
  const leverSuivant = Math.max(leverCible - PAS, leverSouhaite);
  const leverPossible = leverSuivant < leverCible && coucherMoyen + besoin <= leverSuivant;
  const leverPropose = leverPossible ? enHeure(leverSuivant) : null;

  // Règle 3
  if (nuitsProches < NUITS_PROCHES_REQUISES) return garder('cible-pas-tenue', leverPropose);

  // Règle 2
  const plusTotUtile = Math.max(
    leverSouhaite - besoin,
    leverCible - besoin - AVANCE_MAX_SUR_LE_LEVER,
  );
  const coucherAvance = arrondir(coucherMoyen - PAS);
  if (coucherAvance >= coucherCible) return garder('coucher-moyen-trop-tard', leverPropose);
  const nouveauCoucher = Math.max(coucherAvance, arrondir(plusTotUtile));
  if (nouveauCoucher >= coucherCible) return garder('limite-atteinte', leverPropose);

  return { ...garder('coucher-avance', leverPropose), coucher: enHeure(nouveauCoucher) };
}

/**
 * Point de départ du plan : les horaires réels, jamais un idéal.
 * `null` tant qu'il n'y a pas assez de nuits.
 */
export function cibleInitiale(
  nuits: readonly Nuit[],
  objectif: Objectif,
  aujourdhui: DateLocale,
): Cible | null {
  const { couchers, moyennes } = mesurer(nuits, aujourdhui);
  if (!moyennes || couchers.length < NUITS_MINIMUM) return null;
  // Lever déjà plus tôt que souhaité : viser directement l'heure souhaitée.
  const avance = Math.min(0, ecartHoraire(moyennes.lever, objectif.leverSouhaite));
  return {
    depuis: ajouterJours(aujourdhui, 1),
    coucher: enHeure(arrondir(moyennes.coucher)),
    lever: enHeure(arrondir(moyennes.lever - avance)),
  };
}

/** Cible valable pour une nuit donnée, ou `null` si le plan n'avait pas commencé. */
export function cibleEnVigueur(cibles: readonly Cible[], dateReveil: DateLocale): Cible | null {
  return cibles.reduce<Cible | null>(
    (retenue, c) =>
      c.depuis <= dateReveil && (retenue === null || c.depuis >= retenue.depuis) ? c : retenue,
    null,
  );
}

// --- Détails ---

/** Moyennes des nuits dormies sur 7 jours. Les nuits blanches n'ont pas d'heure de coucher. */
function mesurer(nuits: readonly Nuit[], aujourdhui: DateLocale) {
  const dormies = nuitsDeLaPeriode(nuits, aujourdhui, 7).filter(estDormie);
  const placees = dormies.map(placerNuit);
  const couchers = placees.map((p) => p.essaiDormir.position);
  if (dormies.length === 0) return { couchers, moyennes: null };
  return {
    couchers,
    moyennes: {
      coucher: moyenne(couchers)!,
      lever: moyenne(placees.map((p) => p.sortieDuLit.position))!,
      endormissement: moyenne(dormies.map((n) => n.minutesEndormissement))!,
      reveils: moyenne(dormies.map((n) => n.minutesReveils))!,
    },
  };
}

function minutesApres(debut: Heure, fin: Heure): number {
  const ecart = enMinutes(fin) - enMinutes(debut);
  return ecart > 0 ? ecart : ecart + MINUTES_PAR_JOUR;
}

function arrondir(minutes: number): number {
  return Math.round(minutes / ARRONDI) * ARRONDI;
}

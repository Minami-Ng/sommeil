// Le plan progressif : quelle heure de coucher conseiller ce soir, pour arriver peu à peu
// à l'heure choisie dans les réglages (« Je veux dormir à »).
//
// Règles, dans l'ordre :
//   1. Endormissement moyen de plus de 30 min : ne pas avancer le coucher.
//      Heure choisie atteinte : on la garde.
//   0. Moins de 4 nuits dormies sur 7 jours : aucune conclusion.
//      (Une cible est ensuite gardée au moins 7 nuits avant d'être réévaluée.)
//   2. Au moins 4 nuits proches de la cible : coucher moyen réel - 15 min.
//   3. Sinon : garder la même cible.
//
// Garanties, vérifiées par les tests :
//   - l'app ne retarde jamais le coucher d'elle-même, donc ne réduit jamais le sommeil ;
//   - elle n'avance jamais plus tôt que l'heure choisie.

import { NUITS_MINIMUM, estDormie, moyenne, nuitsDeLaPeriode, placerNuit } from './calculs';
import { ajouterJours, ecartHoraire, enHeure, enMinutes, joursEntre } from './temps';
import type { Cible, DateLocale, Heure, Nuit } from './types';

export const ENDORMISSEMENT_LONG = 30;
export const ECART_PROCHE = 30;
export const NUITS_PROCHES_REQUISES = 4;
export const PAS = 15;
export const NUITS_PAR_PALIER = 7;
/** Les heures conseillées sont arrondies à 5 minutes, pour rester lisibles. */
const ARRONDI = 5;

export type Raison =
  | 'pas-assez-de-nuits'
  | 'endormissement-long'
  | 'but-atteint'
  | 'palier-en-cours'
  | 'cible-pas-tenue'
  | 'coucher-moyen-trop-tard'
  | 'coucher-avance';

/** Les chiffres qui expliquent la décision, à montrer tels quels. */
export interface Bilan {
  nuitsDormies: number;
  nuitsProches: number;
  coucherMoyen: Heure | null;
  endormissementMoyen: number | null;
}

export interface Decision {
  raison: Raison;
  /** Coucher conseillé : identique à la cible actuelle, sauf si `raison` vaut 'coucher-avance'. */
  coucher: Heure;
  /** Lever habituel, revu en même temps que le coucher. */
  lever: Heure;
  /** Vrai : conseiller d'aller au lit seulement quand la somnolence arrive. */
  attendreSomnolence: boolean;
  bilan: Bilan;
}

export function evaluerPlan(
  nuits: readonly Nuit[],
  cible: Cible,
  coucherSouhaite: Heure,
  aujourdhui: DateLocale,
): Decision {
  const { couchers, moyennes } = mesurer(nuits, aujourdhui);
  const nuitsProches = couchers.filter((p) => Math.abs(ecartHoraire(p, cible.coucher)) <= ECART_PROCHE).length;

  const garder = (raison: Raison): Decision => ({
    raison,
    coucher: cible.coucher,
    lever: cible.lever,
    attendreSomnolence: raison === 'endormissement-long',
    bilan: {
      nuitsDormies: couchers.length,
      nuitsProches,
      coucherMoyen: moyennes && enHeure(moyennes.coucher),
      endormissementMoyen: moyennes && moyennes.endormissement,
    },
  });
  const assezDeNuits = moyennes !== null && couchers.length >= NUITS_MINIMUM;

  // Règle 1
  if (assezDeNuits && moyennes.endormissement > ENDORMISSEMENT_LONG) return garder('endormissement-long');

  const resteAAvancer = -ecartHoraire(enMinutes(coucherSouhaite), cible.coucher);
  if (resteAAvancer <= 0) return garder('but-atteint');
  if (!assezDeNuits) return garder('pas-assez-de-nuits');

  // `depuis` est la première nuit du palier : la septième se termine 6 jours plus tard.
  if (joursEntre(cible.depuis, aujourdhui) < NUITS_PAR_PALIER - 1) return garder('palier-en-cours');

  // Règle 3
  if (nuitsProches < NUITS_PROCHES_REQUISES) return garder('cible-pas-tenue');

  // Règle 2. Les heures sont placées sur le même axe que le coucher moyen (minutes depuis minuit).
  const coucherCible = moyennes.coucher - ecartHoraire(moyennes.coucher, cible.coucher);
  const coucherAvance = arrondir(moyennes.coucher - PAS);
  if (coucherAvance >= coucherCible) return garder('coucher-moyen-trop-tard');
  return {
    ...garder('coucher-avance'),
    coucher: enHeure(Math.max(coucherAvance, coucherCible - resteAAvancer)),
    lever: enHeure(arrondir(moyennes.lever)),
  };
}

/**
 * Point de départ du plan : les horaires réels, jamais un idéal.
 * `null` tant qu'il n'y a pas assez de nuits.
 */
export function cibleInitiale(
  nuits: readonly Nuit[],
  coucherSouhaite: Heure,
  aujourdhui: DateLocale,
): Cible | null {
  const { couchers, moyennes } = mesurer(nuits, aujourdhui);
  if (!moyennes || couchers.length < NUITS_MINIMUM) return null;
  const coucher = enHeure(arrondir(moyennes.coucher));
  // Coucher réel déjà plus tôt que l'heure choisie : c'est l'heure choisie qui compte.
  const dejaPlusTot = ecartHoraire(enMinutes(coucherSouhaite), coucher) > 0;
  return {
    depuis: ajouterJours(aujourdhui, 1),
    coucher: dejaPlusTot ? coucherSouhaite : coucher,
    lever: enHeure(arrondir(moyennes.lever)),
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
    },
  };
}

function arrondir(minutes: number): number {
  return Math.round(minutes / ARRONDI) * ARRONDI;
}

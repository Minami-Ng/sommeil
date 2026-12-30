// Tout ce que montre l'écran Aujourd'hui : la soirée en cours, le plan et le conseil du soir.
//
// Principe du plan : la cible de ce soir se recalcule à partir de la cible de la nuit dernière.
// Corriger la dernière nuit corrige donc aussi la cible, et recalculer deux fois ne change rien.

import { NUITS_MINIMUM, estDormie, moyenne, nuitsDeLaPeriode, placerNuit, regularite } from './calculs';
import { ecranAuLit, retardeParUnEcran } from './activites';
import type { IdConseil } from './conseils';
import { cibleEnVigueur, cibleInitiale, evaluerPlan, type Decision } from './plan';
import { MINUTES_PAR_JOUR, ajouterJours, dureeEnMinutes, ecartHoraire, enHeure, enMinutes } from './temps';
import type { Cible, DateLocale, Heure, Nuit, Reglages } from './types';

/** La soirée ne s'arrête pas à minuit : une journée va de 5 h à 5 h. */
export const DEBUT_DE_JOURNEE: Heure = '05:00';

/** À 0 h 30, on est encore dans la soirée de la veille. */
export function jourDeVie(date: DateLocale, heure: Heure): DateLocale {
  return heure < DEBUT_DE_JOURNEE ? ajouterJours(date, -1) : date;
}

/** Vrai du coucher conseillé au lever habituel (de minuit à 5 h sans plan), sauf si la nuit est déjà saisie. */
export function nuitEnCours(
  heure: Heure,
  cible: Pick<Cible, 'coucher' | 'lever'> | null,
  derniereNuitSaisie: boolean,
): boolean {
  const { coucher, lever } = cible ?? { coucher: '00:00', lever: DEBUT_DE_JOURNEE };
  const depuisLeCoucher = (h: Heure) => (enMinutes(h) - enMinutes(coucher) + MINUTES_PAR_JOUR) % MINUTES_PAR_JOUR;
  if (depuisLeCoucher(heure) >= depuisLeCoucher(lever)) return false;
  // Avant 5 h, la « dernière nuit » est celle d'avant : elle ne dit rien de la nuit en cours.
  const matin = depuisLeCoucher(heure) >= depuisLeCoucher(DEBUT_DE_JOURNEE);
  return !(matin && derniereNuitSaisie);
}

// --- Le plan de ce soir ---

export type PlanDuSoir =
  | { etat: 'sans-but' }
  | { etat: 'trop-peu-de-nuits'; nuitsManquantes: number }
  | {
      etat: 'pret';
      cible: Cible;
      /** `null` le premier soir : la cible vient d'être posée sur les horaires réels. */
      decision: Decision | null;
    };

type ReglagesDuPlan = Pick<Reglages, 'coucherSouhaite' | 'cibles'>;

export function planDuSoir(nuits: readonly Nuit[], reglages: ReglagesDuPlan, jour: DateLocale): PlanDuSoir {
  const { coucherSouhaite, cibles } = reglages;
  if (!coucherSouhaite) return { etat: 'sans-but' };

  const precedente = cibleEnVigueur(cibles, jour);
  if (!precedente) {
    const cible = cibleInitiale(nuits, coucherSouhaite, jour);
    if (cible) return { etat: 'pret', cible, decision: null };
    const dormies = nuitsDeLaPeriode(nuits, jour, 7).filter(estDormie).length;
    return { etat: 'trop-peu-de-nuits', nuitsManquantes: NUITS_MINIMUM - dormies };
  }

  // Heure choisie plus tardive que la cible : l'utilisateur décide, la cible le suit tout de suite.
  const plusTard = ecartHoraire(enMinutes(coucherSouhaite), precedente.coucher) > 0;
  const depart = plusTard ? { ...precedente, coucher: coucherSouhaite } : precedente;
  const decision = evaluerPlan(nuits, depart, coucherSouhaite, jour);
  const { coucher, lever } = decision;
  const cible = coucher === precedente.coucher ? precedente : { depuis: ajouterJours(jour, 1), coucher, lever };
  return { etat: 'pret', cible, decision };
}

/** Historique des cibles, complété pour la nuit qui vient. `null` = rien à changer. */
export function ciblesAJour(
  nuits: readonly Nuit[],
  reglages: ReglagesDuPlan,
  jour: DateLocale,
): Cible[] | null {
  const demain = ajouterJours(jour, 1);
  const plan = planDuSoir(nuits, reglages, jour);
  const attendue = plan.etat === 'pret' && plan.cible.depuis === demain ? plan.cible : undefined;
  const actuelle = reglages.cibles.find((c) => c.depuis === demain);
  if (attendue?.coucher === actuelle?.coucher && attendue?.lever === actuelle?.lever) return null;
  const autres = reglages.cibles.filter((c) => c.depuis !== demain);
  return attendue ? [...autres, attendue] : autres;
}

export function heureSansEcran(coucher: Heure, minutesAvant: number): Heure {
  return enHeure(enMinutes(coucher) - minutesAvant);
}

// --- Un seul conseil pour ce soir ---

/** Au-delà d'une heure d'écart-type sur 7 jours, le lever passe en premier. */
const LEVER_IRREGULIER = 60;
/** Temps moyen passé au lit avec un écran, avant d'essayer de dormir. */
const LONGTEMPS_AU_LIT = 15;
const NUITS_SUR_ECRAN = 2;

/**
 * Dans l'ordre : le sommeil qui ne vient pas (règle 1 du plan), le lever régulier,
 * puis ce qui repousse le coucher, donc la durée. Par défaut : dormir assez.
 */
export function conseilDuSoir(nuits: readonly Nuit[], attendreSomnolence: boolean, jour: DateLocale): IdConseil {
  if (attendreSomnolence) return 'attendre-sommeil';

  const reguliers = regularite(nuits, jour);
  if (reguliers && reguliers.lever > LEVER_IRREGULIER) return 'lever-regulier';

  const semaine = nuitsDeLaPeriode(nuits, jour, 7).filter(estDormie);
  // Pas répondu : on suppose un écran. Ranger son téléphone n'aiderait pas quelqu'un qui lit au lit.
  const ecran = moyenne(
    semaine.map((n) => {
      if (ecranAuLit(n) === false) return 0;
      const { miseAuLit, essaiDormir } = placerNuit(n);
      return dureeEnMinutes(miseAuLit, essaiDormir);
    }),
  );
  if (ecran !== null && ecran >= LONGTEMPS_AU_LIT) return 'telephone-hors-du-lit';

  const surEcran = semaine.filter(retardeParUnEcran).length;
  if (surEcran >= NUITS_SUR_ECRAN) return 'fin-des-activites';
  return 'heure-du-coucher';
}


// Tout ce que montre l'écran Aujourd'hui : la soirée en cours, le plan, la routine et l'action.
//
// Principe du plan : la cible de ce soir se recalcule à partir de la cible de la nuit dernière.
// Corriger la dernière nuit corrige donc aussi la cible, et recalculer deux fois ne change rien.

import { NUITS_MINIMUM, estDormie, moyenne, nuitsDeLaPeriode, placerNuit, regularite } from './calculs';
import { ecranAuLit, retardeParUnEcran } from './activites';
import type { IdConseil } from './conseils';
import { cibleEnVigueur, cibleInitiale, evaluerPlan, type Decision } from './plan';
import { MINUTES_PAR_JOUR, ajouterJours, dureeEnMinutes, ecartHoraire, enHeure, enMinutes, joursEntre } from './temps';
import { REGLAGES_PAR_DEFAUT, type Cible, type DateLocale, type Heure, type Nuit, type Reglages, type Routine } from './types';

/** La soirée ne s'arrête pas à minuit : une journée va de 5 h à 5 h. */
export const DEBUT_DE_JOURNEE: Heure = '05:00';
export const CASES_MAX = 3;
/** Après un refus, on attend avant de reproposer d'avancer le lever. */
const JOURS_APRES_REFUS = 7;

/** À 0 h 30, on est encore dans la soirée de la veille. */
export function jourDeVie(date: DateLocale, heure: Heure): DateLocale {
  return heure < DEBUT_DE_JOURNEE ? ajouterJours(date, -1) : date;
}

/** Vrai du coucher conseillé au lever cible (de minuit à 5 h sans plan), sauf si la nuit est déjà saisie. */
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
  | { etat: 'sans-objectif' }
  | { etat: 'trop-peu-de-nuits'; nuitsManquantes: number }
  | {
      etat: 'pret';
      cible: Cible;
      /** `null` le premier soir : la cible vient d'être posée sur les horaires réels. */
      decision: Decision | null;
      /** Lever à proposer, à accepter ou refuser. */
      leverPropose: Heure | null;
      /** Vrai si l'utilisateur vient d'accepter : il peut encore annuler. */
      leverAccepte: boolean;
    };

type ReglagesDuPlan = Pick<Reglages, 'objectif' | 'cibles' | 'reponseLever'>;

export function planDuSoir(nuits: readonly Nuit[], reglages: ReglagesDuPlan, jour: DateLocale): PlanDuSoir {
  const { objectif, cibles, reponseLever } = reglages;
  if (!objectif) return { etat: 'sans-objectif' };

  const precedente = cibleEnVigueur(cibles, jour);
  if (!precedente) {
    const cible = cibleInitiale(nuits, objectif, jour);
    if (cible) return { etat: 'pret', cible, decision: null, leverPropose: null, leverAccepte: false };
    const dormies = nuitsDeLaPeriode(nuits, jour, 7).filter(estDormie).length;
    return { etat: 'trop-peu-de-nuits', nuitsManquantes: NUITS_MINIMUM - dormies };
  }

  // Objectif repoussé par l'utilisateur : inutile de le faire lever plus tôt qu'il ne le souhaite.
  const plusTard = ecartHoraire(enMinutes(objectif.leverSouhaite), precedente.lever) > 0;
  const depart = plusTard ? { ...precedente, lever: objectif.leverSouhaite } : precedente;

  const decision = evaluerPlan(nuits, depart, objectif, jour);
  const accepte = reponseLever?.jour === jour && reponseLever.accepte && decision.leverPropose !== null;
  const enAttente = reponseLever !== null && joursEntre(reponseLever.jour, jour) < JOURS_APRES_REFUS;
  const lever = accepte ? decision.leverPropose! : depart.lever;
  const change = decision.coucher !== precedente.coucher || lever !== precedente.lever;
  return {
    etat: 'pret',
    cible: {
      depuis: change ? ajouterJours(jour, 1) : precedente.depuis,
      coucher: decision.coucher,
      lever,
    },
    decision,
    leverPropose: enAttente ? null : decision.leverPropose,
    leverAccepte: accepte,
  };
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

// --- La routine ---

/** Coche ou décoche une case. Les cases d'une autre soirée sont oubliées. */
export function cocher(
  faites: Reglages['casesFaites'],
  jour: DateLocale,
  nom: string,
  coche: boolean,
): NonNullable<Reglages['casesFaites']> {
  const autres = faites?.jour === jour ? faites.cases.filter((c) => c !== nom) : [];
  return { jour, cases: coche ? [...autres, nom] : autres };
}

export interface HeuresRoutine {
  finActivites: Heure;
  preparation: Heure;
  lit: Heure;
}

export function heuresRoutine(coucher: Heure, routine: Routine): HeuresRoutine {
  const avant = (minutes: number) => enHeure(enMinutes(coucher) - minutes);
  return {
    finActivites: avant(routine.finActivites),
    preparation: avant(routine.preparation),
    lit: coucher,
  };
}

/** Applique le texte saisi pour une case. Champ vidé = case retirée, doublon = ignoré. */
export function nommerCase(cases: readonly string[], index: number, saisie: string): string[] {
  const nom = saisie.trim();
  const suivantes = [...cases];
  if (index < cases.length) suivantes[index] = nom;
  else suivantes.push(nom);
  return [...new Set(suivantes.filter((c) => c !== ''))].slice(0, CASES_MAX);
}

// --- Une seule action pour ce soir ---

/** Au-delà d'une heure d'écart-type sur 7 jours, le lever passe en premier. */
const LEVER_IRREGULIER = 60;
/** Temps moyen passé au lit avec un écran, avant d'essayer de dormir. */
const LONGTEMPS_AU_LIT = 15;
const NUITS_SUR_ECRAN = 2;

/**
 * Dans l'ordre : le sommeil qui ne vient pas (règle 1 du plan), le lever régulier,
 * puis ce qui repousse le coucher, donc la durée. Sans données, on commence par le lever.
 */
export function actionDuSoir(nuits: readonly Nuit[], plan: PlanDuSoir, jour: DateLocale): IdConseil {
  if (plan.etat !== 'pret') return 'lever-regulier';
  if (plan.decision?.attendreSomnolence) return 'attendre-sommeil';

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

/** Les cases proposées au départ avaient d'autres noms jusqu'au 29 décembre 2026. */
const ANCIENS_NOMS = ['Jeu ou retouche arrêtés', 'Lumières baissées', 'Téléphone hors du lit'];

/**
 * Donne leur nouveau nom aux cases de départ, sans toucher à celles que l'utilisateur a écrites.
 * Se fait à la lecture : une ancienne sauvegarde restaurée en profite aussi.
 */
export function renommerCases(reglages: Reglages): Reglages {
  const renommer = (nom: string) => REGLAGES_PAR_DEFAUT.casesDuSoir[ANCIENS_NOMS.indexOf(nom)] ?? nom;
  const { casesDuSoir, casesFaites } = reglages;
  return {
    ...reglages,
    casesDuSoir: casesDuSoir.map(renommer),
    casesFaites: casesFaites && { ...casesFaites, cases: casesFaites.cases.map(renommer) },
  };
}

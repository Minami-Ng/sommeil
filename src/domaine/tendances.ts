// Les chiffres de l'écran Tendances. Une ligne par date, même sans nuit notée :
// un trou dans les données doit se voir, il ne se comble jamais.

import {
  NUITS_MINIMUM,
  decomposerRetard,
  efficacite,
  estDormie,
  moyenne,
  placerNuit,
  tempsDeSommeil,
} from './calculs';
import { cibleEnVigueur } from './plan';
import { MINUTES_PAR_JOUR, ajouterJours, enMinutes } from './temps';
import type { Cible, DateLocale, Nuit } from './types';

export const PERIODES = [7, 30, 90] as const;
export type Periode = (typeof PERIODES)[number];
const JOURS_DE_LA_MOYENNE = 7;

/** `null` partout où la valeur n'existe pas. Durées en minutes, heures en position (voir temps.ts). */
export interface JourDeTendance {
  date: DateLocale;
  nuit: Nuit | null;
  /** Nuit blanche = 0. */
  sommeil: number | null;
  sommeilMoyen: number | null;
  efficacite: number | null;
  efficaciteMoyenne: number | null;
  /** Extinction des feux et sortie du lit. */
  coucher: number | null;
  lever: number | null;
  /** Cible valable cette nuit-là, pas celle d'aujourd'hui. */
  coucherCible: number | null;
  leverCible: number | null;
  /** Mise au lit après le coucher cible. Négatif = en avance. */
  retardMiseAuLit: number | null;
  /** Temps au lit avant l'extinction des feux. */
  avantExtinction: number | null;
  endormissement: number | null;
}

export function joursDeTendance(
  nuits: readonly Nuit[],
  cibles: readonly Cible[],
  fin: DateLocale,
  periode: Periode,
): JourDeTendance[] {
  const parDate = new Map(nuits.map((n) => [n.dateReveil, n]));

  /** Moyenne des 7 derniers jours, ou `null` s'il y a moins de 4 nuits : on ne conclut rien. */
  const moyenneMobile = (date: DateLocale, valeur: (n: Nuit) => number | null): number | null => {
    const valeurs: number[] = [];
    for (let i = 0; i < JOURS_DE_LA_MOYENNE; i++) {
      const nuit = parDate.get(ajouterJours(date, -i));
      const v = nuit ? valeur(nuit) : null;
      if (v !== null) valeurs.push(v);
    }
    return valeurs.length >= NUITS_MINIMUM ? moyenne(valeurs) : null;
  };

  return Array.from({ length: periode }, (_, i) => {
    const date = ajouterJours(fin, i - periode + 1);
    const nuit = parDate.get(date) ?? null;
    const dormie = nuit && estDormie(nuit) ? nuit : null;
    const place = dormie && placerNuit(dormie);
    const cible = cibleEnVigueur(cibles, date);
    const leverCible = cible && enMinutes(cible.lever);
    const coucherCible = cible && enMinutes(cible.coucher);
    const retard = dormie && decomposerRetard(dormie, cible?.coucher ?? dormie.miseAuLit);
    return {
      date,
      nuit,
      sommeil: nuit && tempsDeSommeil(nuit),
      sommeilMoyen: moyenneMobile(date, tempsDeSommeil),
      efficacite: nuit && efficacite(nuit),
      efficaciteMoyenne: moyenneMobile(date, efficacite),
      coucher: place && place.essaiDormir.position,
      lever: place && place.sortieDuLit.position,
      // Un coucher à 23 h 30 pour un lever à 7 h tombe la veille : position négative.
      coucherCible:
        coucherCible !== null && leverCible !== null && coucherCible >= leverCible
          ? coucherCible - MINUTES_PAR_JOUR
          : coucherCible,
      leverCible,
      retardMiseAuLit: retard && cible ? retard.miseAuLit : null,
      avantExtinction: retard && retard.auLitAvantEssai,
      endormissement: retard && retard.endormissement,
    };
  });
}

type Mesure = Exclude<keyof JourDeTendance, 'date' | 'nuit'>;

export interface Resume {
  valeur: number | null;
  /** Nombre de nuits qui ont servi au calcul, à toujours afficher. */
  nuits: number;
}

export function resumer(jours: readonly JourDeTendance[], mesure: Mesure): Resume {
  const valeurs = jours.map((j) => j[mesure]).filter((v) => v !== null);
  return { valeur: moyenne(valeurs), nuits: valeurs.length };
}

/** Matins de samedi et de dimanche : la nuit appartient à la date du réveil. */
export function matinDeWeekend(date: DateLocale): boolean {
  const jour = new Date(`${date}T00:00:00Z`).getUTCDay();
  return jour === 0 || jour === 6;
}

/** Avec très peu d'historique, 7 jours suffisent : un graphique presque vide n'aide pas. */
export function periodeDeDepart(nuits: readonly Nuit[], fin: DateLocale): Periode {
  const debut = ajouterJours(fin, 1 - 7);
  return nuits.some((n) => n.dateReveil < debut) ? 30 : 7;
}

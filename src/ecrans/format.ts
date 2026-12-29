import { ajouterJours } from '../domaine/temps';
import type { FacteurFixe } from '../domaine/comparaison';
import type { ApresReveil, AuLit, AvantLit, Cause, DateLocale, Etat, Heure } from '../domaine/types';

// Des noms courts : deux ou trois par ligne sur un téléphone, pour répondre sans faire défiler.

/** Les mêmes mots avant le lit, au lit et le matin. */
const ACTIVITES_COMMUNES = {
  videos: 'YouTube, séries',
  reseaux: 'Scroll, réseaux',
  jeux: 'Jeux',
  messages: 'Messages',
  lecture: 'Livre, BD',
} as const;

export const NOMS_AVANT_LIT: Record<AvantLit, string> = {
  ...ACTIVITES_COMMUNES,
  creation: 'Photo, montage',
  ecoute: 'Musique, podcast',
  proches: 'Amis, famille',
  repas: 'Repas, snack',
  douche: 'Douche, bain',
  travail: 'Travail, cours',
  autre: 'Autre chose',
  rien: 'Rien de spécial',
};

export const NOMS_AU_LIT: Record<AuLit, string> = {
  ...ACTIVITES_COMMUNES,
  ecoute: 'Musique, podcast',
  autre: 'Autre chose',
  rien: 'Rien de spécial',
};

export const NOMS_ETATS: Record<Etat, string> = {
  sommeil: "J'avais sommeil",
  'pas-sommeil': 'Pas sommeil',
  pensees: 'Stress, pensées',
  gene: 'Bruit, inconfort',
};

export const NOMS_APRES_REVEIL: Record<ApresReveil, string> = {
  rien: 'Debout tout de suite',
  ...ACTIVITES_COMMUNES,
  'alarme-repoussee': 'Alarme repoussée',
  'encore-sommeil': 'Encore sommeil',
  'bien-au-lit': 'Trop bien au lit',
  autre: 'Autre chose',
};

/** Ancienne question : seulement pour relire les nuits notées avant le 29 décembre 2026. */
export const NOMS_CAUSES: Record<Cause, string> = {
  rien: 'Rien',
  ...ACTIVITES_COMMUNES,
  creation: 'Photo, musique',
  travail: 'Travail, cours',
  proches: 'Amis, famille',
  occupe: 'Autre activité',
  'pas-sommeil': 'Pas sommeil',
  'au-lit-sans-dormir': "Du mal à m'endormir",
  autre: 'Autre raison',
};

/** De 1 à 5 dans les données. */
export const QUALITES = ['Très mal', 'Mal', 'Moyen', 'Bien', 'Très bien'] as const;

export const NOMS_FACTEURS: Record<FacteurFixe, string> = {
  'ecran-avant-lit': 'Écran avant le lit',
  'ecran-au-lit': 'Écran au lit',
  pensees: 'Stress, pensées',
  cafe: 'Café',
  alcool: 'Alcool',
  sport: 'Sport',
  sieste: 'Sieste',
};

/** Ma journée d'hier, en questions. */
export const QUESTIONS_FACTEURS = {
  cafe: 'As-tu bu du café ?',
  alcool: "As-tu bu de l'alcool ?",
  sport: 'As-tu fait du sport ?',
  sieste: 'Combien de minutes de sieste ? (0 = aucune)',
  inhabituel: "Une nuit pas comme d'habitude ?",
} as const;

// Espaces insécables : « 7 h 05 » ne doit jamais être coupé en fin de ligne.

/** 425 -> '7 h 05' ; 45 -> '45 min' */
export function duree(minutes: number): string {
  const total = Math.round(minutes);
  if (total < 60) return `${total}\u00A0min`;
  return `${Math.floor(total / 60)}\u00A0h\u00A0${String(total % 60).padStart(2, '0')}`;
}

/** '07:30' -> '7 h 30' */
export function heure(h: Heure): string {
  return `${Number(h.slice(0, 2))}\u00A0h\u00A0${h.slice(3)}`;
}

/** 1 -> '1 nuit' ; 12 -> '12 nuits' */
export function nuitsNotees(n: number): string {
  return `${n}\u00A0nuit${n > 1 ? 's' : ''}`;
}

/** 91.6 -> '92 %' */
export function pourcent(v: number): string {
  return `${Math.round(v)}\u00A0%`;
}

function formater(date: DateLocale, options: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat('fr-FR', { ...options, timeZone: 'UTC' }).format(new Date(`${date}T12:00:00Z`));
}

/** 'Mardi 29 décembre' */
export function dateDuJour(date: DateLocale): string {
  const texte = formater(date, { weekday: 'long', day: 'numeric', month: 'long' });
  return texte.charAt(0).toUpperCase() + texte.slice(1);
}

/** 'mar.' */
export function jourCourt(date: DateLocale): string {
  return formater(date, { weekday: 'short' });
}

/** '29 déc.' */
export function dateCourte(date: DateLocale): string {
  return formater(date, { day: 'numeric', month: 'short' });
}

/** 'Mar. 29 déc.' */
export function jourEtDate(date: DateLocale): string {
  const texte = formater(date, { weekday: 'short', day: 'numeric', month: 'short' });
  return texte.charAt(0).toUpperCase() + texte.slice(1);
}

export function dateLongue(date: DateLocale): string {
  return formater(date, { day: 'numeric', month: 'long', year: 'numeric' });
}

/** Date du réveil -> { jours: 'Nuit de dimanche à lundi', dates: '27 déc. → 28 déc. 2026' } */
export function nomDeLaNuit(dateReveil: DateLocale): { jours: string; dates: string } {
  const veille = ajouterJours(dateReveil, -1);
  return {
    jours: `Nuit de ${formater(veille, { weekday: 'long' })} à ${formater(dateReveil, { weekday: 'long' })}`,
    dates: `${formater(veille, { day: 'numeric', month: 'short' })} → ${formater(dateReveil, { day: 'numeric', month: 'short', year: 'numeric' })}`,
  };
}

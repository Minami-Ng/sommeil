// Outils de dates et d'heures.
//
// Deux notions à ne pas confondre :
// - la POSITION : ce qu'affiche l'horloge, en minutes depuis minuit le jour du réveil.
//   23:30 la veille = -30, 00:30 = 30, 04:00 = 240. Elle sert aux moyennes et aux écarts
//   d'horaires : la moyenne de 23:30 et 00:30 donne bien minuit, et pas midi.
// - l'INSTANT : le moment réel, en millisecondes. Il sert aux durées, pour rester juste
//   les nuits où l'on change d'heure.

import type { DateLocale, Heure } from './types';

export const MINUTES_PAR_JOUR = 1440;
const MS_PAR_MINUTE = 60_000;
const MS_PAR_JOUR = MINUTES_PAR_JOUR * MS_PAR_MINUTE;

export interface Repere {
  position: number;
  instant: number;
}

const enUTC = (date: DateLocale): number => Date.parse(`${date}T00:00:00Z`);

export function heureValide(heure: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(heure);
}

export function dateValide(date: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const ms = enUTC(date);
  // Refuse aussi les dates impossibles comme le 30 février.
  return !Number.isNaN(ms) && new Date(ms).toISOString().slice(0, 10) === date;
}

export function fuseauValide(fuseau: string): boolean {
  try {
    formateur(fuseau);
    return true;
  } catch {
    return false;
  }
}

/** '07:30' -> 450 */
export function enMinutes(heure: Heure): number {
  return Number(heure.slice(0, 2)) * 60 + Number(heure.slice(3, 5));
}

/** 450 -> '07:30'. Accepte les positions négatives : -30 -> '23:30'. */
export function enHeure(position: number): Heure {
  const minutes = modulo(Math.round(position), MINUTES_PAR_JOUR);
  const deuxChiffres = (n: number) => String(n).padStart(2, '0');
  return `${deuxChiffres(Math.floor(minutes / 60))}:${deuxChiffres(minutes % 60)}`;
}

export function ajouterJours(date: DateLocale, jours: number): DateLocale {
  return new Date(enUTC(date) + jours * MS_PAR_JOUR).toISOString().slice(0, 10);
}

export function joursEntre(debut: DateLocale, fin: DateLocale): number {
  return Math.round((enUTC(fin) - enUTC(debut)) / MS_PAR_JOUR);
}

/**
 * Écart d'horloge entre une position et une heure de référence, par le chemin le plus court.
 * Positif = plus tard que la référence. Exemple : 00:20 par rapport à 23:50 -> +30.
 */
export function ecartHoraire(position: number, reference: Heure): number {
  const demiJour = MINUTES_PAR_JOUR / 2;
  return modulo(position - enMinutes(reference) + demiJour, MINUTES_PAR_JOUR) - demiJour;
}

export function dureeEnMinutes(debut: Repere, fin: Repere): number {
  return Math.round((fin.instant - debut.instant) / MS_PAR_MINUTE);
}

/** Premier moment où l'horloge affiche cette heure à cette date. */
export function repereLeJour(date: DateLocale, heure: Heure, fuseau: string): Repere {
  return { position: enMinutes(heure), instant: instantsPossibles(date, heure, fuseau)[0]! };
}

/** Dernière fois que l'horloge a affiché cette heure, avant (ou à) la référence. */
export function dernierAvant(
  heure: Heure,
  reference: Repere,
  dateReveil: DateLocale,
  fuseau: string,
): Repere {
  const jourReference = Math.floor(reference.position / MINUTES_PAR_JOUR);
  for (const jour of [jourReference, jourReference - 1, jourReference - 2]) {
    const instant = instantsPossibles(ajouterJours(dateReveil, jour), heure, fuseau).findLast(
      (candidat) => candidat <= reference.instant,
    );
    if (instant !== undefined) {
      return { position: jour * MINUTES_PAR_JOUR + enMinutes(heure), instant };
    }
  }
  throw new Error(`Impossible de placer ${heure} avant le réveil du ${dateReveil}`);
}

/** Première fois que l'horloge affiche cette heure, après (ou à) la référence. */
export function premierApres(
  heure: Heure,
  reference: Repere,
  dateReveil: DateLocale,
  fuseau: string,
): Repere {
  const jourReference = Math.floor(reference.position / MINUTES_PAR_JOUR);
  for (const jour of [jourReference, jourReference + 1, jourReference + 2]) {
    const instant = instantsPossibles(ajouterJours(dateReveil, jour), heure, fuseau).find(
      (candidat) => candidat >= reference.instant,
    );
    if (instant !== undefined) {
      return { position: jour * MINUTES_PAR_JOUR + enMinutes(heure), instant };
    }
  }
  throw new Error(`Impossible de placer ${heure} après le réveil du ${dateReveil}`);
}

// --- Fuseaux horaires et changement d'heure ---

/**
 * Instants réels où l'horloge affiche cette heure à cette date, du plus tôt au plus tard :
 * - un seul, presque toujours ;
 * - deux en octobre, car l'horloge passe deux fois entre 2 h et 3 h ;
 * - aucun en mars entre 2 h et 3 h : on garde alors l'heure d'hiver (2 h 30 = 3 h 30 d'été).
 */
function instantsPossibles(date: DateLocale, heure: Heure, fuseau: string): number[] {
  const commeUTC = enUTC(date) + enMinutes(heure) * MS_PAR_MINUTE;
  const decalageAvant = decalage(commeUTC - MS_PAR_JOUR, fuseau);
  const decalageApres = decalage(commeUTC + MS_PAR_JOUR, fuseau);
  const possibles = [...new Set([decalageAvant, decalageApres])]
    .map((d) => ({ d, instant: commeUTC - d }))
    .filter(({ d, instant }) => decalage(instant, fuseau) === d)
    .map(({ instant }) => instant)
    .sort((a, b) => a - b);
  return possibles.length > 0 ? possibles : [commeUTC - decalageAvant];
}

const QUART_D_HEURE = 15 * MS_PAR_MINUTE;
const decalagesConnus = new Map<string, number>();

/**
 * Décalage entre l'heure locale et l'heure universelle à un instant donné, en millisecondes.
 * Le calcul est lent : on le garde en mémoire par quart d'heure, car les changements d'heure
 * tombent toujours sur un quart d'heure rond.
 */
function decalage(instant: number, fuseau: string): number {
  const quart = Math.floor(instant / QUART_D_HEURE);
  const cle = `${fuseau} ${quart}`;
  let connu = decalagesConnus.get(cle);
  if (connu === undefined) {
    connu = calculerDecalage(quart * QUART_D_HEURE, fuseau);
    decalagesConnus.set(cle, connu);
  }
  return connu;
}

function calculerDecalage(instant: number, fuseau: string): number {
  const valeurs: Record<string, number> = {};
  for (const { type, value } of formateur(fuseau).formatToParts(instant)) {
    valeurs[type] = Number(value);
  }
  const { year, month, day, hour, minute, second } = valeurs;
  const local = Date.UTC(year!, month! - 1, day!, hour!, minute!, second!);
  return local - instant;
}

const formateurs = new Map<string, Intl.DateTimeFormat>();

function formateur(fuseau: string): Intl.DateTimeFormat {
  let f = formateurs.get(fuseau);
  if (!f) {
    f = new Intl.DateTimeFormat('en-US', {
      timeZone: fuseau,
      hourCycle: 'h23',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      second: 'numeric',
    });
    formateurs.set(fuseau, f);
  }
  return f;
}

function modulo(n: number, base: number): number {
  return ((n % base) + base) % base;
}

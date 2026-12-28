// Sauvegarde complète au format JSON : écriture, relecture prudente et rappel tous les 14 jours.

import { joursEntre } from '../domaine/temps';
import {
  CAUSES,
  type Cause,
  type DateLocale,
  type FacteurPersonnalise,
  type Facteurs,
  type Nuit,
  type Reglages,
} from '../domaine/types';
import { estEnregistrable, verifierNuit } from '../domaine/verification';

export const JOURS_ENTRE_SAUVEGARDES = 14;
const VERSION = 1;

export interface Contenu {
  nuits: Nuit[];
  reglages: Reglages;
}

/** La date d'export devient la date de dernière sauvegarde une fois le fichier restauré. */
export function ecrireSauvegarde(contenu: Contenu, aujourdhui: DateLocale): string {
  const { nuits, reglages } = contenu;
  return JSON.stringify(
    {
      application: 'sommeil',
      version: VERSION,
      exporteLe: aujourdhui,
      nuits,
      reglages: { ...reglages, derniereSauvegarde: aujourdhui },
    },
    null,
    2,
  );
}

export type Lecture = { ok: true; contenu: Contenu } | { ok: false; erreur: string };

/** Vérifie tout le fichier avant de toucher aux données : c'est tout ou rien. */
export function lireSauvegarde(texte: string): Lecture {
  let fichier: unknown;
  try {
    fichier = JSON.parse(texte);
  } catch {
    return { ok: false, erreur: "Ce fichier n'est pas une sauvegarde lisible." };
  }
  if (!estObjet(fichier) || fichier.application !== 'sommeil' || !Array.isArray(fichier.nuits)) {
    return { ok: false, erreur: "Ce fichier ne vient pas de l'app Sommeil." };
  }
  if (fichier.version !== VERSION) {
    return { ok: false, erreur: "Cette sauvegarde vient d'une autre version de l'app." };
  }
  const nuits: Nuit[] = [];
  const dates = new Set<string>();
  for (const [i, brute] of fichier.nuits.entries()) {
    const nuit = lireNuit(brute);
    if (!nuit || !estEnregistrable(verifierNuit(nuit, '9999-12-31'))) {
      const date = estObjet(brute) && typeof brute.dateReveil === 'string' ? brute.dateReveil : `n° ${i + 1}`;
      return { ok: false, erreur: `La nuit ${date} est illisible. Rien n'a été modifié.` };
    }
    if (dates.has(nuit.dateReveil)) {
      return { ok: false, erreur: `La nuit ${nuit.dateReveil} est en double. Rien n'a été modifié.` };
    }
    dates.add(nuit.dateReveil);
    nuits.push(nuit);
  }
  const reglages = lireReglagesBruts(fichier.reglages);
  if (!reglages) return { ok: false, erreur: "Les réglages sont illisibles. Rien n'a été modifié." };
  return { ok: true, contenu: { nuits, reglages } };
}

/**
 * Jours écoulés depuis la dernière sauvegarde, s'il est temps d'en refaire une, sinon `null`.
 * Sans aucune sauvegarde, on compte à partir de la première nuit.
 */
export function rappelSauvegarde(
  premiereNuit: DateLocale | null,
  derniereSauvegarde: DateLocale | null,
  aujourdhui: DateLocale,
): number | null {
  const depart = derniereSauvegarde ?? premiereNuit;
  if (premiereNuit === null || depart === null) return null;
  const jours = joursEntre(depart, aujourdhui);
  return jours >= JOURS_ENTRE_SAUVEGARDES ? jours : null;
}

// --- Relecture : on ne garde que les champs connus, avec le bon type ---

function estObjet(x: unknown): x is Record<string, unknown> {
  return typeof x === 'object' && x !== null && !Array.isArray(x);
}
const estTexte = (x: unknown): x is string => typeof x === 'string';
const estNombre = (x: unknown): x is number => typeof x === 'number';
const nulOu = <T>(x: unknown, test: (x: unknown) => x is T): x is T | null => x === null || test(x);
const estBooleen = (x: unknown): x is boolean => typeof x === 'boolean';
const estCause = (x: unknown): x is Cause => CAUSES.includes(x as Cause);

function lireNuit(x: unknown): Nuit | null {
  if (!estObjet(x)) return null;
  const { dateReveil, fuseau, causes, qualite, note } = x;
  const facteurs = lireFacteurs(x.facteurs);
  if (!estTexte(dateReveil) || !estTexte(fuseau) || !estTexte(note) || !facteurs) return null;
  if (!nulOu(qualite, estNombre) || !Array.isArray(causes) || !causes.every(estCause)) return null;
  const commun = { dateReveil, fuseau, causes, facteurs, qualite, note };
  if (x.type === 'blanche') return { ...commun, type: 'blanche' };
  if (x.type !== 'dormie') return null;

  const { miseAuLit, essaiDormir, reveilFinal, sortieDuLit } = x;
  const { minutesEndormissement, nombreReveils, minutesReveils } = x;
  if (!estTexte(miseAuLit) || !estTexte(essaiDormir)) return null;
  if (!estTexte(reveilFinal) || !estTexte(sortieDuLit)) return null;
  if (!estNombre(minutesEndormissement) || !estNombre(nombreReveils) || !estNombre(minutesReveils)) return null;
  return {
    ...commun,
    type: 'dormie',
    miseAuLit,
    essaiDormir,
    minutesEndormissement,
    nombreReveils,
    minutesReveils,
    reveilFinal,
    sortieDuLit,
  };
}

function lireFacteurs(x: unknown): Facteurs | null {
  if (!estObjet(x) || !estObjet(x.personnalises)) return null;
  const { dernierCafe, alcool, sport, ecranDerniereHeure, siesteMinutes, personnalises } = x;
  if (!nulOu(dernierCafe, estTexte) || !nulOu(sport, estTexte)) return null;
  if (!nulOu(alcool, estBooleen) || !nulOu(ecranDerniereHeure, estBooleen)) return null;
  if (!nulOu(siesteMinutes, estNombre) || !Object.values(personnalises).every(estBooleen)) return null;
  return {
    dernierCafe,
    alcool,
    sport,
    ecranDerniereHeure,
    siesteMinutes,
    personnalises: personnalises as Record<string, boolean>,
  };
}

function lireReglagesBruts(x: unknown): Reglages | null {
  if (!estObjet(x) || !Array.isArray(x.facteursPersonnalises)) return null;
  if (!nulOu(x.derniereSauvegarde, estTexte)) return null;
  const facteursPersonnalises: FacteurPersonnalise[] = [];
  for (const f of x.facteursPersonnalises as unknown[]) {
    if (!estObjet(f) || !estTexte(f.id) || !estTexte(f.nom) || !estBooleen(f.actif)) return null;
    facteursPersonnalises.push({ id: f.id, nom: f.nom, actif: f.actif });
  }
  return { facteursPersonnalises, derniereSauvegarde: x.derniereSauvegarde };
}

// Sauvegarde complète au format JSON : écriture, relecture prudente et rappel tous les 14 jours.

import { dateValide, heureValide, joursEntre } from '../domaine/temps';
import {
  APRES_REVEIL,
  AU_LIT,
  AVANT_LIT,
  CAUSES,
  ETATS,
  REGLAGES_PAR_DEFAUT,
  type Cible,
  type DateLocale,
  type FacteurPersonnalise,
  type Facteurs,
  type Heure,
  type Nuit,
  type Objectif,
  type Reglages,
} from '../domaine/types';
import { CASES_MAX } from '../domaine/soir';
import { estEnregistrable, verifierNuit } from '../domaine/verification';

export const JOURS_ENTRE_SAUVEGARDES = 14;
/**
 * Version 2 (étape 5) : objectif, plan, routine et signes.
 * Version 3 : raisons détaillées du soir, et raisons du lever.
 * Version 4 : questions neutres sur la soirée et le matin. Les fichiers plus anciens restent lisibles.
 */
const VERSION = 4;
const VERSIONS_LISIBLES: readonly unknown[] = [1, 2, 3, VERSION];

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
  if (!VERSIONS_LISIBLES.includes(fichier.version)) {
    return { ok: false, erreur: "Cette sauvegarde vient d'une autre version de l'app." };
  }
  const version = fichier.version as number;
  const nuits: Nuit[] = [];
  const dates = new Set<string>();
  for (const [i, brute] of fichier.nuits.entries()) {
    const nuit = lireNuit(brute, version);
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
  const reglages = lireReglagesBruts(fichier.reglages, version);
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
/** Une liste dont toutes les réponses existent dans l'app. */
const estListeDe = <T extends string>(x: unknown, choix: readonly T[]): x is T[] =>
  Array.isArray(x) && x.every((r) => choix.includes(r));

/** Ce que l'app ne demandait pas encore à l'époque du fichier : « pas répondu ». */
const AVANT_VERSION_3 = { raisonsLever: [] };
const AVANT_VERSION_4 = {
  noteeLe: null,
  avantLit: [],
  auLit: [],
  etats: [],
  plusTard: null,
  apresReveil: [],
  obligation: null,
};

function lireNuit(x: unknown, version: number): Nuit | null {
  if (!estObjet(x)) return null;
  if (version < 3) x = { ...x, ...AVANT_VERSION_3 };
  if (version < 4) x = { ...(x as object), ...AVANT_VERSION_4 };
  return lireNuitAJour(x as Record<string, unknown>, version);
}

function lireNuitAJour(x: Record<string, unknown>, version: number): Nuit | null {
  const { dateReveil, fuseau, noteeLe, avantLit, etats, obligation, causes, qualite, note } = x;
  const facteurs = lireFacteurs(x.facteurs, version);
  if (!estTexte(dateReveil) || !estTexte(fuseau) || !estTexte(note) || !facteurs) return null;
  if (!nulOu(noteeLe, estDate) || !nulOu(qualite, estNombre) || !nulOu(obligation, estBooleen)) return null;
  if (!estListeDe(avantLit, AVANT_LIT) || !estListeDe(etats, ETATS) || !estListeDe(causes, CAUSES)) return null;
  const commun = { dateReveil, fuseau, noteeLe, avantLit, etats, obligation, causes, facteurs, qualite, note };
  if (x.type === 'blanche') return { ...commun, type: 'blanche' };
  if (x.type !== 'dormie') return null;

  const { miseAuLit, essaiDormir, reveilFinal, sortieDuLit } = x;
  const { minutesEndormissement, nombreReveils, minutesReveils } = x;
  if (!estTexte(miseAuLit) || !estTexte(essaiDormir)) return null;
  if (!estTexte(reveilFinal) || !estTexte(sortieDuLit)) return null;
  const { auLit, plusTard, apresReveil, raisonsLever } = x;
  if (!estListeDe(auLit, AU_LIT) || !nulOu(plusTard, estBooleen)) return null;
  if (!estListeDe(apresReveil, APRES_REVEIL) || !estListeDe(raisonsLever, APRES_REVEIL)) return null;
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
    auLit,
    plusTard,
    apresReveil,
    raisonsLever,
  };
}

function lireFacteurs(x: unknown, version: number): Facteurs | null {
  if (!estObjet(x) || !estObjet(x.personnalises)) return null;
  const { dernierCafe, alcool, sport, ecranDerniereHeure, siesteMinutes, personnalises } = x;
  if (!nulOu(dernierCafe, estTexte) || !nulOu(sport, estTexte)) return null;
  if (!nulOu(alcool, estBooleen) || !nulOu(ecranDerniereHeure, estBooleen)) return null;
  if (!nulOu(siesteMinutes, estNombre) || !Object.values(personnalises).every(estBooleen)) return null;
  const inhabituel = version < 4 ? null : x.inhabituel;
  if (!nulOu(inhabituel, estBooleen)) return null;
  return {
    dernierCafe,
    alcool,
    sport,
    ecranDerniereHeure,
    siesteMinutes,
    inhabituel,
    personnalises: personnalises as Record<string, boolean>,
  };
}

function lireReglagesBruts(x: unknown, version: number): Reglages | null {
  if (!estObjet(x) || !Array.isArray(x.facteursPersonnalises)) return null;
  if (!nulOu(x.derniereSauvegarde, estTexte)) return null;
  const facteursPersonnalises: FacteurPersonnalise[] = [];
  for (const f of x.facteursPersonnalises as unknown[]) {
    if (!estObjet(f) || !estTexte(f.id) || !estTexte(f.nom) || !estBooleen(f.actif)) return null;
    facteursPersonnalises.push({ id: f.id, nom: f.nom, actif: f.actif });
  }
  const communs = { facteursPersonnalises, derniereSauvegarde: x.derniereSauvegarde };
  if (version === 1) return { ...REGLAGES_PAR_DEFAUT, ...communs };

  const { objectif, cibles, reponseLever, routine, casesDuSoir, casesFaites, signes } = x;
  if (!nulOu(objectif, estObjectif) || !Array.isArray(cibles) || !cibles.every(estCible)) return null;
  if (!nulOu(reponseLever, estReponse) || !nulOu(casesFaites, estSoiree)) return null;
  if (!estObjet(routine) || !estNombre(routine.finActivites) || !estNombre(routine.preparation)) return null;
  if (!estListeDeTextes(casesDuSoir) || casesDuSoir.length > CASES_MAX || !estObjet(signes)) return null;
  const { respiration, somnolenceVolant } = signes;
  if (!nulOu(respiration, estBooleen) || !nulOu(somnolenceVolant, estBooleen)) return null;
  return {
    ...communs,
    objectif: objectif && { dureeVisee: objectif.dureeVisee, leverSouhaite: objectif.leverSouhaite },
    cibles: cibles.map(({ depuis, coucher, lever }) => ({ depuis, coucher, lever })),
    reponseLever: reponseLever && { jour: reponseLever.jour, accepte: reponseLever.accepte },
    routine: { finActivites: routine.finActivites, preparation: routine.preparation },
    casesDuSoir,
    casesFaites: casesFaites && { jour: casesFaites.jour, cases: casesFaites.cases },
    signes: { respiration, somnolenceVolant },
  };
}

const estDate = (x: unknown): x is DateLocale => estTexte(x) && dateValide(x);
const estHeure = (x: unknown): x is Heure => estTexte(x) && heureValide(x);
const estListeDeTextes = (x: unknown): x is string[] => Array.isArray(x) && x.every(estTexte);
const estObjectif = (x: unknown): x is Objectif =>
  estObjet(x) && estNombre(x.dureeVisee) && x.dureeVisee > 0 && estHeure(x.leverSouhaite);
const estCible = (x: unknown): x is Cible =>
  estObjet(x) && estDate(x.depuis) && estHeure(x.coucher) && estHeure(x.lever);
const estReponse = (x: unknown): x is { jour: DateLocale; accepte: boolean } =>
  estObjet(x) && estDate(x.jour) && estBooleen(x.accepte);
const estSoiree = (x: unknown): x is { jour: DateLocale; cases: string[] } =>
  estObjet(x) && estDate(x.jour) && estListeDeTextes(x.cases);

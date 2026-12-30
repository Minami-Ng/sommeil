// Modèle de données : à quoi ressemble une nuit enregistrée.
// Aucune valeur calculée n'est stockée ici : les durées se recalculent toujours
// à partir de la saisie, comme une vue SQL à partir d'une table.

/** Date au format 'AAAA-MM-JJ'. */
export type DateLocale = string;

/** Heure affichée par l'horloge, au format 'HH:MM'. */
export type Heure = string;

// Les réponses à choix multiple. Retirer une valeur d'une liste rendrait illisibles
// les nuits et les sauvegardes qui la contiennent.

export const SUR_ECRAN = ['videos', 'reseaux', 'jeux', 'messages', 'creation'] as const;

/** Dans l'heure avant d'aller au lit. `travail` peut se faire avec ou sans écran. */
export const AVANT_LIT = [
  'rien',
  'videos',
  'reseaux',
  'jeux',
  'messages',
  'lecture',
  'creation',
  'ecoute',
  'proches',
  'repas',
  'douche',
  'travail',
  'autre',
] as const;
export type AvantLit = (typeof AVANT_LIT)[number];

/** Au lit, lumière encore allumée. */
export const AU_LIT = ['rien', 'videos', 'reseaux', 'jeux', 'messages', 'lecture', 'ecoute', 'autre'] as const;
export type AuLit = (typeof AU_LIT)[number];

/** Au moment de vouloir dormir. `gene` = bruit, chaleur, douleur. */
export const ETATS = ['sommeil', 'pas-sommeil', 'pensees', 'gene'] as const;
export type Etat = (typeof ETATS)[number];

export const ACTIVITES_DU_MATIN = ['videos', 'reseaux', 'jeux', 'messages', 'lecture'] as const;
export const MAL_A_SE_LEVER = ['alarme-repoussee', 'encore-sommeil', 'bien-au-lit'] as const;

/** Au lit après le dernier réveil. */
export const APRES_REVEIL = ['rien', ...ACTIVITES_DU_MATIN, ...MAL_A_SE_LEVER, 'autre'] as const;
export type ApresReveil = (typeof APRES_REVEIL)[number];

/**
 * ANCIENNE question, « Qu'est-ce qui a retardé ton sommeil ? », posée jusqu'au 29 décembre 2026.
 * `occupe` = une activité non précisée. Gardée pour relire les nuits de cette époque.
 */
export const CAUSES = [
  'rien',
  'videos',
  'reseaux',
  'jeux',
  'messages',
  'lecture',
  'creation',
  'travail',
  'proches',
  'occupe',
  'pas-sommeil',
  'au-lit-sans-dormir',
  'autre',
] as const;
export type Cause = (typeof CAUSES)[number];

/**
 * Facteurs de la veille. Partout, `null` veut dire « pas répondu »,
 * ce qui est différent de « non » (comme NULL et FALSE en SQL).
 */
export interface Facteurs {
  dernierCafe: Heure | 'aucun' | null;
  alcool: boolean | null;
  sport: Heure | 'aucun' | null;
  /** ANCIENNE question : l'écran se déduit maintenant des activités (voir activites.ts). */
  ecranDerniereHeure: boolean | null;
  /** 0 = pas de sieste. */
  siesteMinutes: number | null;
  /** Malade, en voyage, dans un autre lit : cette nuit est laissée hors des comparaisons. */
  inhabituel: boolean | null;
  /** Facteurs personnalisables : identifiant du facteur -> oui / non. */
  personnalises: Record<string, boolean>;
}

interface NuitCommune {
  /** Clé unique : la nuit appartient à la date du réveil. */
  dateReveil: DateLocale;
  /** Fuseau du téléphone au moment de la saisie, par exemple 'Europe/Paris'. */
  fuseau: string;
  /** Jour où la nuit a été notée : plus on attend, moins le souvenir est sûr. `null` = inconnu. */
  noteeLe: DateLocale | null;
  /** Pour toutes les listes : vide = pas répondu, 'rien' = rien fait. */
  avantLit: AvantLit[];
  etats: Etat[];
  /** Cours, travail ou rendez-vous ce matin-là. */
  obligation: boolean | null;
  /** ANCIENNE question, toujours vide pour les nouvelles nuits. */
  causes: Cause[];
  facteurs: Facteurs;
  /** De 1 à 5. */
  qualite: number | null;
  note: string;
}

export interface NuitDormie extends NuitCommune {
  type: 'dormie';
  miseAuLit: Heure;
  /** Heure où j'ai essayé de dormir : c'est le « coucher réel » du plan. */
  essaiDormir: Heure;
  minutesEndormissement: number;
  nombreReveils: number;
  minutesReveils: number;
  reveilFinal: Heure;
  sortieDuLit: Heure;
  /** À lire avec `activitesAuLit`, qui répond « rien » si la lumière s'est éteinte aussitôt. */
  auLit: AuLit[];
  /** Lumière éteinte plus tard que voulu. */
  plusTard: boolean | null;
  /** À lire avec `activitesApresReveil`. */
  apresReveil: ApresReveil[];
  /** ANCIENNE question, « plus tard que prévu, pourquoi ? », toujours vide pour les nouvelles nuits. */
  raisonsLever: ApresReveil[];
}

/** Nuit sans sommeil : un seul appui, aucune heure demandée. */
export interface NuitBlanche extends NuitCommune {
  type: 'blanche';
}

export type Nuit = NuitDormie | NuitBlanche;

/** Une étape du plan. Chaque changement ajoute une ligne, on n'écrase jamais l'ancienne. */
export interface Cible {
  /** Date de réveil de la première nuit concernée. */
  depuis: DateLocale;
  coucher: Heure;
  /** Lever habituel à ce moment-là : il dit quand la nuit se termine, ce n'est pas un conseil. */
  lever: Heure;
}

export interface FacteurPersonnalise {
  id: string;
  nom: string;
  /** Faux = retiré de la saisie. Ses anciennes réponses sont gardées. */
  actif: boolean;
}

/** Signes à signaler à un médecin. `null` = pas répondu. */
export interface Signes {
  /** Ronflements importants ou pauses respiratoires. */
  respiration: boolean | null;
  somnolenceVolant: boolean | null;
}

export interface Reglages {
  facteursPersonnalises: FacteurPersonnalise[];
  derniereSauvegarde: DateLocale | null;
  /** « Je veux dormir à » : l'heure à atteindre petit à petit. `null` = pas encore choisie. */
  coucherSouhaite: Heure | null;
  /** Historique du plan, une ligne par changement. */
  cibles: Cible[];
  /** Minutes entre la fin des écrans et le coucher conseillé. */
  finDesEcrans: number;
  signes: Signes;
}

export const REGLAGES_PAR_DEFAUT: Reglages = {
  facteursPersonnalises: [],
  derniereSauvegarde: null,
  coucherSouhaite: null,
  cibles: [],
  finDesEcrans: 60,
  signes: { respiration: null, somnolenceVolant: null },
};

export const FACTEURS_VIDES: Facteurs = {
  dernierCafe: null,
  alcool: null,
  sport: null,
  ecranDerniereHeure: null,
  siesteMinutes: null,
  inhabituel: null,
  personnalises: {},
};

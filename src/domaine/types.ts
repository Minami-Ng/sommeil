// Modèle de données : à quoi ressemble une nuit enregistrée.
// Aucune valeur calculée n'est stockée ici : les durées se recalculent toujours
// à partir de la saisie, comme une vue SQL à partir d'une table.

/** Date au format 'AAAA-MM-JJ'. */
export type DateLocale = string;

/** Heure affichée par l'horloge, au format 'HH:MM'. */
export type Heure = string;

/**
 * Ce qu'on faisait au lieu de dormir. `occupe` = autre activité, ou activité non précisée :
 * c'était le seul choix jusqu'au 29 décembre 2026, les anciennes nuits l'ont gardé.
 */
export const ACTIVITES = [
  'videos',
  'reseaux',
  'jeux',
  'messages',
  'lecture',
  'creation',
  'travail',
  'proches',
  'occupe',
] as const;
export const SANS_SOMMEIL = ['pas-sommeil', 'au-lit-sans-dormir'] as const;

/** Ce qui a retardé le sommeil, le soir. */
export const CAUSES = ['rien', ...ACTIVITES, ...SANS_SOMMEIL, 'autre'] as const;
export type Cause = (typeof CAUSES)[number];

export const ACTIVITES_DU_MATIN = ['videos', 'reseaux', 'jeux', 'messages', 'lecture'] as const;
export const MAL_A_SE_LEVER = ['encore-sommeil', 'alarme-repoussee', 'bien-au-lit'] as const;

/** Ce qui a retardé la sortie du lit, le matin. */
export const RAISONS_LEVER = ['rien', ...ACTIVITES_DU_MATIN, ...MAL_A_SE_LEVER, 'autre'] as const;
export type RaisonLever = (typeof RAISONS_LEVER)[number];

/**
 * Facteurs de la veille. Partout, `null` veut dire « pas répondu »,
 * ce qui est différent de « non » (comme NULL et FALSE en SQL).
 */
export interface Facteurs {
  dernierCafe: Heure | 'aucun' | null;
  alcool: boolean | null;
  sport: Heure | 'aucun' | null;
  ecranDerniereHeure: boolean | null;
  /** 0 = pas de sieste. */
  siesteMinutes: number | null;
  /** Facteurs personnalisables : identifiant du facteur -> oui / non. */
  personnalises: Record<string, boolean>;
}

interface NuitCommune {
  /** Clé unique : la nuit appartient à la date du réveil. */
  dateReveil: DateLocale;
  /** Fuseau du téléphone au moment de la saisie, par exemple 'Europe/Paris'. */
  fuseau: string;
  /** Liste vide = pas répondu. */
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
  /** Liste vide = pas répondu. */
  raisonsLever: RaisonLever[];
}

/** Nuit sans sommeil : un seul appui, aucune heure demandée. */
export interface NuitBlanche extends NuitCommune {
  type: 'blanche';
}

export type Nuit = NuitDormie | NuitBlanche;

export interface Objectif {
  /** Durée de sommeil visée, en minutes (450 = 7 h 30). */
  dureeVisee: number;
  /** Heure de lever à atteindre à terme. */
  leverSouhaite: Heure;
}

/** Une étape du plan. Chaque changement ajoute une ligne, on n'écrase jamais l'ancienne. */
export interface Cible {
  /** Date de réveil de la première nuit concernée. */
  depuis: DateLocale;
  coucher: Heure;
  lever: Heure;
}

export interface FacteurPersonnalise {
  id: string;
  nom: string;
  /** Faux = retiré de la saisie. Ses anciennes réponses sont gardées. */
  actif: boolean;
}

/** Minutes avant le coucher conseillé. */
export interface Routine {
  finActivites: number;
  preparation: number;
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
  /** `null` tant que l'heure de lever visée n'est pas choisie. */
  objectif: Objectif | null;
  /** Historique du plan, une ligne par changement. */
  cibles: Cible[];
  /** Dernière réponse à une proposition d'avancer le lever. */
  reponseLever: { jour: DateLocale; accepte: boolean } | null;
  routine: Routine;
  /** 3 cases au maximum. */
  casesDuSoir: string[];
  /** Cases cochées ce soir-là. Aucun historique : la soirée suivante écrase la précédente. */
  casesFaites: { jour: DateLocale; cases: string[] } | null;
  signes: Signes;
}

export const DUREE_VISEE_PAR_DEFAUT = 450;

export const REGLAGES_PAR_DEFAUT: Reglages = {
  facteursPersonnalises: [],
  derniereSauvegarde: null,
  objectif: null,
  cibles: [],
  reponseLever: null,
  routine: { finActivites: 60, preparation: 30 },
  casesDuSoir: ['Éteindre les jeux et les écrans', 'Baisser les lumières', 'Poser le téléphone loin du lit'],
  casesFaites: null,
  signes: { respiration: null, somnolenceVolant: null },
};

export const FACTEURS_VIDES: Facteurs = {
  dernierCafe: null,
  alcool: null,
  sport: null,
  ecranDerniereHeure: null,
  siesteMinutes: null,
  personnalises: {},
};

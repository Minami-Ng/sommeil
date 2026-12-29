// Export CSV, pour Power BI ou pandas : une ligne par nuit.
// - Séparateur virgule et nombres entiers seulement : aucun souci de virgule décimale française.
// - Oui / non = 1 / 0 ; case vide = pas répondu.

import { decomposerRetard, efficacite, estDormie, placerNuit, tempsAuLit, tempsDeSommeil } from '../domaine/calculs';
import { activitesApresReveil, activitesAuLit, ecranAuLit, ecranAvantLit, ecranLeSoir } from '../domaine/activites';
import { dureeEnMinutes, joursEntre } from '../domaine/temps';
import {
  APRES_REVEIL,
  AU_LIT,
  AVANT_LIT,
  ETATS,
  type FacteurPersonnalise,
  type Nuit,
  type NuitDormie,
} from '../domaine/types';

type Valeur = string | number | boolean | null;
type Colonne = [nom: string, valeur: (n: Nuit) => Valeur];

const siDormie = (lire: (n: NuitDormie) => Valeur) => (n: Nuit) => estDormie(n) ? lire(n) : null;
/** Une colonne par réponse possible : 1, 0, ou vide si la question n'a pas eu de réponse. */
function parReponse(prefixe: string, choix: readonly string[], lire: (n: Nuit) => readonly string[]): Colonne[] {
  return choix.map((c) => [
    `${prefixe}_${c.replaceAll('-', '_')}`,
    (n) => (lire(n).length > 0 ? lire(n).includes(c) : null),
  ]);
}
/** Les questions d'avant le 29 décembre 2026 : une case pour toutes les réponses, vide depuis. */
const enUneCase = (reponses: readonly string[]) => (reponses.length > 0 ? reponses.join(' | ') : null);
const aEuLieu = (v: string | null) => (v === null ? null : v !== 'aucun');
const heureSeule = (v: string | null) => (v === 'aucun' ? null : v);

const COLONNES: Colonne[] = [
  ['date_reveil', (n) => n.dateReveil],
  ['nuit_blanche', (n) => n.type === 'blanche'],
  ['mise_au_lit', siDormie((n) => n.miseAuLit)],
  ['essai_dormir', siDormie((n) => n.essaiDormir)],
  ['reveil_final', siDormie((n) => n.reveilFinal)],
  ['sortie_du_lit', siDormie((n) => n.sortieDuLit)],
  ['endormissement_min', siDormie((n) => n.minutesEndormissement)],
  ['reveils_nombre', siDormie((n) => n.nombreReveils)],
  ['reveils_min', siDormie((n) => n.minutesReveils)],
  ['au_lit_avant_essai_min', siDormie((n) => decomposerRetard(n, n.miseAuLit).auLitAvantEssai)],
  ['au_lit_apres_reveil_min', siDormie((n) => minutesApresReveil(n))],
  ['temps_au_lit_min', siDormie(tempsAuLit)],
  ['temps_sommeil_min', tempsDeSommeil],
  ['efficacite_pct', (n) => arrondi(efficacite(n))],
  ['qualite', (n) => n.qualite],
  ...parReponse('avant_lit', AVANT_LIT, (n) => n.avantLit),
  ...parReponse('au_lit', AU_LIT, (n) => (estDormie(n) ? activitesAuLit(n) : [])),
  ['ecran_avant_lit', ecranAvantLit],
  ['ecran_au_lit', siDormie(ecranAuLit)],
  ['ecran_soir', ecranLeSoir],
  ...parReponse('etat', ETATS, (n) => n.etats),
  ['eteint_plus_tard_que_voulu', siDormie((n) => n.plusTard)],
  ...parReponse('apres_reveil', APRES_REVEIL, (n) => (estDormie(n) ? activitesApresReveil(n) : [])),
  ['obligation_matin', (n) => n.obligation],
  ['cafe', (n) => aEuLieu(n.facteurs.dernierCafe)],
  ['cafe_heure', (n) => heureSeule(n.facteurs.dernierCafe)],
  ['alcool', (n) => n.facteurs.alcool],
  ['sport', (n) => aEuLieu(n.facteurs.sport)],
  ['sport_heure', (n) => heureSeule(n.facteurs.sport)],
  ['sieste_min', (n) => n.facteurs.siesteMinutes],
  ['nuit_inhabituelle', (n) => n.facteurs.inhabituel],
];

const FIN: Colonne[] = [
  ['note', (n) => n.note],
  ['fuseau', (n) => n.fuseau],
  ['notee_apres_jours', (n) => n.noteeLe && joursEntre(n.dateReveil, n.noteeLe)],
  ['ancienne_question_retard', (n) => enUneCase(n.causes)],
  ['ancienne_question_lever', siDormie((n) => enUneCase(n.raisonsLever))],
];

export function ecrireCSV(nuits: readonly Nuit[], facteurs: readonly FacteurPersonnalise[]): string {
  const colonnes: Colonne[] = [
    ...COLONNES,
    ...facteurs.map((f): Colonne => [`facteur: ${f.nom}`, (n) => n.facteurs.personnalises[f.id] ?? null]),
    ...FIN,
  ];
  const lignes = [
    colonnes.map(([nom]) => enCellule(nom)),
    ...nuits.map((n) => colonnes.map(([, valeur]) => enCellule(valeur(n)))),
  ];
  // \uFEFF en tête : indique à Power BI et Excel que le fichier est en UTF-8 (accents corrects).
  return '\uFEFF' + lignes.map((l) => l.join(',')).join('\r\n') + '\r\n';
}

function minutesApresReveil(n: NuitDormie): number {
  const { reveilFinal, sortieDuLit } = placerNuit(n);
  return dureeEnMinutes(reveilFinal, sortieDuLit);
}

function arrondi(n: number | null): number | null {
  return n === null ? null : Math.round(n);
}

function enCellule(v: Valeur): string {
  if (v === null) return '';
  if (typeof v === 'boolean') return v ? '1' : '0';
  const texte = String(v);
  return /[",\r\n]/.test(texte) ? `"${texte.replaceAll('"', '""')}"` : texte;
}

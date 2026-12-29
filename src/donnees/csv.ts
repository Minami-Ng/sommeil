// Export CSV, pour Power BI ou pandas : une ligne par nuit.
// - Séparateur virgule et nombres entiers seulement : aucun souci de virgule décimale française.
// - Oui / non = 1 / 0 ; case vide = pas répondu.

import { decomposerRetard, efficacite, estDormie, tempsAuLit, tempsDeSommeil } from '../domaine/calculs';
import { famillesDeCauses } from '../domaine/causes';
import { CAUSES, RAISONS_LEVER, type Cause, type FacteurPersonnalise, type Nuit } from '../domaine/types';

type Valeur = string | number | boolean | null;
type Colonne = [nom: string, valeur: (n: Nuit) => Valeur];

const siDormie = (lire: (n: Extract<Nuit, { type: 'dormie' }>) => Valeur) => (n: Nuit) =>
  estDormie(n) ? lire(n) : null;
const siRepondu = (reponses: readonly string[], valeur: Valeur) => (reponses.length > 0 ? valeur : null);
const nomDeColonne = (prefixe: string, raison: string) => `${prefixe}_${raison.replaceAll('-', '_')}`;
/** `cause_occupe` garde son sens d'origine : une activité, quelle qu'elle soit. Les autres colonnes la précisent. */
const aLieu = (n: Nuit, c: Cause) => (c === 'occupe' ? famillesDeCauses(n.causes).comportement : n.causes.includes(c));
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
  ['temps_au_lit_min', siDormie(tempsAuLit)],
  ['temps_sommeil_min', tempsDeSommeil],
  ['efficacite_pct', (n) => arrondi(efficacite(n))],
  ['qualite', (n) => n.qualite],
  ...CAUSES.map((c): Colonne => [nomDeColonne('cause', c), (n) => siRepondu(n.causes, aLieu(n, c))]),
  ...RAISONS_LEVER.map((r): Colonne => [
    nomDeColonne('lever', r),
    siDormie((n) => siRepondu(n.raisonsLever, n.raisonsLever.includes(r))),
  ]),
  ['cafe', (n) => aEuLieu(n.facteurs.dernierCafe)],
  ['cafe_heure', (n) => heureSeule(n.facteurs.dernierCafe)],
  ['alcool', (n) => n.facteurs.alcool],
  ['sport', (n) => aEuLieu(n.facteurs.sport)],
  ['sport_heure', (n) => heureSeule(n.facteurs.sport)],
  ['ecran_derniere_heure', (n) => n.facteurs.ecranDerniereHeure],
  ['sieste_min', (n) => n.facteurs.siesteMinutes],
];

const FIN: Colonne[] = [
  ['note', (n) => n.note],
  ['fuseau', (n) => n.fuseau],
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

function arrondi(n: number | null): number | null {
  return n === null ? null : Math.round(n);
}

function enCellule(v: Valeur): string {
  if (v === null) return '';
  if (typeof v === 'boolean') return v ? '1' : '0';
  const texte = String(v);
  return /[",\r\n]/.test(texte) ? `"${texte.replaceAll('"', '""')}"` : texte;
}

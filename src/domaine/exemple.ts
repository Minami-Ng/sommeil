// Nuits INVENTÉES pour essayer l'écran Tendances. Aucune ne vient de vraies données.
// Elles vivent dans une base à part (voir donnees/exemple.ts), jamais avec les vraies nuits.

import { cibleEnVigueur } from './plan';
import { ciblesAJour } from './soir';
import { ajouterJours, enHeure, enMinutes } from './temps';
import { matinDeWeekend } from './tendances';
import {
  FACTEURS_VIDES,
  REGLAGES_PAR_DEFAUT,
  type ApresReveil,
  type AuLit,
  type AvantLit,
  type DateLocale,
  type Etat,
  type Facteurs,
  type Nuit,
  type Reglages,
} from './types';

const JOURS = 97;
const NUIT_BLANCHE = 52;
/** Une réponse répétée sort plus souvent au tirage. */
const SOIRS_CHARGES: AvantLit[] = ['videos', 'videos', 'videos', 'reseaux', 'reseaux', 'jeux', 'jeux', 'messages', 'creation', 'travail', 'proches'];
const SOIRS_CALMES: AvantLit[] = ['videos', 'videos', 'lecture', 'lecture', 'ecoute', 'proches', 'proches', 'repas', 'douche', 'messages', 'rien'];
const AU_LIT_LONGTEMPS: AuLit[] = ['reseaux', 'reseaux', 'reseaux', 'videos', 'videos', 'messages', 'lecture'];
const AU_LIT_UN_PEU: AuLit[] = ['lecture', 'lecture', 'reseaux', 'messages', 'ecoute', 'rien'];
const MATINS: ApresReveil[] = ['reseaux', 'reseaux', 'reseaux', 'bien-au-lit', 'bien-au-lit', 'videos', 'encore-sommeil', 'alarme-repoussee', 'messages'];

/** Tirage pseudo-aléatoire : toujours la même suite, pour un exemple qui ne change pas. */
function tirage(graine: number): () => number {
  let etat = graine;
  return () => {
    etat = (Math.imul(etat, 1664525) + 1013904223) >>> 0;
    return etat / 2 ** 32;
  };
}

/** Une personne imaginaire qui suit le plan de l'app, avec des soirs plus difficiles que d'autres. */
export function inventerExemple(fin: DateLocale): { nuits: Nuit[]; reglages: Reglages } {
  const hasard = tirage(7);
  const hasardFacteurs = tirage(21); // À part : les facteurs peuvent changer sans déplacer les nuits.
  const hasardReponses = tirage(35); // À part aussi, pour la même raison.
  const piocher = <T>(choix: readonly T[]) => choix[Math.floor(hasardReponses() * choix.length)]!;
  const entre = (min: number, max: number) => Math.round((min + hasard() * (max - min)) / 5) * 5;
  const nuits: Nuit[] = [];
  const reglages: Reglages = {
    ...REGLAGES_PAR_DEFAUT,
    facteursPersonnalises: [{ id: 'dehors', nom: 'Dehors en journée', actif: true }],
    objectif: { dureeVisee: 450, leverSouhaite: '07:00' },
  };

  for (let i = 0; i < JOURS; i++) {
    const dateReveil = ajouterJours(fin, i - JOURS + 1);
    const cible = cibleEnVigueur(reglages.cibles, dateReveil);
    const [oubliee, occupe, difficile] = [hasard() < 0.08, hasard() < 0.4, hasard() < 0.2];
    const avantLit = occupe ? [...new Set([piocher(SOIRS_CHARGES), piocher(SOIRS_CHARGES)])] : [piocher(SOIRS_CALMES)];
    const etats: Etat[] = difficile ? [hasard() < 0.6 ? 'pensees' : 'pas-sommeil'] : ['sommeil'];
    if (!difficile && hasardReponses() < 0.1) etats.push('pensees');

    const weekend = matinDeWeekend(dateReveil);
    // Coucher en minutes après midi, pour rester positif de part et d'autre de minuit.
    const coucherCible = cible ? (enMinutes(cible.coucher) + 720) % 1440 : 720;
    const extinction = coucherCible + (occupe ? entre(15, 50) : entre(-10, 10)) + (weekend ? 20 : 0);
    const miseAuLit = extinction - (occupe ? entre(10, 35) : entre(0, 10));
    const sortie = enMinutes(cible?.lever ?? '08:00') + entre(-5, 15) + (weekend ? entre(25, 60) : 0);
    const nombreReveils = Math.floor(hasard() * 3);

    // Lien inventé : le café est plus fréquent les soirs difficiles.
    const arrive = (chance: number) => hasardFacteurs() < chance;
    const facteurs: Facteurs = arrive(0.1)
      ? FACTEURS_VIDES
      : {
          dernierCafe: arrive(difficile ? 0.95 : 0.3) ? '16:00' : 'aucun',
          alcool: arrive(0.08),
          sport: arrive(0.3) ? '18:30' : 'aucun',
          ecranDerniereHeure: null,
          siesteMinutes: arrive(0.05) ? 20 : 0,
          inhabituel: arrive(0.03),
          personnalises: { dehors: arrive(0.5) },
        };

    const commun = {
      dateReveil,
      fuseau: 'Europe/Paris',
      noteeLe: dateReveil,
      avantLit,
      etats,
      obligation: !weekend,
      causes: [],
      facteurs,
      note: '',
    };
    if (i === NUIT_BLANCHE) {
      nuits.push({ ...commun, type: 'blanche', qualite: null });
    } else if (!oubliee || i === JOURS - 1) {
      const reveil = sortie - entre(0, 15);
      nuits.push({
        ...commun,
        type: 'dormie',
        miseAuLit: enHeure(miseAuLit - 720),
        essaiDormir: enHeure(extinction - 720),
        minutesEndormissement: difficile ? entre(35, 60) : entre(5, 20),
        nombreReveils,
        minutesReveils: nombreReveils * entre(5, 10),
        reveilFinal: enHeure(reveil),
        sortieDuLit: enHeure(sortie),
        auLit: miseAuLit === extinction ? [] : [piocher(occupe ? AU_LIT_LONGTEMPS : AU_LIT_UN_PEU)],
        plusTard: hasardReponses() < (occupe ? 0.85 : 0.1),
        apresReveil: reveil === sortie ? [] : [piocher(MATINS)],
        raisonsLever: [],
        qualite: difficile ? 2 : occupe ? 3 : 4,
      });
    }
    reglages.reponseLever = { jour: dateReveil, accepte: true };
    reglages.cibles = ciblesAJour(nuits, reglages, dateReveil) ?? reglages.cibles;
  }
  return { nuits, reglages };
}

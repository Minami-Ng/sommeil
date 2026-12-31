// Vérifie une saisie avant de l'enregistrer.
// - 'erreur' : la nuit est impossible, elle fausserait les calculs.
// - 'a-verifier' : la nuit est possible mais surprenante, on peut enregistrer quand même.

import { t } from '../textes';
import { etatContradictoire } from './activites';
import { placerNuit, tempsDeSommeil } from './calculs';
import { dateValide, dureeEnMinutes, fuseauValide, heureValide } from './temps';
import type { DateLocale, Nuit, NuitDormie } from './types';

export interface Probleme {
  gravite: 'erreur' | 'a-verifier';
  champ: string;
  message: string;
}

/** Au-delà, deux heures ont presque sûrement été saisies dans le mauvais ordre. */
const ECART_MAX_AU_LIT = 12 * 60;
const ECART_MAX_NUIT = 18 * 60;
const SOMMEIL_SURPRENANT = 14 * 60;

export function verifierNuit(nuit: Nuit, aujourdhui: DateLocale): Probleme[] {
  const problemes: Probleme[] = [];
  const erreur = (champ: string, message: string) =>
    problemes.push({ gravite: 'erreur', champ, message });

  if (!dateValide(nuit.dateReveil)) erreur('dateReveil', t.verification.dateInexistante);
  else if (nuit.dateReveil > aujourdhui) erreur('dateReveil', t.verification.dateFuture);
  if (!fuseauValide(nuit.fuseau)) erreur('fuseau', t.verification.fuseau);

  if (nuit.qualite !== null && !(entierPositif(nuit.qualite) && nuit.qualite >= 1 && nuit.qualite <= 5)) {
    erreur('qualite', t.verification.qualite);
  }
  // Impossible depuis le formulaire. Protège contre une sauvegarde modifiée à la main.
  const rienTropAccompagne = (champ: string, reponses: readonly string[]) => {
    if (reponses.includes('rien') && reponses.length > 1) {
      erreur(champ, t.verification.rienAccompagne);
    }
  };
  rienTropAccompagne('avantLit', nuit.avantLit);
  rienTropAccompagne('causes', nuit.causes);
  if (etatContradictoire(nuit.etats)) erreur('etats', t.verification.etatsContraires);
  for (const champ of ['dernierCafe', 'sport'] as const) {
    const valeur = nuit.facteurs[champ];
    if (valeur !== null && valeur !== 'aucun' && !heureValide(valeur)) {
      erreur(champ, t.verification.heure);
    }
  }
  const sieste = nuit.facteurs.siesteMinutes;
  if (sieste !== null && !entierPositif(sieste)) erreur('siesteMinutes', t.verification.minutes);

  if (nuit.type === 'dormie') {
    for (const champ of ['miseAuLit', 'essaiDormir', 'reveilFinal', 'sortieDuLit'] as const) {
      if (!heureValide(nuit[champ])) erreur(champ, t.verification.heure);
    }
    for (const champ of ['minutesEndormissement', 'nombreReveils', 'minutesReveils'] as const) {
      if (!entierPositif(nuit[champ])) erreur(champ, t.verification.nombre);
    }
    if (nuit.nombreReveils === 0 && nuit.minutesReveils > 0) {
      erreur('nombreReveils', t.verification.minutesSansReveil);
    }
    for (const champ of ['auLit', 'apresReveil', 'raisonsLever'] as const) rienTropAccompagne(champ, nuit[champ]);
    // L'ordre des heures ne se vérifie que si chaque champ est déjà valide.
    if (problemes.length === 0) problemes.push(...verifierOrdre(nuit));
  }
  return problemes;
}

export function estEnregistrable(problemes: readonly Probleme[]): boolean {
  return problemes.every((p) => p.gravite !== 'erreur');
}

function verifierOrdre(nuit: NuitDormie): Probleme[] {
  const { miseAuLit, essaiDormir, reveilFinal, sortieDuLit } = placerNuit(nuit);
  const problemes: Probleme[] = [];
  if (dureeEnMinutes(miseAuLit, essaiDormir) > ECART_MAX_AU_LIT) {
    problemes.push({
      gravite: 'erreur',
      champ: 'essaiDormir',
      message: t.verification.eteintAvantLit,
    });
  }
  if (dureeEnMinutes(essaiDormir, reveilFinal) > ECART_MAX_NUIT) {
    problemes.push({
      gravite: 'erreur',
      champ: 'reveilFinal',
      message: t.verification.reveilAvantEteint,
    });
  }
  if (dureeEnMinutes(reveilFinal, sortieDuLit) > ECART_MAX_AU_LIT) {
    problemes.push({
      gravite: 'erreur',
      champ: 'sortieDuLit',
      message: t.verification.deboutAvantReveil,
    });
  }
  if (problemes.length > 0) return problemes;

  const sommeil = tempsDeSommeil(nuit);
  if (sommeil <= 0) {
    return [
      {
        gravite: 'erreur',
        champ: 'minutesEndormissement',
        message: t.verification.tropDeMinutes,
      },
    ];
  }
  if (sommeil > SOMMEIL_SURPRENANT) {
    return [
      {
        gravite: 'a-verifier',
        champ: 'essaiDormir',
        message: t.verification.sommeilTresLong,
      },
    ];
  }
  return [];
}

function entierPositif(n: number): boolean {
  return Number.isInteger(n) && n >= 0;
}

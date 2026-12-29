// Vérifie une saisie avant de l'enregistrer.
// - 'erreur' : la nuit est impossible, elle fausserait les calculs.
// - 'a-verifier' : la nuit est possible mais surprenante, on peut enregistrer quand même.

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

  if (!dateValide(nuit.dateReveil)) erreur('dateReveil', "Cette date n'existe pas.");
  else if (nuit.dateReveil > aujourdhui) erreur('dateReveil', 'Cette date est dans le futur.');
  if (!fuseauValide(nuit.fuseau)) erreur('fuseau', 'Fuseau horaire inconnu.');

  if (nuit.qualite !== null && !(entierPositif(nuit.qualite) && nuit.qualite >= 1 && nuit.qualite <= 5)) {
    erreur('qualite', 'La qualité va de 1 à 5.');
  }
  // Impossible depuis le formulaire. Protège contre une sauvegarde modifiée à la main.
  const rienTropAccompagne = (champ: string, reponses: readonly string[]) => {
    if (reponses.includes('rien') && reponses.length > 1) {
      erreur(champ, 'Choisis « Rien » tout seul, ou d’autres réponses sans « Rien ».');
    }
  };
  rienTropAccompagne('avantLit', nuit.avantLit);
  rienTropAccompagne('causes', nuit.causes);
  if (etatContradictoire(nuit.etats)) erreur('etats', 'Choisis « J’avais sommeil » ou « Pas sommeil », pas les deux.');
  for (const champ of ['dernierCafe', 'sport'] as const) {
    const valeur = nuit.facteurs[champ];
    if (valeur !== null && valeur !== 'aucun' && !heureValide(valeur)) {
      erreur(champ, "Cette heure n'est pas valide.");
    }
  }
  const sieste = nuit.facteurs.siesteMinutes;
  if (sieste !== null && !entierPositif(sieste)) erreur('siesteMinutes', 'Écris un nombre de minutes.');

  if (nuit.type === 'dormie') {
    for (const champ of ['miseAuLit', 'essaiDormir', 'reveilFinal', 'sortieDuLit'] as const) {
      if (!heureValide(nuit[champ])) erreur(champ, "Cette heure n'est pas valide.");
    }
    for (const champ of ['minutesEndormissement', 'nombreReveils', 'minutesReveils'] as const) {
      if (!entierPositif(nuit[champ])) erreur(champ, 'Écris un nombre entier, 0 ou plus.');
    }
    if (nuit.nombreReveils === 0 && nuit.minutesReveils > 0) {
      erreur('nombreReveils', 'Tu as noté des minutes sans dormir, mais aucun réveil.');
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
      message: '« Lumière éteinte » est avant « Au lit ». Vérifie ces deux heures.',
    });
  }
  if (dureeEnMinutes(essaiDormir, reveilFinal) > ECART_MAX_NUIT) {
    problemes.push({
      gravite: 'erreur',
      champ: 'reveilFinal',
      message: '« Réveil » est avant « Lumière éteinte ». Vérifie ces deux heures.',
    });
  }
  if (dureeEnMinutes(reveilFinal, sortieDuLit) > ECART_MAX_AU_LIT) {
    problemes.push({
      gravite: 'erreur',
      champ: 'sortieDuLit',
      message: '« Debout » est avant « Réveil ». Vérifie ces deux heures.',
    });
  }
  if (problemes.length > 0) return problemes;

  const sommeil = tempsDeSommeil(nuit);
  if (sommeil <= 0) {
    return [
      {
        gravite: 'erreur',
        champ: 'minutesEndormissement',
        message: 'Tu as noté plus de minutes sans dormir que la nuit n’en compte. Vérifie les minutes et les heures.',
      },
    ];
  }
  if (sommeil > SOMMEIL_SURPRENANT) {
    return [
      {
        gravite: 'a-verifier',
        champ: 'essaiDormir',
        message: 'Ça fait plus de 14 heures de sommeil. Les heures sont-elles bonnes ?',
      },
    ];
  }
  return [];
}

function entierPositif(n: number): boolean {
  return Number.isInteger(n) && n >= 0;
}

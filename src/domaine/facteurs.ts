import type { FacteurPersonnalise } from './types';

export const FACTEURS_MAX = 2;

/**
 * Applique le nom saisi dans un champ de facteur personnalisable.
 * - Nouveau nom sur un facteur existant : simple correction, les réponses restent liées.
 * - Champ vidé : le facteur est retiré de la saisie, ses réponses sont gardées.
 * - Nom d'un facteur déjà retiré : on le réactive, avec ses anciennes réponses.
 */
export function nommerFacteur(
  facteurs: readonly FacteurPersonnalise[],
  id: string | null,
  nomSaisi: string,
  nouvelId: string,
): FacteurPersonnalise[] {
  const nom = nomSaisi.trim();
  if (id !== null) {
    return facteurs.map((f) => (f.id !== id ? f : nom ? { ...f, nom } : { ...f, actif: false }));
  }
  if (!nom || facteurs.filter((f) => f.actif).length >= FACTEURS_MAX) return [...facteurs];
  const ancien = facteurs.find((f) => !f.actif && f.nom.toLowerCase() === nom.toLowerCase());
  if (ancien) return facteurs.map((f) => (f === ancien ? { ...f, actif: true } : f));
  return [...facteurs, { id: nouvelId, nom, actif: true }];
}

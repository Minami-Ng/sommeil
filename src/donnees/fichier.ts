/**
 * Remet un fichier à l'utilisateur : feuille de partage sur téléphone
 * (« Enregistrer dans Fichiers »), téléchargement classique sur ordinateur.
 * Renvoie faux si le partage a été annulé.
 */
export async function remettreFichier(nom: string, texte: string, type: string): Promise<boolean> {
  const fichier = new File([texte], nom, { type });
  const tactile = window.matchMedia('(pointer: coarse)').matches;
  if (tactile && navigator.canShare?.({ files: [fichier] })) {
    try {
      await navigator.share({ files: [fichier] });
      return true;
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return false;
      // Partage impossible pour une autre raison : on tente le téléchargement.
    }
  }
  const adresse = URL.createObjectURL(fichier);
  const lien = document.createElement('a');
  lien.href = adresse;
  lien.download = nom;
  lien.click();
  setTimeout(() => URL.revokeObjectURL(adresse), 60_000);
  return true;
}

// Lu à 3 h du matin, les yeux mi-clos : presque noir, peu de mots.
// Ni heure, ni chronomètre, ni saisie, ni lien.

import { t } from '../textes';

export function EcranDeNuit({ fermer }: { fermer: () => void }) {
  return (
    <main className="nuit">
      <h1>{t.ecranDeNuit.titre}</h1>
      {t.ecranDeNuit.lignes.map((ligne) => (
        <p key={ligne}>{ligne}</p>
      ))}
      <button type="button" onClick={fermer}>
        {t.ecranDeNuit.fermer}
      </button>
    </main>
  );
}

// Lu à 3 h du matin, les yeux mi-clos : presque noir, peu de mots.
// Ni heure, ni chronomètre, ni saisie, ni lien. Zuzu y est presque éteint, et immobile.

import { t } from '../textes';
import { Zuzu } from './Zuzu';

export function EcranDeNuit({ fermer }: { fermer: () => void }) {
  return (
    <main className="nuit">
      <Zuzu humeur="endormi" sombre />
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

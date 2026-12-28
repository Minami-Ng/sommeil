import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { lireTout } from './donnees/base';
import { Reglages } from './ecrans/Reglages';
import { Saisie } from './ecrans/Saisie';
import { useAujourdhui } from './ecrans/useAujourdhui';

const ONGLETS = [
  { id: 'saisie', nom: 'Saisie' },
  { id: 'reglages', nom: 'Réglages' },
] as const;

export function App() {
  const [onglet, setOnglet] = useState<(typeof ONGLETS)[number]['id']>('saisie');
  const aujourdhui = useAujourdhui();
  // Se met à jour tout seul à chaque changement dans la base.
  const contenu = useLiveQuery(() => lireTout());

  const aller = (id: typeof onglet) => {
    setOnglet(id);
    window.scrollTo(0, 0);
  };

  return (
    <>
      <main>
        {contenu && onglet === 'saisie' && (
          <Saisie {...contenu} aujourdhui={aujourdhui} ouvrirReglages={() => aller('reglages')} />
        )}
        {contenu && onglet === 'reglages' && <Reglages {...contenu} aujourdhui={aujourdhui} />}
      </main>
      <nav aria-label="Écrans">
        {ONGLETS.map(({ id, nom }) => (
          <button key={id} type="button" aria-current={onglet === id ? 'page' : undefined} onClick={() => aller(id)}>
            {nom}
          </button>
        ))}
      </nav>
    </>
  );
}

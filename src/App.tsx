import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useState } from 'react';
import { nuitEnCours, planDuSoir } from './domaine/soir';
import type { DateLocale } from './domaine/types';
import { lireTout, mettreLePlanAJour } from './donnees/base';
import { Aujourdhui } from './ecrans/Aujourdhui';
import { EcranDeNuit } from './ecrans/EcranDeNuit';
import { Reglages } from './ecrans/Reglages';
import { Saisie } from './ecrans/Saisie';
import { Tendances } from './ecrans/Tendances';
import { useMoment } from './ecrans/useMoment';

const ONGLETS = [
  { id: 'aujourdhui', nom: "Aujourd'hui", dessin: 'M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1z' },
  { id: 'saisie', nom: 'Ma nuit', dessin: 'M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z' },
  { id: 'tendances', nom: 'Mes stats', dessin: 'M5 20v-7M12 20V5M19 20V9' },
  {
    id: 'reglages',
    nom: 'Réglages',
    dessin: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM9 15a2 2 0 1 0 0 4 2 2 0 0 0 0-4z',
  },
] as const;

export function App() {
  const [onglet, setOnglet] = useState<(typeof ONGLETS)[number]['id']>('aujourdhui');
  const [moment, relireMoment] = useMoment();
  const { aujourdhui, jour, heure } = moment;
  // On retient la nuit, pas « ouvert » : une fois levé, l'app revient d'elle-même à l'accueil.
  const [ecranDeNuit, setEcranDeNuit] = useState<DateLocale | null>(null);
  // Se met à jour tout seul à chaque changement dans la base.
  const contenu = useLiveQuery(() => lireTout());

  const plan = contenu && planDuSoir(contenu.nuits, contenu.reglages, jour);
  const nuitSaisie = contenu?.nuits.some((n) => n.dateReveil === jour) ?? false;
  const estLaNuit = nuitEnCours(heure, plan?.etat === 'pret' ? plan.cible : null, nuitSaisie);

  useEffect(() => {
    if (contenu) mettreLePlanAJour(jour).catch(() => {}); // L'affichage n'en dépend pas : on réessaiera.
  }, [contenu, jour]);

  const aller = (id: typeof onglet) => {
    relireMoment();
    setOnglet(id);
    window.scrollTo(0, 0);
  };

  if (ecranDeNuit === jour || (ecranDeNuit && estLaNuit)) return <EcranDeNuit fermer={() => setEcranDeNuit(null)} />;

  return (
    <>
      <main>
        {contenu && plan && onglet === 'aujourdhui' && (
          <Aujourdhui
            {...contenu}
            jour={jour}
            plan={plan}
            estLaNuit={estLaNuit}
            saisir={() => aller('saisie')}
            ouvrirReglages={() => aller('reglages')}
            ouvrirEcranDeNuit={() => setEcranDeNuit(jour)}
          />
        )}
        {contenu && onglet === 'saisie' && (
          <Saisie {...contenu} aujourdhui={aujourdhui} jour={jour} ouvrirReglages={() => aller('reglages')} />
        )}
        {contenu && onglet === 'tendances' && <Tendances {...contenu} jour={jour} />}
        {contenu && plan && onglet === 'reglages' && <Reglages {...contenu} aujourdhui={aujourdhui} jour={jour} plan={plan} />}
      </main>
      <nav aria-label="Écrans">
        {ONGLETS.map(({ id, nom, dessin }) => (
          <button key={id} type="button" aria-current={onglet === id ? 'page' : undefined} onClick={() => aller(id)}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d={dessin} />
            </svg>
            {nom}
          </button>
        ))}
      </nav>
    </>
  );
}

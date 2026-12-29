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
  { id: 'aujourdhui', nom: "Aujourd'hui" },
  { id: 'saisie', nom: 'Saisie' },
  { id: 'tendances', nom: 'Tendances' },
  { id: 'reglages', nom: 'Réglages' },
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

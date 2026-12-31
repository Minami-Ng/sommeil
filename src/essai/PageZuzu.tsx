// Page de test, pour valider les dessins avant de les mettre dans l'app.
// Elle n'est jamais mise en ligne : `npm run build` ne fabrique que index.html.

import { useState } from 'react';
import { Nid, type Palier } from '../ecrans/Nid';
import { Zuzu, type Humeur } from '../ecrans/Zuzu';
import { IconeZuzu } from '../images/IconeZuzu';
import { t } from '../textes';

const HUMEURS: { humeur: Humeur; nom: string; quand: string; phrase: string }[] = [
  { humeur: 'en-forme', nom: 'En forme', quand: 'Qualité 4 ou 5', phrase: t.zuzu['en-forme'] },
  { humeur: 'calme', nom: 'Calme', quand: 'Qualité 3', phrase: t.zuzu.calme },
  { humeur: 'decoiffe', nom: 'Décoiffé', quand: 'Qualité 1 ou 2', phrase: t.zuzu.decoiffe },
  { humeur: 'endormi', nom: 'Endormi', quand: 'Aucune nuit notée ce matin', phrase: t.zuzu.oubli },
  { humeur: 'baille', nom: 'Il bâille', quand: 'Le soir', phrase: t.zuzu.soir },
];

const NIDS: { palier: Palier; nom: string }[] = [
  { palier: 'feuille', nom: 'Dès 1 nuit : une feuille' },
  { palier: 'hamac', nom: 'Dès 7 nuits : un hamac' },
  { palier: 'cabane', nom: 'Dès 21 nuits : une cabane' },
  { palier: 'palais', nom: 'Dès 60 nuits : un palais dans les arbres' },
];

export function PageZuzu() {
  const [humeur, setHumeur] = useState<Humeur>('baille');
  const [fois, setFois] = useState(0);
  return (
    <main>
      <h1>Zuzu, page de test</h1>
      <p className="gris">Zuzu et ses nids ne sont pas encore dans ton app. Dis-moi ce que tu veux garder ou changer.</p>

      <h2>1. Ses 5 humeurs</h2>
      <button type="button" onClick={() => setFois(fois + 1)}>
        Revoir les gestes
      </button>
      <div className="grille" key={fois}>
        {HUMEURS.map((h) => (
          <figure key={h.humeur}>
            <Zuzu humeur={h.humeur} />
            <figcaption>
              <b>{h.nom}</b>
              <span className="gris">{h.quand}</span>
              <span>« {h.phrase} »</span>
            </figcaption>
          </figure>
        ))}
      </div>

      <h2>2. Son nid</h2>
      <div className="choix">
        {HUMEURS.map((h) => (
          <button key={h.humeur} type="button" aria-pressed={humeur === h.humeur} onClick={() => setHumeur(h.humeur)}>
            {h.nom}
          </button>
        ))}
      </div>
      <div className="grille nids">
        {NIDS.map((n) => (
          <figure key={n.palier}>
            <Nid palier={n.palier}>
              <Zuzu humeur={humeur} />
            </Nid>
            <figcaption>{n.nom}</figcaption>
          </figure>
        ))}
      </div>

      <h2>3. L'icône</h2>
      <div className="telephones">
        {['sombre', 'clair'].map((fond) => (
          <div key={fond} className={`accueil-iphone ${fond}`}>
            <div>
              <div className="icone">
                <IconeZuzu />
              </div>
              {t.app.nom}
            </div>
          </div>
        ))}
      </div>

      <h2>4. « Je n'arrive pas à dormir »</h2>
      <p className="gris">Presque éteint et immobile. À regarder dans le noir : trop visible, ou bien ?</p>
      <div className="ecran-de-nuit">
        <Zuzu humeur="endormi" sombre />
        <p>Rien ne presse.</p>
      </div>

      <h2>5. En tout petit</h2>
      <div className="petits">
        {[40, 56, 76].map((taille) => (
          <div key={taille}>
            {HUMEURS.map((h) => (
              <div key={h.humeur} style={{ width: taille }}>
                <Zuzu humeur={h.humeur} />
              </div>
            ))}
          </div>
        ))}
      </div>
    </main>
  );
}

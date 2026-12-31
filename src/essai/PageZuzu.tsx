// Page de test : essayer Zuzu sans attendre 60 nuits. Elle utilise les mêmes règles et les mêmes dessins que l'app.
// Elle n'est jamais mise en ligne : `npm run build` ne fabrique que index.html.

import { useState } from 'react';
import { nuit } from '../domaine/fabrique';
import { nuitEnCours } from '../domaine/soir';
import { palierDuNid, zuzuMaintenant, type Humeur, type Palier } from '../domaine/zuzu';
import { Nid } from '../ecrans/Nid';
import { Phrase, Zuzu } from '../ecrans/Zuzu';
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

const HEURES = ['09:00', '22:45', '23:45'];
const QUALITES = [null, 1, 2, 3, 4, 5] as const;

/** Comme à l'accueil, avec un coucher conseillé à 23 h 30 et les écrans éteints une heure avant. */
function Essai() {
  const [nuits, setNuits] = useState(7);
  const [heure, setHeure] = useState(HEURES[0]!);
  const [notee, setNotee] = useState(true);
  const [qualite, setQualite] = useState<(typeof QUALITES)[number]>(5);
  const coucher = '23:30';
  const zuzu = zuzuMaintenant({
    heure,
    nombreDeNuits: nuits,
    nuit: notee ? nuit({ qualite }) : undefined,
    estLaNuit: nuitEnCours(heure, { coucher, lever: '07:30' }, notee),
    soir: { coucher, finDesEcrans: 60, attendreSomnolence: false },
  });
  return (
    <figure className="essai">
      <div>
        <Nid palier={palierDuNid(nuits)}>
          <Zuzu humeur={zuzu.humeur} />
        </Nid>
        <div className="parole">
          <Phrase parole={zuzu.parole} />
        </div>
      </div>
      <div className="reglages">
        <label>
          Nuits notées : <b>{nuits}</b>
          <input type="range" min="0" max="70" value={nuits} onChange={(e) => setNuits(Number(e.target.value))} />
        </label>
        <div className="choix">
          {HEURES.map((h) => (
            <button key={h} type="button" aria-pressed={h === heure} onClick={() => setHeure(h)}>
              {h.replace(':', ' h ')}
            </button>
          ))}
        </div>
        <p className="gris">Comment as-tu dormi ?</p>
        <div className="choix">
          <button type="button" aria-pressed={!notee} onClick={() => setNotee(false)}>
            Nuit pas notée
          </button>
          {QUALITES.map((q) => (
            <button
              key={q}
              type="button"
              aria-pressed={notee && q === qualite}
              onClick={() => {
                setNotee(true);
                setQualite(q);
              }}
            >
              {q === null ? 'Pas répondu' : t.reponses.qualites[q - 1]}
            </button>
          ))}
        </div>
      </div>
    </figure>
  );
}

export function PageZuzu() {
  const [humeur, setHumeur] = useState<Humeur>('baille');
  const [fois, setFois] = useState(0);
  return (
    <main>
      <h1>Zuzu, page de test</h1>
      <p className="gris">Les mêmes dessins et les mêmes règles que dans l'app, sans toucher à tes nuits.</p>

      <h2>1. Essaie-le</h2>
      <Essai />

      <h2>2. Ses 5 humeurs</h2>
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

      <h2>3. Son nid</h2>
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

      <h2>4. L'icône</h2>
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

      <h2>5. « Je n'arrive pas à dormir »</h2>
      <p className="gris">Presque éteint et immobile. À regarder dans le noir.</p>
      <div className="ecran-de-nuit">
        <Zuzu humeur="endormi" sombre />
        <p>Rien ne presse.</p>
      </div>

      <h2>6. En tout petit</h2>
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

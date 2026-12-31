// Page de test : essayer Zuzu sans attendre 60 nuits. Elle utilise les mêmes règles et les mêmes dessins que l'app.
// Elle n'est jamais mise en ligne : `npm run build` ne fabrique que index.html.

import { useState } from 'react';
import { nuit, nuitBlanche, semaine } from '../domaine/fabrique';
import { nuitEnCours } from '../domaine/soir';
import { enHeure } from '../domaine/temps';
import { palierDuNid, zuzuMaintenant, type Humeur, type Palier, type Parole } from '../domaine/zuzu';
import { duree } from '../ecrans/format';
import { Nid } from '../ecrans/Nid';
import { Bulle, Zuzu } from '../ecrans/Zuzu';
import { IconeZuzu } from '../images/IconeZuzu';
import { t } from '../textes';

const HUMEURS: { humeur: Humeur; nom: string; quand: string }[] = [
  { humeur: 'en-forme', nom: 'En forme', quand: 'Qualité 4 ou 5' },
  { humeur: 'calme', nom: 'Calme', quand: 'Qualité 3, ou pas répondu' },
  { humeur: 'decoiffe', nom: 'Décoiffé', quand: 'Qualité 1 ou 2, ou moins de 5 h de sommeil' },
  { humeur: 'endormi', nom: 'Endormi', quand: 'La nuit, ou aucune nuit notée ce matin' },
  { humeur: 'baille', nom: 'Il bâille', quand: 'Le soir' },
];

const QUAND: Record<Parole, string> = {
  blanche: 'Nuit blanche',
  'moins-de-3h': 'Moins de 3 h',
  'moins-de-5h': 'De 3 à 5 h',
  'moins-de-6h': 'De 5 à 6 h',
  'court-mais-bon': 'De 3 à 6 h, mais bien dormi',
  'moins-de-7h': 'De 6 à 7 h',
  belle: 'De 7 à 9 h',
  tranquille: 'De 7 à 9 h, qualité moyenne',
  compliquee: '7 h ou plus, mais mal dormi',
  'plus-de-9h': 'Plus de 9 h',
  oubli: 'Nuit pas encore notée',
  soir: 'Avant le coucher conseillé',
};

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
  const [qualite, setQualite] = useState<(typeof QUALITES)[number]>(null);
  const [sommeil, setSommeil] = useState(480);
  const coucher = '23:30';
  const reveil = enHeure(22 * 60 + sommeil);
  const derniere =
    sommeil === 0
      ? nuitBlanche({ qualite })
      : nuit({ miseAuLit: '22:00', essaiDormir: '22:00', minutesEndormissement: 0, reveilFinal: reveil, sortieDuLit: reveil, qualite });
  // Les nuits d'avant font toutes 7 h 30 : c'est l'habitude.
  const avant = semaine('2026-06-09', Array<string>(Math.max(0, nuits - 1)).fill('23:15'));
  const zuzu = zuzuMaintenant({
    heure,
    nuits: nuits === 0 ? [] : [...avant, derniere],
    nuit: notee ? derniere : undefined,
    estLaNuit: nuitEnCours(heure, { coucher, lever: '07:30' }, notee),
    soir: { coucher, finDesEcrans: 60, attendreSomnolence: false },
  });
  return (
    <figure className="essai">
      <div>
        <div className="parole">
          <Bulle parole={zuzu.parole} ecart={zuzu.ecart} pointe="bas" />
        </div>
        <Nid palier={palierDuNid(nuits)}>
          <Zuzu humeur={zuzu.humeur} />
        </Nid>
      </div>
      <div className="reglages">
        <label>
          Sommeil : <b>{duree(sommeil)}</b> <span className="gris">(d'habitude, 7 h 30)</span>
          <input type="range" min="0" max="660" step="10" value={sommeil} onChange={(e) => setSommeil(Number(e.target.value))} />
        </label>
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
            </figcaption>
          </figure>
        ))}
      </div>

      <h2>3. Ses commentaires</h2>
      <dl className="commentaires">
        {(Object.keys(QUAND) as Parole[]).map((parole) => (
          <div key={parole}>
            <dt className="gris">{QUAND[parole]}</dt>
            <dd>{t.zuzu[parole]}</dd>
          </div>
        ))}
      </dl>

      <h2>4. Son nid</h2>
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

      <h2>5. L'icône</h2>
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

      <h2>6. « Je n'arrive pas à dormir »</h2>
      <p className="gris">Presque éteint et immobile. À regarder dans le noir.</p>
      <div className="ecran-de-nuit">
        <Zuzu humeur="endormi" sombre />
        <p>Rien ne presse.</p>
      </div>

      <h2>7. En tout petit</h2>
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

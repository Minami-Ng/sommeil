import { memo } from 'react';
import { NUITS_PAR_GROUPE, comparerFacteurs, type FacteurFixe, type Mesure } from '../domaine/comparaison';
import type { FacteurPersonnalise, Nuit } from '../domaine/types';
import { NOMS_FACTEURS, duree, nuitsNotees } from './format';

interface Props {
  nuits: Nuit[];
  personnalises: FacteurPersonnalise[];
}

/**
 * Porte sur toutes les nuits : en 7 ou 30 jours, on n'a presque jamais 10 nuits avec et 10 sans.
 * `memo` : rien n'est recalculé quand le doigt glisse sur un graphique.
 */
export const Comparaisons = memo(function Comparaisons({ nuits, personnalises }: Props) {
  const comparaisons = comparerFacteurs(nuits, personnalises);
  const nom = (id: string) => NOMS_FACTEURS[id as FacteurFixe] ?? personnalises.find((p) => p.id === id)?.nom;
  const enAttente = comparaisons.filter((c) => c.mesures === null);
  const pretes = comparaisons.length > enAttente.length;
  return (
    <section className="carte">
      <h2>Tes habitudes et ton sommeil</h2>
      <p className="discret">
        Dors-tu différemment après un café ou un écran au lit ? On compare toutes tes nuits depuis le début, sauf celles
        « pas comme d'habitude ».
      </p>
      {comparaisons.map(
        (c) =>
          c.mesures && (
            <table className="comparaison" key={c.id}>
              <caption>{nom(c.id)}</caption>
              <thead>
                <tr>
                  <td />
                  <th scope="col">
                    Avec <small>{nuitsNotees(c.nuitsAvec)}</small>
                  </th>
                  <th scope="col">
                    Sans <small>{nuitsNotees(c.nuitsSans)}</small>
                  </th>
                  <th scope="col">Écart</th>
                </tr>
              </thead>
              <tbody>
                <Ligne titre="Sommeil" mesure={c.mesures.sommeil} />
                <Ligne titre="Pour t'endormir" mesure={c.mesures.endormissement} />
              </tbody>
            </table>
          ),
      )}
      {pretes && (
        <p className="discret">
          <b>Un écart ne prouve pas la cause.</b> Le week-end ou le stress peuvent aussi jouer. « Pas net » : avec ce nombre de
          nuits, c'est peut-être juste le hasard.
        </p>
      )}
      {enAttente.length > 0 && (
        <div>
          <h3>{pretes ? 'Pas encore assez de nuits' : 'Rien à comparer pour le moment'}</h3>
          <p className="discret">
            Il faut {NUITS_PAR_GROUPE} nuits avec et {NUITS_PAR_GROUPE} nuits sans pour comparer.
          </p>
          <ul className="attente">
            {enAttente.map((c) => (
              <li key={c.id}>
                <span>{nom(c.id)}</span>
                <span>
                  {c.nuitsAvec} avec, {c.nuitsSans} sans
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
});

function Ligne({ titre, mesure }: { titre: string; mesure: Mesure }) {
  const ecart = Math.round(mesure.avec) - Math.round(mesure.sans);
  return (
    <tr>
      <th scope="row">{titre}</th>
      <td>{duree(mesure.avec)}</td>
      <td>{duree(mesure.sans)}</td>
      <td>{mesure.net ? <b>{`${ecart > 0 ? '+' : '−'}${duree(Math.abs(ecart))}`}</b> : <span className="discret">pas net</span>}</td>
    </tr>
  );
}

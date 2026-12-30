import { NUITS_PAR_GROUPE, type Comparaison, type FacteurFixe, type Mesure } from '../domaine/comparaison';
import type { FacteurPersonnalise } from '../domaine/types';
import { NOMS_FACTEURS, duree, nuitsNotees } from './format';

interface Props {
  /** Toutes les nuits : en 7 ou 30 jours, on n'a presque jamais 10 nuits avec et 10 sans. */
  comparaisons: Comparaison[];
  personnalises: FacteurPersonnalise[];
}

type Prete = Comparaison & { mesures: NonNullable<Comparaison['mesures']> };
const estPrete = (c: Comparaison): c is Prete => c.mesures !== null;

const nommer = (personnalises: FacteurPersonnalise[]) => (id: string) =>
  NOMS_FACTEURS[id as FacteurFixe] ?? personnalises.find((p) => p.id === id)?.nom;

/** Arrondir avant de soustraire : l'écart affiché est celui des deux moyennes affichées. */
const ecart = (m: Mesure) => Math.round(m.avec) - Math.round(m.sans);

/** L'essentiel : les écarts nets en toutes lettres, le reste en une ligne. */
export function Comparaisons({ comparaisons, personnalises }: Props) {
  const nom = nommer(personnalises);
  const pretes = comparaisons.filter(estPrete);
  const nettes = pretes.filter((c) => c.mesures.sommeil.net || c.mesures.endormissement.net);
  const pasNettes = pretes.filter((c) => !nettes.includes(c));
  return (
    <section className="carte">
      <h2>Tes habitudes et ton sommeil</h2>
      {pretes.length === 0 && (
        <p>
          Pas encore assez de nuits. Il en faut {NUITS_PAR_GROUPE} avec et {NUITS_PAR_GROUPE} sans, par exemple avec et sans
          écran au lit.
        </p>
      )}
      {nettes.map(({ id, nuitsAvec, nuitsSans, mesures: { sommeil, endormissement } }) => (
        <div key={id}>
          <h3 className="serre">{nom(id)}</h3>
          {sommeil.net && (
            <p>
              <b>{duree(Math.abs(ecart(sommeil)))}</b> de sommeil en {ecart(sommeil) > 0 ? 'plus' : 'moins'}
            </p>
          )}
          {endormissement.net && (
            <p>
              <b>{duree(Math.abs(ecart(endormissement)))}</b> de {ecart(endormissement) > 0 ? 'plus' : 'moins'} pour t'endormir
            </p>
          )}
          <p className="discret">
            {nuitsNotees(nuitsAvec)} avec, {nuitsSans} sans
          </p>
        </div>
      ))}
      {pasNettes.length > 0 && (
        <p>
          <b>Pas net</b>, peut-être le hasard : {pasNettes.map((c) => nom(c.id)).join(' · ')}
        </p>
      )}
      {pretes.length > 0 && <p className="discret">Un écart ne prouve pas la cause : autre chose peut jouer, comme le week-end.</p>}
    </section>
  );
}

/** Tous les chiffres, y compris le nombre de nuits qui manquent. */
export function ComparaisonsEnChiffres({ comparaisons, personnalises }: Props) {
  const nom = nommer(personnalises);
  const enAttente = comparaisons.filter((c) => !estPrete(c));
  return (
    <>
      <p className="discret">Toutes tes nuits, sauf celles « pas comme d'habitude ».</p>
      {comparaisons.filter(estPrete).map((c) => (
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
      ))}
      {enAttente.length > 0 && (
        <div>
          <h3>Pas encore assez de nuits</h3>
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
    </>
  );
}

function Ligne({ titre, mesure }: { titre: string; mesure: Mesure }) {
  const e = ecart(mesure);
  return (
    <tr>
      <th scope="row">{titre}</th>
      <td>{duree(mesure.avec)}</td>
      <td>{duree(mesure.sans)}</td>
      <td>{mesure.net ? <b>{`${e > 0 ? '+' : '−'}${duree(Math.abs(e))}`}</b> : <span className="discret">pas net</span>}</td>
    </tr>
  );
}

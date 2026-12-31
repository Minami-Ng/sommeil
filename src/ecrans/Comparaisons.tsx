import { NUITS_PAR_GROUPE, type Comparaison, type FacteurFixe, type Mesure } from '../domaine/comparaison';
import type { FacteurPersonnalise } from '../domaine/types';
import { t } from '../textes';
import { Riche } from './champs';
import { duree } from './format';

interface Props {
  /** Toutes les nuits : en 7 ou 30 jours, on n'a presque jamais 10 nuits avec et 10 sans. */
  comparaisons: Comparaison[];
  personnalises: FacteurPersonnalise[];
}

type Prete = Comparaison & { mesures: NonNullable<Comparaison['mesures']> };
const estPrete = (c: Comparaison): c is Prete => c.mesures !== null;

const nommer = (personnalises: FacteurPersonnalise[]) => (id: string) =>
  t.comparaison.facteurs[id as FacteurFixe] ?? personnalises.find((p) => p.id === id)?.nom;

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
      <h2>{t.comparaison.titre}</h2>
      {pretes.length === 0 && <p>{t.comparaison.pasAssez(NUITS_PAR_GROUPE)}</p>}
      {nettes.map(({ id, nuitsAvec, nuitsSans, mesures: { sommeil, endormissement } }) => (
        <div key={id}>
          <h3 className="serre">{nom(id)}</h3>
          {sommeil.net && (
            <p>
              <Riche>
                {(ecart(sommeil) > 0 ? t.comparaison.sommeilEnPlus : t.comparaison.sommeilEnMoins)(duree(Math.abs(ecart(sommeil))))}
              </Riche>
            </p>
          )}
          {endormissement.net && (
            <p>
              <Riche>
                {(ecart(endormissement) > 0 ? t.comparaison.plusPourSEndormir : t.comparaison.moinsPourSEndormir)(
                  duree(Math.abs(ecart(endormissement))),
                )}
              </Riche>
            </p>
          )}
          <p className="discret">{t.comparaison.avecEtSans(nuitsAvec, nuitsSans)}</p>
        </div>
      ))}
      {pasNettes.length > 0 && (
        <p>
          <Riche>{t.comparaison.pasNet(pasNettes.map((c) => nom(c.id)).join(' · '))}</Riche>
        </p>
      )}
      {pretes.length > 0 && <p className="discret">{t.comparaison.pasUneCause}</p>}
    </section>
  );
}

/** Tous les chiffres, y compris le nombre de nuits qui manquent. */
export function ComparaisonsEnChiffres({ comparaisons, personnalises }: Props) {
  const nom = nommer(personnalises);
  const enAttente = comparaisons.filter((c) => !estPrete(c));
  return (
    <>
      <p className="discret">{t.comparaison.sauf}</p>
      {comparaisons.filter(estPrete).map((c) => (
        <table className="comparaison" key={c.id}>
          <caption>{nom(c.id)}</caption>
          <thead>
            <tr>
              <td />
              <th scope="col">
                {t.comparaison.avec} <small>{t.formats.nuits(c.nuitsAvec)}</small>
              </th>
              <th scope="col">
                {t.comparaison.sans} <small>{t.formats.nuits(c.nuitsSans)}</small>
              </th>
              <th scope="col">{t.comparaison.ecart}</th>
            </tr>
          </thead>
          <tbody>
            <Ligne titre={t.comparaison.sommeil} mesure={c.mesures.sommeil} />
            <Ligne titre={t.comparaison.endormissement} mesure={c.mesures.endormissement} />
          </tbody>
        </table>
      ))}
      {enAttente.length > 0 && (
        <div>
          <h3>{t.comparaison.enAttente}</h3>
          <ul className="attente">
            {enAttente.map((c) => (
              <li key={c.id}>
                <span>{nom(c.id)}</span>
                <span>{t.comparaison.attente(c.nuitsAvec, c.nuitsSans)}</span>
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
      <td>{mesure.net ? <b>{`${e > 0 ? '+' : '−'}${duree(Math.abs(e))}`}</b> : <span className="discret">{t.comparaison.pasNetCourt}</span>}</td>
    </tr>
  );
}

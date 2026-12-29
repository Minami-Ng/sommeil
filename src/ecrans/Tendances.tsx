import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { regularite } from '../domaine/calculs';
import { activiteDuMatin, famillesDeCauses, repartitionCauses, repartitionLever, type Comptage } from '../domaine/causes';
import { enHeure } from '../domaine/temps';
import {
  PERIODES,
  joursDeTendance,
  matinDeWeekend,
  periodeDeDepart,
  resumer,
  type JourDeTendance,
  type Periode,
} from '../domaine/tendances';
import type { Cause, DateLocale, Nuit } from '../domaine/types';
import { effacerExemple, ouvrirExemple } from '../donnees/exemple';
import type { Contenu } from '../donnees/sauvegarde';
import { Puce } from './champs';
import { Comparaisons } from './Comparaisons';
import { Loir } from './Loir';
import { NOMS_CAUSES, NOMS_RAISONS_LEVER, dateCourte, duree, heure, jourCourt, jourEtDate, nuitsNotees, pourcent } from './format';
import { Barre, Escalier, Graphique, Ligne, type Graduation } from './graphiques';

interface Props extends Contenu {
  jour: DateLocale;
}

/** Ce que partagent tous les graphiques : la même période et la même nuit choisie. */
interface Vue {
  jours: JourDeTendance[];
  choisi: JourDeTendance | null;
  /** Réglages communs du cadre. */
  cadre: {
    dates: (string | null)[];
    selection: number | null;
    onSelection: (i: number | null) => void;
  };
}

export function Tendances(props: Props) {
  const { jour } = props;
  const [exemple, setExemple] = useState<Contenu | null>(null);
  const { nuits, reglages } = exemple ?? props;
  const [periode, setPeriode] = useState<Periode>(() => periodeDeDepart(props.nuits, jour));
  const [dateChoisie, setDateChoisie] = useState<DateLocale | null>(null);

  // La base de l'exemple disparaît dès qu'on le quitte ou qu'on change d'écran.
  // À l'arrivée aussi, au cas où l'app aurait été fermée en plein exemple.
  const dansExemple = exemple !== null;
  useEffect(() => {
    if (dansExemple) return () => void effacerExemple();
    void effacerExemple();
  }, [dansExemple]);

  const voirExemple = async () => {
    setExemple(await ouvrirExemple(jour));
    setPeriode(30);
    setDateChoisie(null);
    window.scrollTo(0, 0);
  };
  const quitterExemple = () => {
    setExemple(null);
    setPeriode(periodeDeDepart(props.nuits, jour));
    setDateChoisie(null);
    window.scrollTo(0, 0);
  };

  const jours = useMemo(() => joursDeTendance(nuits, reglages.cibles, jour, periode), [nuits, reglages.cibles, jour, periode]);
  const index = jours.findIndex((j) => j.date === dateChoisie);
  const milieu = Math.floor(periode / 2);
  const vue: Vue = {
    jours,
    choisi: jours[index] ?? null,
    cadre: {
      dates: jours.map((j, i) =>
        periode === 7 ? jourCourt(j.date) : [0, milieu, periode - 1].includes(i) ? dateCourte(j.date) : null,
      ),
      selection: index === -1 ? null : index,
      onSelection: (i) => setDateChoisie(i === null ? null : jours[i]!.date),
    },
  };
  const notees = jours.flatMap((j) => j.nuit ?? []);

  return (
    <>
      {dansExemple && (
        <div className="bandeau">
          <span>Exemple : nuits inventées</span>
          <button type="button" onClick={quitterExemple}>
            Quitter
          </button>
        </div>
      )}
      <h1>Mes stats</h1>
      <div className="puces periodes" role="group" aria-label="Période">
        {PERIODES.map((p) => (
          <Puce key={p} active={p === periode} onClick={() => setPeriode(p)}>
            {p} jours
          </Puce>
        ))}
      </div>

      {notees.length === 0 ? (
        <section className="carte vide">
          <Loir />
          <p>{nuits.length === 0 ? 'Tes graphiques apparaîtront dès ta première nuit.' : 'Aucune nuit notée sur cette période.'}</p>
        </section>
      ) : (
        <>
          <p className="discret astuce">Touche une barre pour voir une nuit. Touche-la encore pour revenir à la moyenne.</p>
          <Sommeil {...vue} visee={reglages.objectif?.dureeVisee ?? null} />
          <Horaires {...vue} nuits={nuits} jour={jour} />
          <Retards {...vue} />
          <Causes nuits={notees} />
          <RaisonsDuLever nuits={notees} />
          <SemaineEtWeekend jours={jours} />
          <Efficacite {...vue} />
          <Chiffres jours={jours} />
        </>
      )}
      {nuits.length > 0 && <Comparaisons nuits={nuits} personnalises={reglages.facteursPersonnalises} />}
      {!dansExemple && (
        <button type="button" className="large" onClick={() => void voirExemple()}>
          Voir un exemple avec des nuits inventées
        </button>
      )}
    </>
  );
}

// --- Briques communes ---

const position = (p: number) => heure(enHeure(p));

/** Le chiffre en grand : la moyenne, ou la nuit choisie sur un graphique. */
function Lecture({ valeur, detail }: { valeur: string; detail: string }) {
  return (
    <div>
      <p className="grand">{valeur}</p>
      <p className="discret">{detail}</p>
    </div>
  );
}

function Legende({ children }: { children: ReactNode }) {
  return <p className="legende">{children}</p>;
}
const Cle = ({ classe, children }: { classe: string; children: ReactNode }) => (
  <span>
    <i className={`cle ${classe}`} /> {children}
  </span>
);

const CleMoyenne = ({ visible }: { visible: boolean }) =>
  visible ? <Cle classe="trait">moyenne sur 7 jours</Cle> : <span>moyenne sur 7 jours : à partir de 4 nuits</span>;

const sansNuit = (j: JourDeTendance) => `${jourEtDate(j.date)} : pas de nuit notée`;

function toutesLes(pas: number, min: number, max: number, texte: (v: number) => string): Graduation[] {
  const graduations: Graduation[] = [];
  for (let v = Math.ceil(min / pas) * pas; v <= max; v += pas) graduations.push({ valeur: v, texte: texte(v) });
  return graduations;
}

// --- Les cartes ---

function Sommeil({ jours, choisi, cadre, visee }: Vue & { visee: number | null }) {
  const { valeur, nuits } = resumer(jours, 'sommeil');
  const max = Math.max(540, visee ?? 0, ...jours.map((j) => j.sommeil ?? 0));
  return (
    <section className="carte">
      <h2>Combien de temps tu dors</h2>
      {choisi ? (
        <Lecture
          valeur={choisi.sommeil === null ? '—' : choisi.sommeil === 0 ? '0 h' : duree(choisi.sommeil)}
          detail={
            choisi.nuit
              ? `${jourEtDate(choisi.date)}${choisi.sommeilMoyen === null ? '' : ` · moyenne 7 jours ${duree(choisi.sommeilMoyen)}`}`
              : sansNuit(choisi)
          }
        />
      ) : (
        <Lecture valeur={duree(valeur!)} detail={`en moyenne, sur ${nuitsNotees(nuits)}`} />
      )}
      <Graphique {...cadre} nom="Durée de sommeil par nuit" hauteur={180} domaine={[max, 0]} graduations={toutesLes(120, 0, max, (v) => `${v / 60} h`)}>
        {(e) => (
          <>
            {jours.map(
              (j, i) =>
                j.sommeil !== null && (
                  <Barre key={j.date} e={e} i={i} de={0} a={j.sommeil} classe="neutre" choisie={j === choisi} />
                ),
            )}
            {visee !== null && <line className="repere" x1={e.gauche} x2={e.droite} y1={e.y(visee)} y2={e.y(visee)} />}
            <Ligne e={e} valeurs={jours.map((j) => j.sommeilMoyen)} classe="moyenne" />
          </>
        )}
      </Graphique>
      <Legende>
        <Cle classe="neutre">une nuit</Cle>
        <CleMoyenne visible={jours.some((j) => j.sommeilMoyen !== null)} />
        {visee !== null && <Cle classe="pointille">ton but : {duree(visee)}</Cle>}
      </Legende>
    </section>
  );
}

function Horaires({ jours, choisi, cadre, nuits, jour }: Vue & { nuits: Nuit[]; jour: DateLocale }) {
  const coucher = resumer(jours, 'coucher');
  const lever = resumer(jours, 'lever');
  const reguliers = regularite(nuits, jour);
  const positions = jours.flatMap((j) => [j.coucher, j.lever, j.coucherCible, j.leverCible]).filter((p) => p !== null);
  const [min, max] = [Math.min(...positions) - 20, Math.max(...positions) + 20];
  if (coucher.valeur === null || lever.valeur === null) return null;
  return (
    <section className="carte">
      <h2>À quelle heure tu dors</h2>
      {choisi ? (
        <Lecture
          valeur={choisi.coucher === null ? '—' : `${position(choisi.coucher)} → ${position(choisi.lever!)}`}
          detail={
            !choisi.nuit
              ? sansNuit(choisi)
              : choisi.coucherCible === null
                ? jourEtDate(choisi.date)
                : `${jourEtDate(choisi.date)} · conseillé ${position(choisi.coucherCible)} → ${position(choisi.leverCible!)}`
          }
        />
      ) : (
        <Lecture valeur={`${position(coucher.valeur)} → ${position(lever.valeur)}`} detail={`en moyenne, sur ${nuitsNotees(coucher.nuits)}`} />
      )}
      <Graphique
        {...cadre}
        nom="Heures de coucher et de lever par nuit"
        hauteur={200}
        domaine={[min, max]}
        graduations={toutesLes(120, min, max, (v) => `${Number(enHeure(v).slice(0, 2))} h`)}
      >
        {(e) => (
          <>
            {jours.map((j, i) => {
              if (j.coucher === null) return null;
              const [haut, bas] = [e.y(j.coucher), e.y(j.lever!)];
              return (
                <rect
                  key={j.date}
                  className={j === choisi ? 'neutre choisie' : 'neutre'}
                  x={e.x(i) - e.barre / 2}
                  width={e.barre}
                  y={haut}
                  height={bas - haut}
                  rx={Math.min(4, e.barre / 2)}
                />
              );
            })}
            <Escalier e={e} valeurs={jours.map((j) => j.coucherCible)} />
            <Escalier e={e} valeurs={jours.map((j) => j.leverCible)} />
          </>
        )}
      </Graphique>
      <Legende>
        <Cle classe="neutre">de la lumière éteinte au lever</Cle>
        {jours.some((j) => j.coucherCible !== null) && <Cle classe="pointille">heures conseillées</Cle>}
      </Legende>
      <div>
        <h3>Est-ce régulier ? (7 derniers jours)</h3>
        {reguliers ? (
          <p className="discret">
            Ton heure de coucher bouge d'environ <b>{duree(reguliers.coucher)}</b> autour de ta moyenne, et ton heure de lever
            d'environ <b>{duree(reguliers.lever)}</b>. Plus c'est petit, plus c'est régulier.
          </p>
        ) : (
          <p className="discret">Il faut au moins 4 nuits notées sur les 7 derniers jours pour le savoir.</p>
        )}
      </div>
    </section>
  );
}

const RETARDS = [
  { mesure: 'retardMiseAuLit', titre: 'Au lit plus tard que conseillé', famille: 'occupe' },
  { mesure: 'avantExtinction', titre: 'Au lit, lumière allumée', famille: 'occupe' },
  { mesure: 'endormissement', titre: "Temps pour t'endormir", famille: 'endormissement' },
] as const;

function Retards({ jours, choisi, cadre }: Vue) {
  // Même échelle pour les trois : des hauteurs égales veulent dire des minutes égales.
  const valeurs = RETARDS.flatMap(({ mesure }) => jours.map((j) => j[mesure] ?? 0));
  const max = Math.max(60, ...valeurs);
  const min = Math.min(0, ...valeurs);
  const pas = max - min <= 90 ? 30 : max - min <= 240 ? 60 : 120;
  if (jours.every((j) => j.endormissement === null)) return null;
  return (
    <section className="carte">
      <h2>Ce qui retarde ton sommeil</h2>
      <Legende>
        <Cle classe="occupe">tu faisais autre chose</Cle>
        <Cle classe="endormissement">le sommeil ne venait pas</Cle>
      </Legende>
      {RETARDS.map(({ mesure, titre, famille }) => {
        const { valeur, nuits } = resumer(jours, mesure);
        const affichee = choisi ? choisi[mesure] : valeur;
        return (
          <div key={mesure}>
            <div className="entete">
              <h3>{titre}</h3>
              <b>{affichee === null ? '—' : enAvance(affichee)}</b>
            </div>
            <p className="discret">
              {choisi
                ? jourEtDate(choisi.date)
                : valeur === null
                  ? 'Visible dès que tu auras un coucher conseillé.'
                  : `en moyenne, sur ${nuitsNotees(nuits)}`}
            </p>
            {valeur !== null && (
              <Graphique {...cadre} nom={titre} hauteur={104} domaine={[max, min]} graduations={toutesLes(pas, min, max, (v) => `${v}`)}>
                {(e) =>
                  jours.map(
                    (j, i) =>
                      j[mesure] !== null && (
                        <Barre key={j.date} e={e} i={i} de={0} a={j[mesure]} classe={famille} choisie={j === choisi} />
                      ),
                  )
                }
              </Graphique>
            )}
          </div>
        );
      })}
      <p className="discret">Les barres sont en minutes. Chaque retard a son graphique, car la solution n'est pas la même.</p>
    </section>
  );
}

function enAvance(minutes: number): string {
  const m = Math.round(minutes);
  return m < 0 ? `${duree(-m)} en avance` : duree(m);
}

function couleurDeCause(cause: Cause): string {
  const { comportement, endormissement } = famillesDeCauses([cause]);
  return comportement ? 'occupe' : endormissement ? 'endormissement' : 'neutre';
}

/** Une barre par raison notée, de la plus fréquente à la plus rare. */
function BarresDeRaisons<T extends string>(props: {
  comptage: Comptage<T>;
  noms: Record<T, string>;
  couleur: (raison: T) => string;
}) {
  const { parRaison } = props.comptage;
  const lignes = (Object.keys(parRaison) as T[]).filter((r) => parRaison[r] > 0).sort((a, b) => parRaison[b] - parRaison[a]);
  return (
    <ul className="barres">
      {lignes.map((r) => (
        <li key={r}>
          <span>{props.noms[r]}</span>
          <span className="piste">
            <i className={props.couleur(r)} style={{ width: `${(parRaison[r] / parRaison[lignes[0]!]) * 100}%` }} />
          </span>
          <b>{parRaison[r]}</b>
        </li>
      ))}
    </ul>
  );
}

function Causes({ nuits }: { nuits: Nuit[] }) {
  const repartition = repartitionCauses(nuits);
  const { nombreNuits, comportement, endormissement, lesDeux } = repartition;
  return (
    <section className="carte">
      <h2>Tes raisons de dormir plus tard</h2>
      {nombreNuits === 0 ? (
        <p className="discret">Aucune raison notée sur cette période.</p>
      ) : (
        <>
          <BarresDeRaisons comptage={repartition} noms={{ ...NOMS_CAUSES, rien: NOMS_RAISONS_LEVER.rien }} couleur={couleurDeCause} />
          <Legende>
            <Cle classe="occupe">tu faisais autre chose : {nuitsNotees(comportement)}</Cle>
            <Cle classe="endormissement">le sommeil ne venait pas : {nuitsNotees(endormissement)}</Cle>
          </Legende>
          <p className="discret">
            Sur {nuitsNotees(nombreNuits)} avec une réponse. Une nuit peut avoir plusieurs raisons
            {lesDeux > 0 && ` : ${lesDeux} ${lesDeux > 1 ? 'comptent' : 'compte'} dans les deux couleurs`}.
          </p>
        </>
      )}
    </section>
  );
}

/** Absente tant que la question n'a reçu aucune réponse : elle est facultative. */
function RaisonsDuLever({ nuits }: { nuits: Nuit[] }) {
  const comptage = repartitionLever(nuits);
  if (comptage.nombreNuits === 0) return null;
  return (
    <section className="carte">
      <h2>Tes raisons de te lever plus tard</h2>
      <BarresDeRaisons
        comptage={comptage}
        noms={NOMS_RAISONS_LEVER}
        couleur={(r) => (activiteDuMatin(r) ? 'occupe' : 'neutre')}
      />
      <Legende>
        <Cle classe="occupe">tu faisais autre chose</Cle>
      </Legende>
      <p className="discret">Sur {nuitsNotees(comptage.nombreNuits)} avec une réponse. Un matin peut avoir plusieurs raisons.</p>
    </section>
  );
}

function SemaineEtWeekend({ jours }: { jours: JourDeTendance[] }) {
  const groupes = [jours.filter((j) => !matinDeWeekend(j.date)), jours.filter((j) => matinDeWeekend(j.date))];
  const ligne = (titre: string, mesure: 'sommeil' | 'coucher' | 'lever', texte: (v: number) => string) => (
    <tr>
      <th scope="row">{titre}</th>
      {groupes.map((g, i) => {
        const { valeur } = resumer(g, mesure);
        return <td key={i}>{valeur === null ? '—' : texte(valeur)}</td>;
      })}
    </tr>
  );
  return (
    <section className="carte">
      <h2>Semaine et week-end</h2>
      <table>
        <thead>
          <tr>
            <td />
            <th scope="col">Semaine</th>
            <th scope="col">Week-end</th>
          </tr>
        </thead>
        <tbody>
          {ligne('Sommeil', 'sommeil', duree)}
          {ligne('Coucher', 'coucher', position)}
          {ligne('Lever', 'lever', position)}
          <tr>
            <th scope="row">Nuits notées</th>
            {groupes.map((g, i) => (
              <td key={i}>{g.filter((j) => j.nuit).length}</td>
            ))}
          </tr>
        </tbody>
      </table>
      <p className="discret">Ce sont des moyennes. Week-end : les nuits où tu te réveilles un samedi ou un dimanche.</p>
    </section>
  );
}

function Efficacite({ jours, choisi, cadre }: Vue) {
  const { valeur, nuits } = resumer(jours, 'efficacite');
  if (valeur === null) return null;
  const bas = Math.min(60, Math.floor(Math.min(...jours.map((j) => j.efficacite ?? 100)) / 20) * 20);
  return (
    <section className="carte">
      <h2>Temps au lit passé à dormir</h2>
      {choisi ? (
        <Lecture
          valeur={choisi.efficacite === null ? '—' : pourcent(choisi.efficacite)}
          detail={
            choisi.nuit
              ? `${jourEtDate(choisi.date)}${choisi.efficaciteMoyenne === null ? '' : ` · moyenne 7 jours ${pourcent(choisi.efficaciteMoyenne)}`}`
              : sansNuit(choisi)
          }
        />
      ) : (
        <Lecture valeur={pourcent(valeur)} detail={`en moyenne, sur ${nuitsNotees(nuits)}`} />
      )}
      <Graphique {...cadre} nom="Temps au lit passé à dormir, par nuit" hauteur={140} domaine={[100, bas]} graduations={toutesLes(20, bas, 100, pourcent)}>
        {(e) => (
          <>
            {jours.map(
              (j, i) =>
                j.efficacite !== null && (
                  <circle
                    key={j.date}
                    className={j === choisi ? 'neutre choisie' : 'neutre'}
                    cx={e.x(i)}
                    cy={e.y(j.efficacite)}
                    r={jours.length === 90 ? 2.5 : 4}
                  />
                ),
            )}
            <Ligne e={e} valeurs={jours.map((j) => j.efficaciteMoyenne)} classe="moyenne" />
          </>
        )}
      </Graphique>
      <Legende>
        <Cle classe="neutre rond">une nuit</Cle>
        <CleMoyenne visible={jours.some((j) => j.efficaciteMoyenne !== null)} />
      </Legende>
      <p className="discret">Exemple : 90 %, c'est 9 heures de sommeil pour 10 heures au lit.</p>
    </section>
  );
}

function Chiffres({ jours }: { jours: JourDeTendance[] }) {
  const ou = (v: number | null, texte: (v: number) => string) => (v === null ? '—' : texte(v));
  return (
    <details className="carte">
      <summary>Voir tous les chiffres</summary>
      <div className="defile" tabIndex={0} role="group" aria-label="Tableau des nuits">
        <table>
          <thead>
            <tr>
              {['Nuit', 'Sommeil', 'Moy. 7 j', 'Coucher', 'Conseillé', 'Lever', 'Conseillé', 'Retard au lit', 'Lumière allumée', "Pour t'endormir", '% dormi', 'Moy. 7 j'].map((t, i) => (
                <th scope="col" key={i}>
                  {t}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {jours.toReversed().map((j) => (
              <tr key={j.date}>
                <th scope="row">{dateCourte(j.date)}</th>
                <td>{ou(j.sommeil, duree)}</td>
                <td>{ou(j.sommeilMoyen, duree)}</td>
                <td>{ou(j.coucher, position)}</td>
                <td>{ou(j.coucherCible, position)}</td>
                <td>{ou(j.lever, position)}</td>
                <td>{ou(j.leverCible, position)}</td>
                <td>{ou(j.retardMiseAuLit, enAvance)}</td>
                <td>{ou(j.avantExtinction, duree)}</td>
                <td>{ou(j.endormissement, duree)}</td>
                <td>{ou(j.efficacite, pourcent)}</td>
                <td>{ou(j.efficaciteMoyenne, pourcent)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

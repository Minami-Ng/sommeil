import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { activitesApresReveil, activitesAuLit, compter, ecranLeSoir, type Comptage } from '../domaine/activites';
import { estDormie, regularite } from '../domaine/calculs';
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
import { ACTIVITES_DU_MATIN, type DateLocale, type Nuit } from '../domaine/types';
import { effacerExemple, ouvrirExemple } from '../donnees/exemple';
import type { Contenu } from '../donnees/sauvegarde';
import { Puce } from './champs';
import { Comparaisons } from './Comparaisons';
import { Loir } from './Loir';
import { NOMS_APRES_REVEIL, NOMS_AU_LIT, NOMS_AVANT_LIT, NOMS_ETATS, dateCourte, duree, heure, jourCourt, jourEtDate, nuitsNotees, pourcent } from './format';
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
          <Soirees nuits={notees} />
          <Etats nuits={notees} />
          <Matins nuits={notees} />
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

/** Une barre par réponse donnée, de la plus fréquente à la plus rare. */
function BarresDeReponses<T extends string>(props: {
  comptage: Comptage<T>;
  noms: Record<T, string>;
  couleur: (reponse: T) => string;
}) {
  const lignes = (Object.entries(props.comptage.parReponse) as [T, number][]).sort((a, b) => b[1] - a[1]);
  return (
    <ul className="barres">
      {lignes.map(([reponse, nombre]) => (
        <li key={reponse}>
          <span>{props.noms[reponse]}</span>
          <span className="piste">
            <i className={props.couleur(reponse)} style={{ width: `${(nombre / lignes[0]![1]) * 100}%` }} />
          </span>
          <b>{nombre}</b>
        </li>
      ))}
    </ul>
  );
}

const activite = (reponse: string) => (reponse === 'rien' ? 'neutre' : 'occupe');

/** Sur combien de nuits la réponse est « oui », parmi celles qui ont une réponse. */
function partDeOui(reponses: readonly (boolean | null)[]): { oui: number; total: number } {
  return { oui: reponses.filter((r) => r === true).length, total: reponses.filter((r) => r !== null).length };
}

// Ces trois cartes sont absentes tant que leur question n'a reçu aucune réponse : elles sont facultatives.

function Soirees({ nuits }: { nuits: Nuit[] }) {
  const avant = compter(nuits.map((n) => n.avantLit));
  const auLit = compter(nuits.filter(estDormie).map(activitesAuLit));
  const ecran = partDeOui(nuits.map(ecranLeSoir));
  if (avant.nombreNuits === 0) return null;
  return (
    <section className="carte">
      <h2>Ce que tu fais avant de dormir</h2>
      {ecran.total > 0 && (
        <p>
          Un écran avant le lit ou au lit : <b>{ecran.oui}</b> fois sur {nuitsNotees(ecran.total)}.
        </p>
      )}
      <div>
        <h3>Dans l'heure avant d'aller au lit</h3>
        <BarresDeReponses comptage={avant} noms={NOMS_AVANT_LIT} couleur={activite} />
        <p className="discret">Sur {nuitsNotees(avant.nombreNuits)}. Une soirée peut avoir plusieurs réponses.</p>
      </div>
      {auLit.nombreNuits > 0 && (
        <div>
          <h3>Au lit, avant d'éteindre la lumière</h3>
          <BarresDeReponses comptage={auLit} noms={NOMS_AU_LIT} couleur={activite} />
          <p className="discret">
            Sur {nuitsNotees(auLit.nombreNuits)}. « {NOMS_AU_LIT.rien} » compte aussi les soirs où tu as éteint tout de suite.
          </p>
        </div>
      )}
    </section>
  );
}

function Etats({ nuits }: { nuits: Nuit[] }) {
  const etats = compter(nuits.map((n) => n.etats));
  const plusTard = partDeOui(nuits.map((n) => (estDormie(n) ? n.plusTard : null)));
  if (etats.nombreNuits === 0 && plusTard.total === 0) return null;
  return (
    <section className="carte">
      <h2>Au moment de dormir</h2>
      {etats.nombreNuits > 0 && (
        <div>
          <h3>Comment tu étais</h3>
          <BarresDeReponses comptage={etats} noms={NOMS_ETATS} couleur={(e) => (e === 'sommeil' ? 'neutre' : 'endormissement')} />
          <p className="discret">Sur {nuitsNotees(etats.nombreNuits)}. En bleu, ce qui peut empêcher de s'endormir.</p>
        </div>
      )}
      {plusTard.total > 0 && (
        <p>
          Lumière éteinte plus tard que tu voulais : <b>{plusTard.oui}</b> fois sur {nuitsNotees(plusTard.total)}.
        </p>
      )}
    </section>
  );
}

const DU_MATIN: readonly string[] = ACTIVITES_DU_MATIN;

function Matins({ nuits }: { nuits: Nuit[] }) {
  const matins = compter(nuits.filter(estDormie).map(activitesApresReveil));
  if (matins.nombreNuits === 0) return null;
  return (
    <section className="carte">
      <h2>Au lit après ton réveil</h2>
      <BarresDeReponses comptage={matins} noms={NOMS_APRES_REVEIL} couleur={(r) => (DU_MATIN.includes(r) ? 'occupe' : 'neutre')} />
      <p className="discret">Sur {nuitsNotees(matins.nombreNuits)}. Un matin peut avoir plusieurs réponses.</p>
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

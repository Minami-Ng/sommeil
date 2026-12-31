import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { activitesApresReveil, activitesAuLit, compter, ecranLeSoir, type Comptage } from '../domaine/activites';
import { estDormie, regularite } from '../domaine/calculs';
import { comparerFacteurs } from '../domaine/comparaison';
import { SOMMEIL_MINIMUM } from '../domaine/habitudes';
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
import { t } from '../textes';
import { Puce, Rangee, Riche } from './champs';
import { Comparaisons, ComparaisonsEnChiffres } from './Comparaisons';
import { dateCourte, duree, heure, jourCourt, jourEtDate, pourcent } from './format';
import { Barre, Escalier, Graphique, Ligne, type Graduation } from './graphiques';
import { Zuzu } from './Zuzu';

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
  const comparees = {
    comparaisons: useMemo(() => comparerFacteurs(nuits, reglages.facteursPersonnalises), [nuits, reglages.facteursPersonnalises]),
    personnalises: reglages.facteursPersonnalises,
  };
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
          <span>{t.stats.exemple}</span>
          <button type="button" onClick={quitterExemple}>
            {t.stats.quitter}
          </button>
        </div>
      )}
      <div className="titre-stats">
        <h1>{t.stats.titre}</h1>
        {notees.length > 0 && <Zuzu humeur="endormi" />}
      </div>
      <div className="puces periodes" role="group" aria-label={t.stats.periode}>
        {PERIODES.map((p) => (
          <Puce key={p} active={p === periode} onClick={() => setPeriode(p)}>
            {t.stats.jours(p)}
          </Puce>
        ))}
      </div>

      {notees.length === 0 ? (
        <section className="carte vide">
          <Zuzu humeur="endormi" />
          <p>{nuits.length === 0 ? t.stats.aucuneNuit : t.stats.aucuneSurPeriode}</p>
        </section>
      ) : (
        <>
          <Sommeil {...vue} />
          <Horaires {...vue} nuits={nuits} jour={jour} />
        </>
      )}
      {nuits.length > 0 && <Comparaisons {...comparees} />}
      {notees.length > 0 && (
        <details className="carte">
          <summary>{t.stats.plusDeDetails}</summary>
          <div className="liste">
            <Retards {...vue} />
            <Soirees nuits={notees} />
            <Etats nuits={notees} />
            <Matins nuits={notees} />
            <SemaineEtWeekend jours={jours} />
            <Efficacite {...vue} />
            <Rangee titre={t.comparaison.enChiffres}>
              <ComparaisonsEnChiffres {...comparees} />
            </Rangee>
            <Chiffres jours={jours} />
          </div>
        </details>
      )}
      {!dansExemple && (
        <button type="button" className="large" onClick={() => void voirExemple()}>
          {t.stats.voirExemple}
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

/** Absente avant 4 nuits : la ligne n'est pas encore tracée. */
const CleMoyenne = ({ visible }: { visible: boolean }) => visible && <Cle classe="trait">{t.stats.moyenne7}</Cle>;

const sansNuit = (j: JourDeTendance) => t.stats.pasDeNuit(jourEtDate(j.date));

/** La date de la nuit choisie, et la moyenne à ce moment-là si elle existe. */
const avecMoyenne = (j: JourDeTendance, moyenne: number | null, texte: (v: number) => string) =>
  moyenne === null ? jourEtDate(j.date) : t.stats.dontMoyenne7(jourEtDate(j.date), texte(moyenne));

/** Un chiffre, ou un tiret s'il manque. */
const ou = (v: number | null, texte: (v: number) => string) => (v === null ? t.formats.absent : texte(v));

function toutesLes(pas: number, min: number, max: number, texte: (v: number) => string): Graduation[] {
  const graduations: Graduation[] = [];
  for (let v = Math.ceil(min / pas) * pas; v <= max; v += pas) graduations.push({ valeur: v, texte: texte(v) });
  return graduations;
}

// --- Les cartes ---

function Sommeil({ jours, choisi, cadre }: Vue) {
  const { valeur, nuits } = resumer(jours, 'sommeil');
  const max = Math.max(540, ...jours.map((j) => j.sommeil ?? 0));
  return (
    <section className="carte">
      <h2>{t.stats.duree}</h2>
      {choisi ? (
        <Lecture
          valeur={ou(choisi.sommeil, (v) => (v === 0 ? t.formats.heuresPiles(0) : duree(v)))}
          detail={choisi.nuit ? avecMoyenne(choisi, choisi.sommeilMoyen, duree) : sansNuit(choisi)}
        />
      ) : (
        <Lecture valeur={duree(valeur!)} detail={t.stats.enMoyenne(nuits)} />
      )}
      <Graphique {...cadre} nom={t.stats.dureeGraphique} hauteur={180} domaine={[max, 0]} graduations={toutesLes(120, 0, max, (v) => t.formats.heuresPiles(v / 60))}>
        {(e) => (
          <>
            {jours.map(
              (j, i) =>
                j.sommeil !== null && (
                  <Barre key={j.date} e={e} i={i} de={0} a={j.sommeil} classe="neutre" choisie={j === choisi} />
                ),
            )}
            <line className="repere" x1={e.gauche} x2={e.droite} y1={e.y(SOMMEIL_MINIMUM)} y2={e.y(SOMMEIL_MINIMUM)} />
            <Ligne e={e} valeurs={jours.map((j) => j.sommeilMoyen)} classe="moyenne" />
          </>
        )}
      </Graphique>
      <Legende>
        <CleMoyenne visible={jours.some((j) => j.sommeilMoyen !== null)} />
        <Cle classe="pointille">{t.stats.minimum}</Cle>
      </Legende>
      <p className="discret">{t.stats.toucher}</p>
    </section>
  );
}

function Horaires({ jours, choisi, cadre, nuits, jour }: Vue & { nuits: Nuit[]; jour: DateLocale }) {
  const coucher = resumer(jours, 'coucher');
  const lever = resumer(jours, 'lever');
  const reguliers = regularite(nuits, jour);
  const positions = jours.flatMap((j) => [j.coucher, j.lever, j.coucherCible]).filter((p) => p !== null);
  const [min, max] = [Math.min(...positions) - 20, Math.max(...positions) + 20];
  if (coucher.valeur === null || lever.valeur === null) return null;
  return (
    <section className="carte">
      <h2>{t.stats.horaires}</h2>
      {choisi ? (
        <Lecture
          valeur={choisi.coucher === null ? t.formats.absent : `${position(choisi.coucher)} → ${position(choisi.lever!)}`}
          detail={
            !choisi.nuit
              ? sansNuit(choisi)
              : choisi.coucherCible === null
                ? jourEtDate(choisi.date)
                : t.stats.dontConseille(jourEtDate(choisi.date), position(choisi.coucherCible))
          }
        />
      ) : (
        <Lecture valeur={`${position(coucher.valeur)} → ${position(lever.valeur)}`} detail={t.stats.enMoyenne(coucher.nuits)} />
      )}
      <Graphique
        {...cadre}
        nom={t.stats.horairesGraphique}
        hauteur={200}
        domaine={[min, max]}
        graduations={toutesLes(120, min, max, (v) => t.formats.heuresPiles(Number(enHeure(v).slice(0, 2))))}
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
          </>
        )}
      </Graphique>
      {jours.some((j) => j.coucherCible !== null) && (
        <Legende>
          <Cle classe="pointille">{t.stats.conseille}</Cle>
        </Legende>
      )}
      {reguliers && (
        <p>
          <Riche>{t.stats.regularite(duree(reguliers.coucher), duree(reguliers.lever))}</Riche>
        </p>
      )}
    </section>
  );
}

const RETARDS = [
  { mesure: 'retardMiseAuLit', titre: t.stats.retardAuLit, famille: 'occupe' },
  { mesure: 'avantExtinction', titre: t.stats.lumiereAllumee, famille: 'occupe' },
  { mesure: 'endormissement', titre: t.stats.endormissement, famille: 'endormissement' },
] as const;

function Retards({ jours, choisi, cadre }: Vue) {
  // Même échelle pour les trois : des hauteurs égales veulent dire des minutes égales.
  const valeurs = RETARDS.flatMap(({ mesure }) => jours.map((j) => j[mesure] ?? 0));
  const max = Math.max(60, ...valeurs);
  const min = Math.min(0, ...valeurs);
  const pas = max - min <= 90 ? 30 : max - min <= 240 ? 60 : 120;
  if (jours.every((j) => j.endormissement === null)) return null;
  return (
    <Rangee titre={t.stats.retards}>
      <Legende>
        <Cle classe="occupe">{t.stats.autreChose}</Cle>
        <Cle classe="endormissement">{t.stats.sommeilAbsent}</Cle>
      </Legende>
      {RETARDS.map(({ mesure, titre, famille }) => {
        const { valeur, nuits } = resumer(jours, mesure);
        const affichee = choisi ? choisi[mesure] : valeur;
        return (
          <div key={mesure}>
            <div className="entete">
              <h3>{titre}</h3>
              <b>{ou(affichee, enAvance)}</b>
            </div>
            <p className="discret">
              {choisi
                ? jourEtDate(choisi.date)
                : valeur === null
                  ? t.stats.retardSansPlan
                  : t.stats.enMoyenne(nuits)}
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
      <p className="discret">{t.stats.enMinutes}</p>
    </Rangee>
  );
}

function enAvance(minutes: number): string {
  const m = Math.round(minutes);
  return m < 0 ? t.stats.enAvance(duree(-m)) : duree(m);
}

const REPONSES_VISIBLES = 5;

/** Une barre par réponse donnée, de la plus fréquente à la plus rare. */
function BarresDeReponses<T extends string>(props: {
  comptage: Comptage<T>;
  noms: Record<T, string>;
  couleur: (reponse: T) => string;
}) {
  const { comptage, noms, couleur } = props;
  const lignes = (Object.entries(comptage.parReponse) as [T, number][]).sort((a, b) => b[1] - a[1]);
  return (
    <>
      <ul className="barres">
        {lignes.slice(0, REPONSES_VISIBLES).map(([reponse, nombre]) => (
          <li key={reponse}>
            <span>{noms[reponse]}</span>
            <span className="piste">
              <i className={couleur(reponse)} style={{ width: `${(nombre / lignes[0]![1]) * 100}%` }} />
            </span>
            <b>{nombre}</b>
          </li>
        ))}
      </ul>
      <p className="discret">
        {lignes.length > REPONSES_VISIBLES
          ? t.stats.plusFrequentes(REPONSES_VISIBLES, comptage.nombreNuits)
          : t.stats.sur(comptage.nombreNuits)}
      </p>
    </>
  );
}

const activite = (reponse: string) => (reponse === 'rien' ? 'neutre' : 'occupe');

/** Sur combien de nuits la réponse est « oui », parmi celles qui ont une réponse. */
function partDeOui(reponses: readonly (boolean | null)[]): { oui: number; total: number } {
  return { oui: reponses.filter((r) => r === true).length, total: reponses.filter((r) => r !== null).length };
}

// Ces trois sujets sont absents tant que leur question n'a reçu aucune réponse : elles sont facultatives.

function Soirees({ nuits }: { nuits: Nuit[] }) {
  const avant = compter(nuits.map((n) => n.avantLit));
  const auLit = compter(nuits.filter(estDormie).map(activitesAuLit));
  const ecran = partDeOui(nuits.map(ecranLeSoir));
  if (avant.nombreNuits === 0) return null;
  return (
    <Rangee titre={t.stats.soirees}>
      {ecran.total > 0 && (
        <p>
          <Riche>{t.stats.ecranLeSoir(ecran.oui, ecran.total)}</Riche>
        </p>
      )}
      <div>
        <h3>{t.stats.avantLit}</h3>
        <BarresDeReponses comptage={avant} noms={t.reponses.avantLit} couleur={activite} />
      </div>
      {auLit.nombreNuits > 0 && (
        <div>
          <h3>{t.stats.avantDEteindre}</h3>
          <BarresDeReponses comptage={auLit} noms={t.reponses.auLit} couleur={activite} />
          <p className="discret">{t.stats.rienCompteAussi(t.reponses.auLit.rien)}</p>
        </div>
      )}
    </Rangee>
  );
}

function Etats({ nuits }: { nuits: Nuit[] }) {
  const etats = compter(nuits.map((n) => n.etats));
  const plusTard = partDeOui(nuits.map((n) => (estDormie(n) ? n.plusTard : null)));
  if (etats.nombreNuits === 0 && plusTard.total === 0) return null;
  return (
    <Rangee titre={t.stats.momentDeDormir}>
      {etats.nombreNuits > 0 && (
        <div>
          <BarresDeReponses comptage={etats} noms={t.reponses.etats} couleur={(e) => (e === 'sommeil' ? 'neutre' : 'endormissement')} />
          <p className="discret">{t.stats.enBleu}</p>
        </div>
      )}
      {plusTard.total > 0 && (
        <p>
          <Riche>{t.stats.plusTard(plusTard.oui, plusTard.total)}</Riche>
        </p>
      )}
    </Rangee>
  );
}

const DU_MATIN: readonly string[] = ACTIVITES_DU_MATIN;

function Matins({ nuits }: { nuits: Nuit[] }) {
  const matins = compter(nuits.filter(estDormie).map(activitesApresReveil));
  if (matins.nombreNuits === 0) return null;
  return (
    <Rangee titre={t.stats.matins}>
      <BarresDeReponses comptage={matins} noms={t.reponses.apresReveil} couleur={(r) => (DU_MATIN.includes(r) ? 'occupe' : 'neutre')} />
    </Rangee>
  );
}

function SemaineEtWeekend({ jours }: { jours: JourDeTendance[] }) {
  const groupes = [jours.filter((j) => !matinDeWeekend(j.date)), jours.filter((j) => matinDeWeekend(j.date))];
  const ligne = (titre: string, mesure: 'sommeil' | 'coucher' | 'lever', texte: (v: number) => string) => (
    <tr>
      <th scope="row">{titre}</th>
      {groupes.map((g, i) => {
        const { valeur } = resumer(g, mesure);
        return <td key={i}>{ou(valeur, texte)}</td>;
      })}
    </tr>
  );
  return (
    <Rangee titre={t.stats.semaineEtWeekend}>
      <table>
        <thead>
          <tr>
            <td />
            <th scope="col">{t.stats.semaine}</th>
            <th scope="col">{t.stats.weekend}</th>
          </tr>
        </thead>
        <tbody>
          {ligne(t.stats.sommeil, 'sommeil', duree)}
          {ligne(t.stats.coucher, 'coucher', position)}
          {ligne(t.stats.lever, 'lever', position)}
          <tr>
            <th scope="row">{t.stats.nuitsNotees}</th>
            {groupes.map((g, i) => (
              <td key={i}>{g.filter((j) => j.nuit).length}</td>
            ))}
          </tr>
        </tbody>
      </table>
      <p className="discret">{t.stats.weekendAide}</p>
    </Rangee>
  );
}

function Efficacite({ jours, choisi, cadre }: Vue) {
  const { valeur, nuits } = resumer(jours, 'efficacite');
  if (valeur === null) return null;
  const bas = Math.min(60, Math.floor(Math.min(...jours.map((j) => j.efficacite ?? 100)) / 20) * 20);
  return (
    <Rangee titre={t.stats.partDormie}>
      {choisi ? (
        <Lecture
          valeur={ou(choisi.efficacite, pourcent)}
          detail={choisi.nuit ? avecMoyenne(choisi, choisi.efficaciteMoyenne, pourcent) : sansNuit(choisi)}
        />
      ) : (
        <Lecture valeur={pourcent(valeur)} detail={t.stats.enMoyenne(nuits)} />
      )}
      <Graphique {...cadre} nom={t.stats.partDormieGraphique} hauteur={140} domaine={[100, bas]} graduations={toutesLes(20, bas, 100, pourcent)}>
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
        <Cle classe="neutre rond">{t.stats.uneNuit}</Cle>
        <CleMoyenne visible={jours.some((j) => j.efficaciteMoyenne !== null)} />
      </Legende>
      <p className="discret">{t.stats.partDormieAide}</p>
    </Rangee>
  );
}

function Chiffres({ jours }: { jours: JourDeTendance[] }) {
  return (
    <Rangee titre={t.stats.toutesLesNuits}>
      <div className="defile" tabIndex={0} role="group" aria-label={t.stats.tableau}>
        <table>
          <thead>
            <tr>
              {t.stats.colonnes.map((colonne, i) => (
                <th scope="col" key={i}>
                  {colonne}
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
    </Rangee>
  );
}

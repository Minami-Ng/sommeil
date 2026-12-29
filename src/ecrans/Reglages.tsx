import { useEffect, useState } from 'react';
import { CONSEILS, type Conseil } from '../domaine/conseils';
import { FACTEURS_MAX, nommerFacteur } from '../domaine/facteurs';
import { CASES_MAX, nommerCase } from '../domaine/soir';
import { heureValide } from '../domaine/temps';
import {
  DUREE_VISEE_PAR_DEFAUT,
  type DateLocale,
  type FacteurPersonnalise,
  type Objectif,
  type Reglages as ReglagesEnregistres,
  type Signes,
} from '../domaine/types';
import { changerReglages, effacerTout, restaurer } from '../donnees/base';
import { ecrireCSV } from '../donnees/csv';
import { remettreFichier } from '../donnees/fichier';
import { ecrireSauvegarde, lireSauvegarde, type Contenu } from '../donnees/sauvegarde';
import { ChampTexte, Groupe, LigneHeure, ListeDeSources, OuiNon, Puce } from './champs';
import { dateLongue, duree } from './format';

interface Props extends Contenu {
  aujourdhui: DateLocale;
}

const nombreDeNuits = (n: number) => `${n} nuit${n > 1 ? 's' : ''}`;

export function Reglages({ nuits, reglages, aujourdhui }: Props) {
  return (
    <>
      <h1>Réglages</h1>
      <MonObjectif objectif={reglages.objectif} />
      <RoutineDuSoir reglages={reglages} />
      <Sauvegarde nuits={nuits} reglages={reglages} aujourdhui={aujourdhui} />
      <MesFacteurs facteurs={reglages.facteursPersonnalises} />
      <QuandConsulter signes={reglages.signes} />
      <Sources />
      <Effacement nombre={nuits.length} />
    </>
  );
}

/** Jamais moins de 7 h : c'est le minimum recommandé aux adultes. */
const DUREES = [420, 450, 480, 510, 540];

function MonObjectif({ objectif }: { objectif: Objectif | null }) {
  const [dureeVisee, setDureeVisee] = useState(objectif?.dureeVisee ?? DUREE_VISEE_PAR_DEFAUT);
  return (
    <section className="carte">
      <h2>Objectif</h2>
      <LigneHeure
        titre="Lever visé"
        aide="Celui que tu veux à terme"
        valeur={objectif?.leverSouhaite ?? ''}
        onChange={(h) => {
          if (heureValide(h)) void changerReglages({ objectif: { dureeVisee, leverSouhaite: h } });
        }}
      />
      <Groupe titre="Durée de sommeil visée">
        {DUREES.map((d) => (
          <Puce
            key={d}
            active={dureeVisee === d}
            onClick={() => {
              setDureeVisee(d);
              if (objectif) void changerReglages({ objectif: { ...objectif, dureeVisee: d } });
            }}
          >
            {duree(d)}
          </Puce>
        ))}
      </Groupe>
      <p className="discret">
        Le plan part de tes horaires réels et avance de 15 minutes au plus par semaine : le coucher d'abord, le lever
        ensuite, avec ton accord.
      </p>
    </section>
  );
}

function RoutineDuSoir({ reglages }: { reglages: ReglagesEnregistres }) {
  const { routine, casesDuSoir } = reglages;
  const choix = (cle: keyof typeof routine, titre: string, valeurs: number[]) => (
    <Groupe titre={titre}>
      {valeurs.map((v) => (
        <Puce
          key={v}
          active={routine[cle] === v}
          label={`${v} minutes avant le coucher`}
          onClick={() => void changerReglages((r) => ({ routine: { ...r.routine, [cle]: v } }))}
        >
          {v}
        </Puce>
      ))}
    </Groupe>
  );
  return (
    <section className="carte">
      <h2>Routine</h2>
      <p className="discret">Combien de minutes avant le coucher conseillé ?</p>
      {/* Les deux listes ne se croisent pas : la préparation vient toujours après la fin des activités. */}
      {choix('finActivites', 'Fin des activités', [45, 60, 90, 120])}
      {choix('preparation', 'Préparation', [15, 20, 30, 40])}
      <h3>Cases du soir</h3>
      {Array.from({ length: CASES_MAX }, (_, i) => (
        <ChampTexte
          key={`${i}-${casesDuSoir[i] ?? ''}-${casesDuSoir.length}`}
          titre={`Case ${i + 1}`}
          valeur={casesDuSoir[i] ?? ''}
          exemple="Par exemple : volets fermés"
          onChange={(v) => void changerReglages((r) => ({ casesDuSoir: nommerCase(r.casesDuSoir, i, v) }))}
        />
      ))}
    </section>
  );
}

function QuandConsulter({ signes }: { signes: Signes }) {
  const changer = (modifs: Partial<Signes>) => void changerReglages((r) => ({ signes: { ...r.signes, ...modifs } }));
  return (
    <section className="carte">
      <h2>Quand consulter</h2>
      <p className="discret">
        Facultatif. Tes réponses restent sur cet appareil et dans tes sauvegardes. Elles servent à te dire quand un avis
        médical est utile, jamais à poser un diagnostic.
      </p>
      <OuiNon
        titre="Ronflements importants ou pauses respiratoires"
        valeur={signes.respiration}
        onChange={(v) => changer({ respiration: v })}
      >
        <p>{CONSEILS['consulter-respiration'].pourquoi}</p>
      </OuiNon>
      <OuiNon
        titre="Somnolence au volant"
        valeur={signes.somnolenceVolant}
        onChange={(v) => changer({ somnolenceVolant: v })}
      >
        <p>{CONSEILS['consulter-volant'].pourquoi}</p>
      </OuiNon>
    </section>
  );
}

function Sources() {
  return (
    <details className="carte">
      <summary>Conseils et sources</summary>
      {Object.values<Conseil>(CONSEILS).map((c) => (
        <div className="groupe" key={c.nom}>
          <h3>{c.nom}</h3>
          <ListeDeSources sources={c.sources} />
        </div>
      ))}
    </details>
  );
}

function Sauvegarde({ nuits, reglages, aujourdhui }: Props) {
  const [message, setMessage] = useState<{ texte: string; erreur?: boolean } | null>(null);
  const [aRestaurer, setARestaurer] = useState<Contenu | null>(null);
  const durable = useStockageDurable();

  // Le fichier est fabriqué sans attente : Safari n'autorise le partage que juste après l'appui.
  const exporterJSON = async () => {
    const texte = ecrireSauvegarde({ nuits, reglages }, aujourdhui);
    if (await remettreFichier(`sommeil-${aujourdhui}.json`, texte, 'application/json')) {
      await changerReglages({ derniereSauvegarde: aujourdhui });
      setMessage({ texte: `Sauvegarde créée : ${nombreDeNuits(nuits.length)}. Vérifie que le fichier est bien rangé.` });
    }
  };
  const exporterCSV = () =>
    remettreFichier(`sommeil-${aujourdhui}.csv`, ecrireCSV(nuits, reglages.facteursPersonnalises), 'text/csv');

  const ouvrirFichier = async (fichier: File | undefined) => {
    if (!fichier) return;
    setMessage(null);
    setARestaurer(null);
    const lecture = lireSauvegarde(await fichier.text());
    if (lecture.ok) setARestaurer(lecture.contenu);
    else setMessage({ texte: lecture.erreur, erreur: true });
  };
  const confirmerRestauration = async (contenu: Contenu) => {
    try {
      await restaurer(contenu);
      setMessage({ texte: `${nombreDeNuits(contenu.nuits.length)} : tout est restauré.` });
      setARestaurer(null);
    } catch {
      setMessage({ texte: "La restauration a échoué. Tes données actuelles n'ont pas changé.", erreur: true });
    }
  };

  const datesDuFichier = new Set(aRestaurer?.nuits.map((n) => n.dateReveil));
  const perdues = aRestaurer ? nuits.filter((n) => !datesDuFichier.has(n.dateReveil)).length : 0;

  return (
    <section className="carte">
      <h2>Sauvegarde</h2>
      <p className="discret">
        {nuits.length === 0 ? 'Aucune nuit enregistrée' : nombreDeNuits(nuits.length)} sur cet appareil.{' '}
        {reglages.derniereSauvegarde
          ? `Dernière sauvegarde le ${dateLongue(reglages.derniereSauvegarde)}.`
          : 'Aucune sauvegarde pour le moment.'}
      </p>
      <button type="button" className="principal" disabled={nuits.length === 0} onClick={() => void exporterJSON()}>
        Sauvegarder mes données
      </button>
      <p className="discret">
        Un fichier complet (JSON), pour tout retrouver. Sur iPhone, choisis « Enregistrer dans Fichiers ».
      </p>
      <label className="bouton">
        Restaurer une sauvegarde
        <input
          type="file"
          accept=".json,application/json"
          onChange={(e) => {
            void ouvrirFichier(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
      </label>
      {aRestaurer && (
        <div className="confirmation">
          <p>
            Ce fichier contient {nombreDeNuits(aRestaurer.nuits.length)}
            {aRestaurer.reglages.derniereSauvegarde && ` (sauvegarde du ${dateLongue(aRestaurer.reglages.derniereSauvegarde)})`}.
            {nuits.length > 0 && ' Il remplacera tout ce qui est sur cet appareil.'}
          </p>
          {perdues > 0 && (
            <p className="attention">
              {perdues > 1
                ? `${perdues} nuits présentes ici ne sont pas dans le fichier : elles seront perdues.`
                : 'Une nuit présente ici n’est pas dans le fichier : elle sera perdue.'}
            </p>
          )}
          <button type="button" className={perdues > 0 ? 'danger' : 'principal'} onClick={() => void confirmerRestauration(aRestaurer)}>
            Restaurer
          </button>
          <button type="button" onClick={() => setARestaurer(null)}>
            Annuler
          </button>
        </div>
      )}
      <button type="button" disabled={nuits.length === 0} onClick={() => void exporterCSV()}>
        Exporter en CSV
      </button>
      <p className="discret">Un tableau pour Power BI ou Python. Il ne permet pas de restaurer tes données.</p>
      <p role="status" className={message?.erreur ? 'erreur' : 'attention'}>
        {message?.texte}
      </p>
      {durable !== null && (
        <p className="discret">
          Stockage protégé par le navigateur : {durable ? 'oui' : 'pas encore'}.
        </p>
      )}
    </section>
  );
}

function useStockageDurable(): boolean | null {
  const [durable, setDurable] = useState<boolean | null>(null);
  useEffect(() => {
    void navigator.storage?.persisted?.().then(setDurable);
  }, []);
  return durable;
}

function MesFacteurs({ facteurs }: { facteurs: FacteurPersonnalise[] }) {
  const actifs = facteurs.filter((f) => f.actif);
  const enregistrer = (id: string | null, nom: string) =>
    changerReglages({ facteursPersonnalises: nommerFacteur(facteurs, id, nom, `f${Date.now()}`) });
  const cases: (FacteurPersonnalise | null)[] = [...actifs, ...Array(FACTEURS_MAX).fill(null)].slice(0, FACTEURS_MAX);
  return (
    <section className="carte">
      <h2>Mes facteurs</h2>
      <p className="discret">
        Deux questions oui / non à toi, ajoutées à la saisie. Pour changer de facteur, vide d'abord le champ : les
        anciennes réponses sont gardées.
      </p>
      {cases.map((f, i) => (
        <ChampTexte
          key={f ? f.id : `vide-${i}-${actifs.length}`}
          titre={`Facteur ${i + 1}`}
          valeur={f?.nom ?? ''}
          exemple="Par exemple : lecture"
          onChange={(v) => void enregistrer(f?.id ?? null, v)}
        />
      ))}
    </section>
  );
}

function Effacement({ nombre }: { nombre: number }) {
  const [confirmer, setConfirmer] = useState(false);
  return (
    <section className="carte">
      <h2>Effacer</h2>
      {confirmer ? (
        <div className="confirmation">
          <p>
            Effacer {nombreDeNuits(nombre)} et les réglages de cet appareil ? C'est définitif, sauf si tu as un fichier de
            sauvegarde.
          </p>
          <button
            type="button"
            className="danger"
            onClick={() => {
              void effacerTout();
              setConfirmer(false);
            }}
          >
            Tout effacer
          </button>
          <button type="button" onClick={() => setConfirmer(false)}>
            Annuler
          </button>
        </div>
      ) : (
        <button type="button" onClick={() => setConfirmer(true)}>
          Effacer toutes mes données…
        </button>
      )}
    </section>
  );
}

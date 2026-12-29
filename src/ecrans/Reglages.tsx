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
import { dateLongue, duree, nuitsNotees } from './format';

interface Props extends Contenu {
  aujourdhui: DateLocale;
}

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
      <h2>Mon but</h2>
      <LigneHeure
        titre="Je veux me lever à"
        aide="On y arrive petit à petit"
        valeur={objectif?.leverSouhaite ?? ''}
        onChange={(h) => {
          if (heureValide(h)) void changerReglages({ objectif: { dureeVisee, leverSouhaite: h } });
        }}
      />
      <Groupe titre="Je veux dormir">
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
        On part de tes heures actuelles et on avance de 15 minutes par semaine au maximum. D'abord le coucher, puis le
        lever, si tu es d'accord.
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
      <h2>Avant de dormir</h2>
      <p className="discret">Combien de minutes avant l'heure du coucher ?</p>
      {/* Les deux listes ne se croisent pas : la préparation vient toujours après la fin des activités. */}
      {choix('finActivites', "J'éteins mes jeux et mes écrans", [45, 60, 90, 120])}
      {choix('preparation', 'Je me prépare (dents, pyjama)', [15, 20, 30, 40])}
      <div>
        <h3>Ma liste du soir</h3>
        <p className="discret">Trois choses à cocher chaque soir, au maximum. Tu peux les changer ou les vider.</p>
      </div>
      {Array.from({ length: CASES_MAX }, (_, i) => (
        <ChampTexte
          key={`${i}-${casesDuSoir[i] ?? ''}-${casesDuSoir.length}`}
          titre={`À faire ${i + 1}`}
          valeur={casesDuSoir[i] ?? ''}
          exemple="Par exemple : fermer les volets"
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
      <h2>Ma santé</h2>
      <p className="discret">
        Facultatif. Selon tes réponses, l'app te dit s'il vaut mieux en parler à un médecin. Elle ne peut pas dire ce que tu
        as. Tes réponses restent sur cet appareil et dans tes sauvegardes.
      </p>
      <OuiNon
        titre="Ronfles-tu fort, ou ta respiration s'arrête-t-elle la nuit ?"
        valeur={signes.respiration}
        onChange={(v) => changer({ respiration: v })}
      >
        <p>{CONSEILS['consulter-respiration'].pourquoi}</p>
      </OuiNon>
      <OuiNon
        titre="As-tu parfois sommeil au volant ?"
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
      <summary>D'où viennent les conseils ?</summary>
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
      setMessage({ texte: `Sauvegarde créée : ${nuitsNotees(nuits.length)}. Vérifie que tu retrouves bien le fichier.` });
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
      setMessage({ texte: `${nuitsNotees(contenu.nuits.length)} : tout est revenu.` });
      setARestaurer(null);
    } catch {
      setMessage({ texte: "La restauration a échoué. Tes données actuelles n'ont pas changé.", erreur: true });
    }
  };

  const datesDuFichier = new Set(aRestaurer?.nuits.map((n) => n.dateReveil));
  const perdues = aRestaurer ? nuits.filter((n) => !datesDuFichier.has(n.dateReveil)).length : 0;

  return (
    <section className="carte">
      <h2>Sauvegarder mes nuits</h2>
      <p className="discret">
        {nuits.length === 0 ? 'Aucune nuit notée' : nuitsNotees(nuits.length)} sur cet appareil.{' '}
        {reglages.derniereSauvegarde
          ? `Dernière sauvegarde le ${dateLongue(reglages.derniereSauvegarde)}.`
          : 'Aucune sauvegarde pour le moment.'}
      </p>
      <button type="button" className="principal" disabled={nuits.length === 0} onClick={() => void exporterJSON()}>
        Créer une sauvegarde
      </button>
      <p className="discret">
        Un fichier pour tout retrouver si tu perds ou changes ton téléphone. Sur iPhone, choisis « Enregistrer dans
        Fichiers ».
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
            Ce fichier contient {nuitsNotees(aRestaurer.nuits.length)}
            {aRestaurer.reglages.derniereSauvegarde && ` (sauvegarde du ${dateLongue(aRestaurer.reglages.derniereSauvegarde)})`}.
            {nuits.length > 0 && ' Il remplacera tout ce qui est sur cet appareil.'}
          </p>
          {perdues > 0 && (
            <p className="attention">
              {perdues > 1
                ? `${perdues} nuits notées ici ne sont pas dans le fichier : tu vas les perdre.`
                : 'Une nuit notée ici n’est pas dans le fichier : tu vas la perdre.'}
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
        Exporter en tableau (CSV)
      </button>
      <p className="discret">Pour ouvrir tes nuits dans Excel, Power BI ou Python. Ce fichier ne remplace pas une sauvegarde.</p>
      <p role="status" className={message?.erreur ? 'erreur' : 'attention'}>
        {message?.texte}
      </p>
      {durable !== null && (
        <p className="discret">
          {durable
            ? "Protection activée : le téléphone n'effacera pas tes nuits pour faire de la place."
            : "Protection pas encore activée : pense à faire des sauvegardes."}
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
      <h2>Mes questions du matin</h2>
      <p className="discret">
        Ajoute jusqu'à deux questions oui / non à tes réponses du matin. Tu pourras ensuite comparer tes nuits avec et sans.
        Pour en changer, vide d'abord la case : tes anciennes réponses sont gardées.
      </p>
      {cases.map((f, i) => (
        <ChampTexte
          key={f ? f.id : `vide-${i}-${actifs.length}`}
          titre={`Question ${i + 1}`}
          valeur={f?.nom ?? ''}
          exemple="Par exemple : lecture au lit"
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
      <h2>Tout supprimer</h2>
      {confirmer ? (
        <div className="confirmation">
          <p>
            Supprimer {nuitsNotees(nombre)} et tes réglages ? Sans fichier de sauvegarde, tu ne pourras pas les récupérer.
          </p>
          <button
            type="button"
            className="danger"
            onClick={() => {
              void effacerTout();
              setConfirmer(false);
            }}
          >
            Tout supprimer
          </button>
          <button type="button" onClick={() => setConfirmer(false)}>
            Annuler
          </button>
        </div>
      ) : (
        <button type="button" onClick={() => setConfirmer(true)}>
          Supprimer toutes mes données…
        </button>
      )}
    </section>
  );
}

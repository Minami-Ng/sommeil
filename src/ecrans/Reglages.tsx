import { useEffect, useState } from 'react';
import { FACTEURS_MAX, nommerFacteur } from '../domaine/facteurs';
import type { DateLocale, FacteurPersonnalise } from '../domaine/types';
import { changerReglages, effacerTout, restaurer } from '../donnees/base';
import { ecrireCSV } from '../donnees/csv';
import { remettreFichier } from '../donnees/fichier';
import { ecrireSauvegarde, lireSauvegarde, type Contenu } from '../donnees/sauvegarde';
import { dateLongue } from './format';

interface Props extends Contenu {
  aujourdhui: DateLocale;
}

const nombreDeNuits = (n: number) => `${n} nuit${n > 1 ? 's' : ''}`;

export function Reglages({ nuits, reglages, aujourdhui }: Props) {
  return (
    <>
      <h1>Réglages</h1>
      <Sauvegarde nuits={nuits} reglages={reglages} aujourdhui={aujourdhui} />
      <MesFacteurs facteurs={reglages.facteursPersonnalises} />
      <Effacement nombre={nuits.length} />
    </>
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
        <label className="note" key={f ? f.id : `vide-${i}-${actifs.length}`}>
          <span>Facteur {i + 1}</span>
          <input
            type="text"
            maxLength={40}
            defaultValue={f?.nom ?? ''}
            placeholder="Par exemple : lecture"
            onBlur={(e) => {
              if (e.target.value.trim() !== (f?.nom ?? '')) void enregistrer(f?.id ?? null, e.target.value);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') e.currentTarget.blur();
            }}
          />
        </label>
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

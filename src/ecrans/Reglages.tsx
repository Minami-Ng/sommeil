import { useEffect, useState, type ReactNode } from 'react';
import { CONSEILS, type Conseil } from '../domaine/conseils';
import { FACTEURS_MAX, nommerFacteur } from '../domaine/facteurs';
import { SOMMEIL_MINIMUM, sommeilPrevu } from '../domaine/habitudes';
import { heureSansEcran, type PlanDuSoir } from '../domaine/soir';
import { ajouterJours, heureValide } from '../domaine/temps';
import type { DateLocale, FacteurPersonnalise, Heure, Signes } from '../domaine/types';
import { changerReglages, effacerTout, restaurer } from '../donnees/base';
import { oublierTousLesBrouillons } from '../donnees/brouillons';
import { ecrireCSV } from '../donnees/csv';
import { remettreFichier } from '../donnees/fichier';
import { ecrireSauvegarde, lireSauvegarde, type Contenu } from '../donnees/sauvegarde';
import { ChampTexte, Groupe, LigneHeure, ListeDeSources, OuiNon, Puce } from './champs';
import { dateLongue, duree, heure, nuitsNotees } from './format';

interface Props extends Contenu {
  aujourdhui: DateLocale;
  jour: DateLocale;
  plan: PlanDuSoir;
}

/** L'essentiel en haut. Le reste sert rarement : il est replié, une ligne par sujet. */
export function Reglages({ nuits, reglages, aujourdhui, jour, plan }: Props) {
  const { coucherSouhaite, finDesEcrans, facteursPersonnalises, signes } = reglages;
  return (
    <>
      <h1>Réglages</h1>
      <section className="carte">
        <LigneHeure
          titre="Je veux dormir à"
          aide="On y va petit à petit"
          valeur={coucherSouhaite ?? ''}
          onChange={(h) => void changerReglages({ coucherSouhaite: heureValide(h) ? h : null })}
        />
        {coucherSouhaite && <Prevision nuits={nuits} coucher={coucherSouhaite} jour={jour} />}
        <Groupe titre="Écrans éteints avant de dormir">
          {FINS_DES_ECRANS.map((m) => (
            <Puce key={m} active={finDesEcrans === m} onClick={() => void changerReglages({ finDesEcrans: m })}>
              {duree(m)}
            </Puce>
          ))}
        </Groupe>
      </section>
      <Sauvegarde nuits={nuits} reglages={reglages} aujourdhui={aujourdhui} />
      <section className="carte liste">
        <Rangee titre="Mes questions du matin">
          <MesFacteurs facteurs={facteursPersonnalises} />
        </Rangee>
        <Rangee titre="Ma santé">
          <QuandConsulter signes={signes} />
        </Rangee>
        <Rangee titre="Une alarme pour le soir">
          <AideAlarme heureAlarme={plan.etat === 'pret' ? heureSansEcran(plan.cible.coucher, finDesEcrans) : null} />
        </Rangee>
        <Rangee titre="Exporter ou supprimer">
          <p className="discret">Un tableau CSV, pour Excel, Power BI ou Python. Ce n'est pas une sauvegarde.</p>
          <button
            type="button"
            disabled={nuits.length === 0}
            onClick={() => void remettreFichier(`sommeil-${aujourdhui}.csv`, ecrireCSV(nuits, facteursPersonnalises), 'text/csv')}
          >
            Exporter mes nuits
          </button>
          <Effacement nombre={nuits.length} />
        </Rangee>
        <Rangee titre="Sources des conseils">
          {Object.values<Conseil>(CONSEILS).map((c) => (
            <div key={c.nom}>
              <h3>{c.nom}</h3>
              <ListeDeSources sources={c.sources} />
            </div>
          ))}
        </Rangee>
      </section>
    </>
  );
}

const FINS_DES_ECRANS = [45, 60, 90, 120];

function Rangee({ titre, children }: { titre: string; children: ReactNode }) {
  return (
    <details>
      <summary>{titre}</summary>
      <div className="contenu">{children}</div>
    </details>
  );
}

/** Montre tout de suite ce que donne l'heure choisie : l'app ne laisse pas viser trop court sans le dire. */
function Prevision({ nuits, coucher, jour }: { nuits: Contenu['nuits']; coucher: Heure; jour: DateLocale }) {
  const prevu = sommeilPrevu(nuits, coucher, ajouterJours(jour, 1));
  if (!prevu) return null;
  const { reveil, minutes, coucherConseille } = prevu;
  return (
    <>
      <p className="discret">
        Avec ton réveil habituel ({heure(reveil)}), ça fait environ {duree(minutes)} de sommeil.
      </p>
      {minutes < SOMMEIL_MINIMUM && (
        <div className="confirmation">
          <p>C'est peu : 7 h au moins sont conseillées aux adultes.</p>
          <button type="button" onClick={() => void changerReglages({ coucherSouhaite: coucherConseille })}>
            Choisir {heure(coucherConseille)}
          </button>
        </div>
      )}
    </>
  );
}

function AideAlarme({ heureAlarme }: { heureAlarme: Heure | null }) {
  return (
    <>
      <p>L'app ne peut pas sonner, mais ton iPhone oui. Dans l'app Horloge :</p>
      <ol>
        <li>Touche Alarmes, puis +.</li>
        <li>Choisis {heureAlarme ? heure(heureAlarme) : "l'heure où tu éteins tes écrans"}.</li>
        <li>Dans Récurrence, coche tous les jours.</li>
      </ol>
      <p className="discret">Quand ton heure de coucher change, change aussi l'alarme.</p>
    </>
  );
}

function QuandConsulter({ signes }: { signes: Signes }) {
  const changer = (modifs: Partial<Signes>) => void changerReglages((r) => ({ signes: { ...r.signes, ...modifs } }));
  return (
    <>
      <p className="discret">Facultatif. L'app te dira s'il vaut mieux en parler à un médecin.</p>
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
    </>
  );
}

function Sauvegarde({ nuits, reglages, aujourdhui }: Omit<Props, 'jour' | 'plan'>) {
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
      oublierTousLesBrouillons();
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
      <h2>Mes nuits</h2>
      <p className="discret">
        {nuits.length === 0
          ? 'Aucune nuit notée.'
          : `${nuitsNotees(nuits.length)}, seulement sur cet appareil.${durable === false ? ' Il peut les effacer pour faire de la place.' : ''}`}{' '}
        {reglages.derniereSauvegarde && `Sauvegarde du ${dateLongue(reglages.derniereSauvegarde)}.`}
      </p>
      <div className="cote-a-cote egaux">
        <button type="button" className="principal" disabled={nuits.length === 0} onClick={() => void exporterJSON()}>
          Sauvegarder
        </button>
        <label className="bouton">
          Restaurer
          <input
            type="file"
            aria-label="Restaurer une sauvegarde"
            accept=".json,application/json"
            onChange={(e) => {
              void ouvrirFichier(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
        </label>
      </div>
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
      <p role="status" className={message?.erreur ? 'erreur' : 'attention'}>
        {message?.texte}
      </p>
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
    <>
      <p className="discret">
        Deux questions oui / non au maximum, pour comparer tes nuits. Vider une case garde tes anciennes réponses.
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
    </>
  );
}

function Effacement({ nombre }: { nombre: number }) {
  const [confirmer, setConfirmer] = useState(false);
  return (
    <>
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
              oublierTousLesBrouillons();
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
    </>
  );
}

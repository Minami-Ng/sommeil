import { useEffect, useState } from 'react';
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
import { t } from '../textes';
import { ChampTexte, Groupe, LigneHeure, ListeDeSources, OuiNon, Puce, Rangee, Slogan } from './champs';
import { dateLongue, duree, heure } from './format';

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
      <h1>{t.reglages.titre}</h1>
      <section className="carte">
        <LigneHeure
          titre={t.reglages.but}
          aide={t.reglages.butAide}
          valeur={coucherSouhaite ?? ''}
          onChange={(h) => void changerReglages({ coucherSouhaite: heureValide(h) ? h : null })}
        />
        {coucherSouhaite && <Prevision nuits={nuits} coucher={coucherSouhaite} jour={jour} />}
        <Groupe titre={t.reglages.finDesEcrans}>
          {FINS_DES_ECRANS.map((m) => (
            <Puce key={m} active={finDesEcrans === m} onClick={() => void changerReglages({ finDesEcrans: m })}>
              {duree(m)}
            </Puce>
          ))}
        </Groupe>
      </section>
      <Sauvegarde nuits={nuits} reglages={reglages} aujourdhui={aujourdhui} />
      <section className="carte liste">
        <Rangee titre={t.reglages.mesQuestions}>
          <MesFacteurs facteurs={facteursPersonnalises} />
        </Rangee>
        <Rangee titre={t.reglages.sante}>
          <QuandConsulter signes={signes} />
        </Rangee>
        <Rangee titre={t.reglages.alarme}>
          <AideAlarme heureAlarme={plan.etat === 'pret' ? heureSansEcran(plan.cible.coucher, finDesEcrans) : null} />
        </Rangee>
        <Rangee titre={t.reglages.exporterOuSupprimer}>
          <p className="discret">{t.reglages.csvAide}</p>
          <button
            type="button"
            disabled={nuits.length === 0}
            onClick={() => void remettreFichier(nomDeFichier(aujourdhui, 'csv'), ecrireCSV(nuits, facteursPersonnalises), 'text/csv')}
          >
            {t.reglages.exporter}
          </button>
          <Effacement nombre={nuits.length} />
        </Rangee>
        <Rangee titre={t.reglages.sources}>
          {Object.values<Conseil>(CONSEILS).map((c) => (
            <div key={c.nom}>
              <h3>{c.nom}</h3>
              <ListeDeSources sources={c.sources} />
            </div>
          ))}
        </Rangee>
      </section>
      <Slogan avecNom />
    </>
  );
}

const FINS_DES_ECRANS = [45, 60, 90, 120];

/** 'dozmo-2026-12-31.json'. Les fichiers « sommeil-… » d'avant se restaurent toujours : le nom n'est pas vérifié. */
const nomDeFichier = (jour: DateLocale, type: 'json' | 'csv') => `${t.app.nom.toLowerCase()}-${jour}.${type}`;

/** Montre tout de suite ce que donne l'heure choisie : l'app ne laisse pas viser trop court sans le dire. */
function Prevision({ nuits, coucher, jour }: { nuits: Contenu['nuits']; coucher: Heure; jour: DateLocale }) {
  const prevu = sommeilPrevu(nuits, coucher, ajouterJours(jour, 1));
  if (!prevu) return null;
  const { reveil, minutes, coucherConseille } = prevu;
  return (
    <>
      <p className="discret">{t.reglages.prevision(heure(reveil), duree(minutes))}</p>
      {minutes < SOMMEIL_MINIMUM && (
        <div className="confirmation">
          <p>{t.reglages.tropPeu}</p>
          <button type="button" onClick={() => void changerReglages({ coucherSouhaite: coucherConseille })}>
            {t.reglages.choisir(heure(coucherConseille))}
          </button>
        </div>
      )}
    </>
  );
}

function AideAlarme({ heureAlarme }: { heureAlarme: Heure | null }) {
  return (
    <>
      <p>{t.reglages.alarmeIntro}</p>
      <ol>
        {t.reglages.alarmeEtapes(heureAlarme && heure(heureAlarme)).map((etape) => (
          <li key={etape}>{etape}</li>
        ))}
      </ol>
      <p className="discret">{t.reglages.alarmeSuite}</p>
    </>
  );
}

function QuandConsulter({ signes }: { signes: Signes }) {
  const changer = (modifs: Partial<Signes>) => void changerReglages((r) => ({ signes: { ...r.signes, ...modifs } }));
  return (
    <>
      <p className="discret">{t.reglages.santeAide}</p>
      <OuiNon
        titre={t.reglages.respiration}
        valeur={signes.respiration}
        onChange={(v) => changer({ respiration: v })}
      >
        <p>{CONSEILS['consulter-respiration'].pourquoi}</p>
      </OuiNon>
      <OuiNon
        titre={t.reglages.volant}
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
    if (await remettreFichier(nomDeFichier(aujourdhui, 'json'), texte, 'application/json')) {
      await changerReglages({ derniereSauvegarde: aujourdhui });
      setMessage({ texte: t.reglages.sauvegardeCreee(nuits.length) });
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
      setMessage({ texte: t.reglages.restauree(contenu.nuits.length) });
      setARestaurer(null);
    } catch {
      setMessage({ texte: t.reglages.restaurationRatee, erreur: true });
    }
  };

  const datesDuFichier = new Set(aRestaurer?.nuits.map((n) => n.dateReveil));
  const perdues = aRestaurer ? nuits.filter((n) => !datesDuFichier.has(n.dateReveil)).length : 0;

  return (
    <section className="carte">
      <h2>{t.reglages.mesNuits}</h2>
      <p className="discret">
        {nuits.length === 0
          ? t.reglages.aucuneNuit
          : t.reglages.surCetAppareil(nuits.length) + (durable === false ? t.reglages.peutEffacer : '')}{' '}
        {reglages.derniereSauvegarde && t.reglages.sauvegardeDu(dateLongue(reglages.derniereSauvegarde))}
      </p>
      <div className="cote-a-cote egaux">
        <button type="button" className="principal" disabled={nuits.length === 0} onClick={() => void exporterJSON()}>
          {t.reglages.sauvegarder}
        </button>
        <label className="bouton">
          {t.reglages.restaurer}
          <input
            type="file"
            aria-label={t.reglages.restaurerLu}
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
            {t.reglages.contenu(
              aRestaurer.nuits.length,
              aRestaurer.reglages.derniereSauvegarde && dateLongue(aRestaurer.reglages.derniereSauvegarde),
            )}
            {nuits.length > 0 && t.reglages.remplacera}
          </p>
          {perdues > 0 && <p className="attention">{t.reglages.perdues(perdues)}</p>}
          <button type="button" className={perdues > 0 ? 'danger' : 'principal'} onClick={() => void confirmerRestauration(aRestaurer)}>
            {t.reglages.restaurer}
          </button>
          <button type="button" onClick={() => setARestaurer(null)}>
            {t.commun.annuler}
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
      <p className="discret">{t.reglages.mesQuestionsAide}</p>
      {cases.map((f, i) => (
        <ChampTexte
          key={f ? f.id : `vide-${i}-${actifs.length}`}
          titre={t.reglages.question(i + 1)}
          valeur={f?.nom ?? ''}
          exemple={t.reglages.questionExemple}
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
          <p>{t.reglages.confirmer(nombre)}</p>
          <button
            type="button"
            className="danger"
            onClick={() => {
              void effacerTout();
              oublierTousLesBrouillons();
              setConfirmer(false);
            }}
          >
            {t.reglages.confirmerBouton}
          </button>
          <button type="button" onClick={() => setConfirmer(false)}>
            {t.commun.annuler}
          </button>
        </div>
      ) : (
        <button type="button" onClick={() => setConfirmer(true)}>
          {t.reglages.toutSupprimer}
        </button>
      )}
    </>
  );
}

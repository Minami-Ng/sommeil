import { useState } from 'react';
import { efficacite, estDormie, tempsAuLit, tempsDeSommeil } from '../domaine/calculs';
import { ajouterJours, dateValide } from '../domaine/temps';
import type { DateLocale, Nuit } from '../domaine/types';
import { zuzuApres } from '../domaine/zuzu';
import { base } from '../donnees/base';
import { lireBrouillon } from '../donnees/brouillons';
import { rappelSauvegarde, type Contenu } from '../donnees/sauvegarde';
import { t } from '../textes';
import { FormulaireNuit } from './FormulaireNuit';
import { duree, heure, nomDeLaNuit, pourcent } from './format';
import { Bulle, Zuzu } from './Zuzu';

interface Props extends Contenu {
  aujourdhui: DateLocale;
  /** Journée vécue : avant 5 h du matin, c'est encore la veille. */
  jour: DateLocale;
  ouvrirReglages: () => void;
}

export function Saisie({ nuits, reglages, aujourdhui, jour, ouvrirReglages }: Props) {
  // `null` = la nuit dernière. Ainsi l'écran suit la date du jour.
  const [dateChoisie, setDateChoisie] = useState<DateLocale | null>(null);
  // Une modification laissée en plan se retrouve telle quelle.
  const [correction, setCorrection] = useState(() => lireBrouillon(jour) !== null);
  const date = dateChoisie ?? jour;
  const nuit = nuits.find((n) => n.dateReveil === date);
  const rappel = rappelSauvegarde(nuits[0]?.dateReveil ?? null, reglages.derniereSauvegarde, aujourdhui);

  const choisirDate = (d: DateLocale) => {
    if (!dateValide(d) || d > aujourdhui) return;
    setDateChoisie(d === jour ? null : d);
    setCorrection(lireBrouillon(d) !== null);
  };

  return (
    <>
      <ChoixDeLaNuit date={date} aujourdhui={aujourdhui} onChange={choisirDate} />
      {nuit && !correction ? (
        <>
          <Recapitulatif key={date} nuit={nuit} nuits={nuits} derniere={date === jour} corriger={() => setCorrection(true)} />
          {rappel !== null && (
            <div className="carte">
              <p>
                {reglages.derniereSauvegarde ? t.resume.rappel(rappel) : t.resume.jamaisSauvegarde}
              </p>
              <button type="button" onClick={ouvrirReglages}>
                {t.resume.sauvegarder}
              </button>
            </div>
          )}
        </>
      ) : (
        <FormulaireNuit
          key={date}
          date={date}
          aujourdhui={aujourdhui}
          nuit={nuit}
          nuits={nuits}
          reglages={reglages}
          termine={() => {
            setCorrection(false);
            window.scrollTo(0, 0);
          }}
        />
      )}
    </>
  );
}

function ChoixDeLaNuit(props: { date: DateLocale; aujourdhui: DateLocale; onChange: (d: DateLocale) => void }) {
  const { date, aujourdhui, onChange } = props;
  const { jours, dates } = nomDeLaNuit(date);
  return (
    <header className="date">
      <button type="button" aria-label={t.nuit.precedente} onClick={() => onChange(ajouterJours(date, -1))}>
        ‹
      </button>
      <div className="date-choix">
        <h1>{jours}</h1>
        <p className="discret">{dates}</p>
        <input
          type="date"
          aria-label={t.nuit.choisirDate}
          value={date}
          max={aujourdhui}
          onClick={(e) => {
            try {
              e.currentTarget.showPicker();
            } catch {
              // Le champ reste utilisable normalement.
            }
          }}
          onChange={(e) => onChange(e.target.value)}
        />
      </div>
      <button
        type="button"
        aria-label={t.nuit.suivante}
        disabled={date >= aujourdhui}
        onClick={() => onChange(ajouterJours(date, 1))}
      >
        ›
      </button>
    </header>
  );
}

/** Une réponse par ligne. Absent tant qu'on n'a pas répondu. */
function Reponses<T extends string>({ titre, choix, noms }: { titre: string; choix: readonly T[]; noms: Record<T, string> }) {
  if (choix.length === 0) return null;
  return (
    <>
      <dt>{titre}</dt>
      <dd>
        {choix.map((c) => (
          <div key={c}>{noms[c]}</div>
        ))}
      </dd>
    </>
  );
}

function Note({ texte }: { texte: string }) {
  if (texte.trim() === '') return null;
  return (
    <>
      <dt>{t.resume.note}</dt>
      <dd className="note-libre">{texte.trim()}</dd>
    </>
  );
}

function Recapitulatif({ nuit, nuits, derniere, corriger }: { nuit: Nuit; nuits: readonly Nuit[]; derniere: boolean; corriger: () => void }) {
  const [confirmer, setConfirmer] = useState(false);
  const taux = efficacite(nuit);
  const { humeur, parole, ecart } = zuzuApres(nuit, nuits);
  return (
    <section className="carte">
      <div className="avec-zuzu">
        <div>
          <p className="discret">{t.resume.enregistree}</p>
          {estDormie(nuit) ? (
            <>
              <p className="grand accueil">{duree(tempsDeSommeil(nuit))}</p>
              <p>{t.resume.deSommeil}</p>
            </>
          ) : (
            <p className="grand">{t.resume.sansSommeil}</p>
          )}
        </div>
        <Zuzu humeur={humeur} />
      </div>
      {/* « Aujourd'hui » n'aurait pas de sens pour une nuit d'avant. */}
      {derniere && <Bulle parole={parole} ecart={ecart} pointe="haut" />}
      {estDormie(nuit) ? (
        <>
          <dl>
            <dt>{t.resume.auLit}</dt>
            <dd>
              {heure(nuit.miseAuLit)} → {heure(nuit.sortieDuLit)}
            </dd>
            <dt>{t.resume.endormissement}</dt>
            <dd>{duree(nuit.minutesEndormissement)}</dd>
            {nuit.qualite !== null && (
              <>
                <dt>{t.resume.qualite}</dt>
                <dd>{t.reponses.qualites[nuit.qualite - 1]}</dd>
              </>
            )}
            <Reponses titre={t.resume.avantLit} choix={nuit.avantLit} noms={t.reponses.avantLit} />
            <Reponses titre={t.resume.auLitLeSoir} choix={nuit.auLit} noms={t.reponses.auLit} />
            <Reponses titre={t.resume.etats} choix={nuit.etats} noms={t.reponses.etats} />
            <Reponses titre={t.resume.auLitLeMatin} choix={nuit.apresReveil} noms={t.reponses.apresReveil} />
            {/* Nuits notées avant les questions actuelles. */}
            <Reponses titre={t.resume.retardSoir} choix={nuit.causes} noms={t.reponses.causes} />
            <Reponses titre={t.resume.retardMatin} choix={nuit.raisonsLever} noms={{ ...t.reponses.apresReveil, rien: t.resume.retardMatinRien }} />
            <Note texte={nuit.note} />
          </dl>
          {taux !== null && (
            <p className="discret">{t.resume.partDormie(duree(tempsAuLit(nuit)), pourcent(taux))}</p>
          )}
        </>
      ) : (
        <dl>
          <Note texte={nuit.note} />
        </dl>
      )}
      <button type="button" onClick={corriger}>
        {t.resume.modifier}
      </button>
      {confirmer ? (
        <div className="confirmation">
          <p>{t.resume.confirmer}</p>
          <button type="button" className="danger" onClick={() => void base.nuits.delete(nuit.dateReveil)}>
            {t.commun.supprimer}
          </button>
          <button type="button" onClick={() => setConfirmer(false)}>
            {t.commun.annuler}
          </button>
        </div>
      ) : (
        <button type="button" className="lien" onClick={() => setConfirmer(true)}>
          {t.resume.supprimer}
        </button>
      )}
    </section>
  );
}

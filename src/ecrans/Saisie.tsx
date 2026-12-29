import { useState } from 'react';
import { efficacite, estDormie, tempsAuLit, tempsDeSommeil } from '../domaine/calculs';
import { ajouterJours, dateValide } from '../domaine/temps';
import type { DateLocale, Nuit } from '../domaine/types';
import { base } from '../donnees/base';
import { rappelSauvegarde, type Contenu } from '../donnees/sauvegarde';
import { FormulaireNuit } from './FormulaireNuit';
import { Loir } from './Loir';
import { NOMS_CAUSES, duree, heure, nomDeLaNuit, pourcent } from './format';

interface Props extends Contenu {
  aujourdhui: DateLocale;
  /** Journée vécue : avant 5 h du matin, c'est encore la veille. */
  jour: DateLocale;
  ouvrirReglages: () => void;
}

export function Saisie({ nuits, reglages, aujourdhui, jour, ouvrirReglages }: Props) {
  // `null` = la nuit dernière. Ainsi l'écran suit la date du jour.
  const [dateChoisie, setDateChoisie] = useState<DateLocale | null>(null);
  const [correction, setCorrection] = useState(false);
  const date = dateChoisie ?? jour;
  const nuit = nuits.find((n) => n.dateReveil === date);
  const rappel = rappelSauvegarde(nuits[0]?.dateReveil ?? null, reglages.derniereSauvegarde, aujourdhui);

  const choisirDate = (d: DateLocale) => {
    if (!dateValide(d) || d > aujourdhui) return;
    setDateChoisie(d === jour ? null : d);
    setCorrection(false);
  };

  return (
    <>
      <ChoixDeLaNuit date={date} aujourdhui={aujourdhui} onChange={choisirDate} />
      {nuit && !correction ? (
        <>
          <Recapitulatif key={date} nuit={nuit} corriger={() => setCorrection(true)} />
          {rappel !== null && (
            <div className="carte">
              <p>
                {reglages.derniereSauvegarde
                  ? `Dernière sauvegarde il y a ${rappel} jours.`
                  : 'Tes nuits ne sont pas encore sauvegardées ailleurs que sur cet appareil.'}
              </p>
              <button type="button" onClick={ouvrirReglages}>
                Faire une sauvegarde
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
      <button type="button" aria-label="Nuit précédente" onClick={() => onChange(ajouterJours(date, -1))}>
        ‹
      </button>
      <div className="date-choix">
        <h1>{jours}</h1>
        <p className="discret">{dates}</p>
        <input
          type="date"
          aria-label="Choisir une autre nuit, par la date du réveil"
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
        aria-label="Nuit suivante"
        disabled={date >= aujourdhui}
        onClick={() => onChange(ajouterJours(date, 1))}
      >
        ›
      </button>
    </header>
  );
}

function Recapitulatif({ nuit, corriger }: { nuit: Nuit; corriger: () => void }) {
  const [confirmer, setConfirmer] = useState(false);
  const taux = efficacite(nuit);
  return (
    <section className="carte">
      {estDormie(nuit) ? (
        <>
          <div className="avec-loir">
            <div>
              <p className="discret">Nuit enregistrée</p>
              <p className="grand accueil">{duree(tempsDeSommeil(nuit))}</p>
              <p>de sommeil</p>
            </div>
            <Loir />
          </div>
          <dl>
            <dt>Au lit</dt>
            <dd>
              {heure(nuit.miseAuLit)} → {heure(nuit.sortieDuLit)} ({duree(tempsAuLit(nuit))})
            </dd>
            <dt>Endormissement</dt>
            <dd>{duree(nuit.minutesEndormissement)}</dd>
            {taux !== null && (
              <>
                <dt>Efficacité</dt>
                <dd>{pourcent(taux)} du temps au lit passé à dormir</dd>
              </>
            )}
            {nuit.causes.length > 0 && (
              <>
                <dt>Retard</dt>
                <dd>{nuit.causes.map((c) => NOMS_CAUSES[c]).join(', ')}</dd>
              </>
            )}
          </dl>
        </>
      ) : (
        <>
          <p className="discret">Nuit enregistrée</p>
          <p className="grand">Nuit sans sommeil</p>
        </>
      )}
      <button type="button" onClick={corriger}>
        Corriger cette nuit
      </button>
      {confirmer ? (
        <div className="confirmation">
          <p>Effacer cette nuit ? C'est définitif.</p>
          <button type="button" className="danger" onClick={() => void base.nuits.delete(nuit.dateReveil)}>
            Effacer
          </button>
          <button type="button" onClick={() => setConfirmer(false)}>
            Annuler
          </button>
        </div>
      ) : (
        <button type="button" className="lien" onClick={() => setConfirmer(true)}>
          Effacer cette nuit
        </button>
      )}
    </section>
  );
}

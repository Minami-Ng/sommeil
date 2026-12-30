import { useState } from 'react';
import { efficacite, estDormie, tempsAuLit, tempsDeSommeil } from '../domaine/calculs';
import { ajouterJours, dateValide } from '../domaine/temps';
import type { DateLocale, Nuit } from '../domaine/types';
import { base } from '../donnees/base';
import { lireBrouillon } from '../donnees/brouillons';
import { rappelSauvegarde, type Contenu } from '../donnees/sauvegarde';
import { FormulaireNuit } from './FormulaireNuit';
import { Loir } from './Loir';
import { NOMS_APRES_REVEIL, NOMS_AU_LIT, NOMS_AVANT_LIT, NOMS_CAUSES, NOMS_ETATS, QUALITES, duree, heure, nomDeLaNuit, pourcent } from './format';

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
          <Recapitulatif key={date} nuit={nuit} corriger={() => setCorrection(true)} />
          {rappel !== null && (
            <div className="carte">
              <p>
                {reglages.derniereSauvegarde
                  ? `Ta dernière sauvegarde date d'il y a ${rappel} jours.`
                  : 'Tes nuits sont seulement sur cet appareil. Fais une sauvegarde pour ne pas les perdre.'}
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
      <dt>Ta note</dt>
      <dd className="note-libre">{texte.trim()}</dd>
    </>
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
              {heure(nuit.miseAuLit)} → {heure(nuit.sortieDuLit)}
            </dd>
            <dt>Pour t'endormir</dt>
            <dd>{duree(nuit.minutesEndormissement)}</dd>
            {nuit.qualite !== null && (
              <>
                <dt>Ton avis</dt>
                <dd>{QUALITES[nuit.qualite - 1]}</dd>
              </>
            )}
            <Reponses titre="Avant le lit" choix={nuit.avantLit} noms={NOMS_AVANT_LIT} />
            <Reponses titre="Au lit, le soir" choix={nuit.auLit} noms={NOMS_AU_LIT} />
            <Reponses titre="Ton état" choix={nuit.etats} noms={NOMS_ETATS} />
            <Reponses titre="Au lit, le matin" choix={nuit.apresReveil} noms={NOMS_APRES_REVEIL} />
            {/* Nuits notées avant les questions actuelles. */}
            <Reponses titre="Retard le soir" choix={nuit.causes} noms={NOMS_CAUSES} />
            <Reponses titre="Retard le matin" choix={nuit.raisonsLever} noms={{ ...NOMS_APRES_REVEIL, rien: 'Rien' }} />
            <Note texte={nuit.note} />
          </dl>
          {taux !== null && (
            <p className="discret">
              Tu as passé {duree(tempsAuLit(nuit))} au lit, et tu as dormi {pourcent(taux)} de ce temps.
            </p>
          )}
        </>
      ) : (
        <>
          <p className="discret">Nuit enregistrée</p>
          <p className="grand">Nuit sans sommeil</p>
          <dl>
            <Note texte={nuit.note} />
          </dl>
        </>
      )}
      <button type="button" onClick={corriger}>
        Modifier cette nuit
      </button>
      {confirmer ? (
        <div className="confirmation">
          <p>Supprimer cette nuit ? Tu ne pourras pas la récupérer.</p>
          <button type="button" className="danger" onClick={() => void base.nuits.delete(nuit.dateReveil)}>
            Supprimer
          </button>
          <button type="button" onClick={() => setConfirmer(false)}>
            Annuler
          </button>
        </div>
      ) : (
        <button type="button" className="lien" onClick={() => setConfirmer(true)}>
          Supprimer cette nuit
        </button>
      )}
    </section>
  );
}

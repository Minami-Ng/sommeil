import { useEffect, useMemo, useRef, useState } from 'react';
import {
  brouillonDepuis,
  champsManquants,
  changerHeure,
  enNuit,
  nouveauBrouillon,
  tempsAuLitSansDormir,
  type Brouillon,
  type ChampHeure,
  type ChampManquant,
} from '../domaine/brouillon';
import { basculer, basculerEtat } from '../domaine/activites';
import { heuresHabituelles } from '../domaine/habitudes';
import {
  ACTIVITES_DU_MATIN,
  AU_LIT,
  AVANT_LIT,
  ETATS,
  MAL_A_SE_LEVER,
  type ApresReveil,
  type AuLit,
  type AvantLit,
  type DateLocale,
  type Facteurs,
  type Nuit,
  type Reglages,
} from '../domaine/types';
import { estEnregistrable, verifierNuit } from '../domaine/verification';
import { base } from '../donnees/base';
import { garderBrouillon, lireBrouillon, oublierBrouillon } from '../donnees/brouillons';
import { ChoixNombre, Groupe, LigneHeure, OuiNon, Puce } from './champs';
import { NOMS_APRES_REVEIL, NOMS_AU_LIT, NOMS_AVANT_LIT, NOMS_ETATS, QUALITES, QUESTIONS_FACTEURS } from './format';

const MINUTES = [5, 10, 15, 20, 30, 45, 60, 90] as const;
const NOMBRE_REVEILS = [0, 1, 2, 3, 4, 5] as const;

// « Rien » en dernier : on lit d'abord les activités. Pas de sous-titres, pour répondre sans faire défiler.
const AVANT_LE_LIT: readonly AvantLit[] = [...AVANT_LIT.filter((a) => a !== 'rien'), 'rien'];
const DANS_LE_LIT: readonly AuLit[] = [...AU_LIT.filter((a) => a !== 'rien'), 'rien'];
/** Sans « rien » : la question n'est posée que si l'on est resté au lit. */
const AU_REVEIL: readonly ApresReveil[] = [...ACTIVITES_DU_MATIN, ...MAL_A_SE_LEVER, 'autre'];

const MANQUANTS: Record<ChampManquant, string> = {
  minutesEndormissement: 'Choisis un nombre de minutes, même à peu près.',
  nombreReveils: 'Choisis un nombre, 0 si tu as dormi sans te réveiller.',
  minutesReveils: 'Choisis un nombre de minutes, même à peu près.',
};

interface Props {
  date: DateLocale;
  aujourdhui: DateLocale;
  nuit: Nuit | undefined;
  nuits: readonly Nuit[];
  reglages: Reglages;
  /** Nuit enregistrée, ou modification annulée. */
  termine: () => void;
}

export function FormulaireNuit({ date, aujourdhui, nuit, nuits, reglages, termine }: Props) {
  const habitudes = useMemo(() => heuresHabituelles(nuits, date), [nuits, date]);
  const [b, setB] = useState<Brouillon>(
    () => lireBrouillon(date) ?? (nuit ? brouillonDepuis(nuit, habitudes) : nouveauBrouillon(habitudes)),
  );
  // Dès la première réponse, tout est gardé : on peut quitter l'écran et revenir.
  const depart = useRef(b);
  useEffect(() => {
    if (b !== depart.current) garderBrouillon(date, b);
  }, [b, date]);
  const [essaye, setEssaye] = useState(false);
  const [echec, setEchec] = useState(false);

  const changer = (modifs: Partial<Brouillon>) => setB((avant) => ({ ...avant, ...modifs }));
  const heure = (champ: ChampHeure) => (h: string) => setB((avant) => changerHeure(avant, champ, h));

  // Une nuit corrigée garde le fuseau dans lequel elle a été dormie.
  const fuseau = nuit?.fuseau ?? Intl.DateTimeFormat().resolvedOptions().timeZone;
  const manquants = champsManquants(b);
  // Et le jour où elle a été notée la première fois.
  const resultat = enNuit(b, date, fuseau, nuit ? nuit.noteeLe : aujourdhui);
  const problemes = resultat ? verifierNuit(resultat, aujourdhui) : [];
  const erreurDe = (champ: string): string | undefined => {
    if (essaye && manquants.includes(champ as ChampManquant)) return MANQUANTS[champ as ChampManquant];
    return problemes.find((p) => p.champ === champ && p.gravite === 'erreur')?.message;
  };
  const aVerifier = problemes.find((p) => p.gravite === 'a-verifier');
  const bloque = !estEnregistrable(problemes);
  const sansDormir = tempsAuLitSansDormir(b);

  const quitter = () => {
    oublierBrouillon(date);
    termine();
  };

  const enregistrer = async () => {
    setEssaye(true);
    if (!resultat) {
      document.getElementById(manquants[0]!)?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      return;
    }
    if (bloque) return;
    try {
      await base.nuits.put(resultat);
      quitter();
    } catch {
      setEchec(true);
    }
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void enregistrer();
      }}
    >
      <button
        type="button"
        className="puce large"
        aria-pressed={b.pasDormi}
        onClick={() => changer({ pasDormi: !b.pasDormi })}
      >
        Je n'ai pas dormi du tout
      </button>

      {!b.pasDormi && (
        <>
          <section className="carte">
            <div>
              <h2>À quelle heure ?</h2>
              <p className="discret">Vérifie ces heures et change celles qui sont fausses.</p>
            </div>
            <LigneHeure titre="Au lit" aide="Même avec ton téléphone" valeur={b.heures.miseAuLit} onChange={heure('miseAuLit')} erreur={erreurDe('miseAuLit')} />
            <LigneHeure titre="Lumière éteinte" aide="Quand tu as voulu dormir" valeur={b.heures.essaiDormir} onChange={heure('essaiDormir')} erreur={erreurDe('essaiDormir')} />
            <LigneHeure titre="Réveil" aide="Le dernier, pas ceux de la nuit" valeur={b.heures.reveilFinal} onChange={heure('reveilFinal')} erreur={erreurDe('reveilFinal')} />
            <LigneHeure titre="Debout" aide="Quand tu as quitté ton lit" valeur={b.heures.sortieDuLit} onChange={heure('sortieDuLit')} erreur={erreurDe('sortieDuLit')} />
          </section>
          <section className="carte">
            <ChoixNombre
              id="minutesEndormissement"
              titre="Combien de minutes pour t'endormir ?"
              aide="À peu près, pas besoin d'être précis."
              unite="minutes"
              valeurs={MINUTES}
              valeur={b.minutesEndormissement}
              onChange={(n) => changer({ minutesEndormissement: n })}
              erreur={erreurDe('minutesEndormissement')}
            />
            <ChoixNombre
              id="nombreReveils"
              titre="Combien de réveils pendant la nuit ?"
              unite="réveils"
              valeurs={NOMBRE_REVEILS}
              valeur={b.nombreReveils}
              onChange={(n) => changer({ nombreReveils: n })}
              erreur={erreurDe('nombreReveils')}
            />
            {b.nombreReveils !== null && b.nombreReveils > 0 && (
              <ChoixNombre
                id="minutesReveils"
                titre="Combien de minutes sans dormir, en tout ?"
                aide="Additionne tous tes réveils de la nuit."
                unite="minutes"
                valeurs={MINUTES}
                valeur={b.minutesReveils}
                onChange={(n) => changer({ minutesReveils: n })}
                erreur={erreurDe('minutesReveils')}
              />
            )}
          </section>
        </>
      )}

      <section className="carte">
        <div>
          <h2>Hier soir</h2>
          <p className="discret">Réponds aussi après une bonne nuit : c'est en comparant qu'on apprend.</p>
        </div>
        <Groupe
          titre={b.pasDormi ? 'Tu faisais quoi ?' : "Dans l'heure avant le lit, tu faisais quoi ?"}
          aide="Plusieurs réponses possibles."
          erreur={erreurDe('avantLit')}
        >
          <Choix choix={AVANT_LE_LIT} noms={NOMS_AVANT_LIT} valeur={b.avantLit} onChange={(avantLit) => changer({ avantLit })} />
        </Groupe>
        {!b.pasDormi && sansDormir.soir && (
          <Groupe titre="Et au lit, avant d'éteindre la lumière ?" erreur={erreurDe('auLit')}>
            <Choix choix={DANS_LE_LIT} noms={NOMS_AU_LIT} valeur={b.auLit} onChange={(auLit) => changer({ auLit })} />
          </Groupe>
        )}
        <Groupe titre="Au moment de dormir, tu étais comment ?" erreur={erreurDe('etats')}>
          {ETATS.map((e) => (
            <Puce key={e} active={b.etats.includes(e)} onClick={() => changer({ etats: basculerEtat(b.etats, e) })}>
              {NOMS_ETATS[e]}
            </Puce>
          ))}
        </Groupe>
        {!b.pasDormi && (
          <OuiNon
            titre="As-tu éteint la lumière plus tard que tu voulais ?"
            valeur={b.plusTard}
            onChange={(plusTard) => changer({ plusTard })}
          />
        )}
      </section>

      <section className="carte">
        <h2>Ce matin</h2>
        {!b.pasDormi && sansDormir.matin && (
          <Groupe titre="Au lit après ton réveil, tu faisais quoi ?" erreur={erreurDe('apresReveil')}>
            <Choix choix={AU_REVEIL} noms={NOMS_APRES_REVEIL} valeur={b.apresReveil} onChange={(apresReveil) => changer({ apresReveil })} />
          </Groupe>
        )}
        <OuiNon
          titre="Devais-tu te lever pour quelque chose ?"
          aide="Cours, travail, rendez-vous…"
          valeur={b.obligation}
          onChange={(obligation) => changer({ obligation })}
        />
        <Groupe titre="Comment as-tu dormi ?" erreur={erreurDe('qualite')}>
          {QUALITES.map((nom, i) => (
            <Puce key={nom} active={b.qualite === i + 1} onClick={() => changer({ qualite: b.qualite === i + 1 ? null : i + 1 })}>
              {nom}
            </Puce>
          ))}
        </Groupe>
      </section>

      <FacteursDeLaVeille
        facteurs={b.facteurs}
        reglages={reglages}
        cafeHabituel={habitudes.cafe}
        sportHabituel={habitudes.sport}
        erreurDe={erreurDe}
        onChange={(modifs) => changer({ facteurs: { ...b.facteurs, ...modifs } })}
      />

      <section className="carte">
        <label className="note">
          <span>Quelque chose à ajouter ? (facultatif)</span>
          <textarea rows={2} value={b.note} onChange={(e) => changer({ note: e.target.value })} />
        </label>
      </section>

      <div className="valider">
        {essaye && manquants.length > 0 && <p className="erreur">Il manque une réponse, plus haut.</p>}
        {bloque && <p className="erreur">{problemes[0]!.message}</p>}
        {aVerifier && !bloque && <p className="attention">{aVerifier.message}</p>}
        {echec && <p className="erreur">Ta nuit n'a pas été enregistrée. Tes réponses sont toujours là : réessaie.</p>}
        <div className="cote-a-cote">
          {nuit && (
            <button type="button" onClick={quitter}>
              Annuler
            </button>
          )}
          <button type="submit" className="principal">
            {aVerifier && !bloque ? 'Oui, enregistrer' : nuit ? 'Enregistrer' : 'Enregistrer ma nuit'}
          </button>
        </div>
      </div>
    </form>
  );
}

/** Plusieurs réponses possibles, un appui par réponse. */
function Choix<T extends string>(props: {
  choix: readonly T[];
  noms: Record<T, string>;
  valeur: readonly T[];
  onChange: (v: T[]) => void;
}) {
  return props.choix.map((c) => (
    <Puce key={c} active={props.valeur.includes(c)} onClick={() => props.onChange(basculer(props.valeur, c))}>
      {props.noms[c]}
    </Puce>
  ));
}

function FacteursDeLaVeille(props: {
  facteurs: Facteurs;
  reglages: Reglages;
  cafeHabituel: string;
  sportHabituel: string;
  erreurDe: (champ: string) => string | undefined;
  onChange: (modifs: Partial<Facteurs>) => void;
}) {
  const { facteurs: f, onChange, erreurDe } = props;
  const ouiNon = (v: string | null) => (v === null ? null : v !== 'aucun');
  const heureSi = (v: boolean | null, habituelle: string) => (v === null ? null : v ? habituelle : 'aucun');
  return (
    <details className="carte">
      <summary>Ma journée d'hier (facultatif)</summary>
      <p className="discret intro">Tes réponses servent à comparer tes nuits, dans Mes stats.</p>
      <OuiNon titre={QUESTIONS_FACTEURS.cafe} valeur={ouiNon(f.dernierCafe)} onChange={(v) => onChange({ dernierCafe: heureSi(v, props.cafeHabituel) })}>
        <LigneHeure titre="Le dernier, à quelle heure ?" valeur={f.dernierCafe ?? ''} onChange={(h) => onChange({ dernierCafe: h })} erreur={erreurDe('dernierCafe')} />
      </OuiNon>
      <OuiNon titre={QUESTIONS_FACTEURS.alcool} valeur={f.alcool} onChange={(alcool) => onChange({ alcool })} />
      <OuiNon titre={QUESTIONS_FACTEURS.sport} valeur={ouiNon(f.sport)} onChange={(v) => onChange({ sport: heureSi(v, props.sportHabituel) })}>
        <LigneHeure titre="À quelle heure ?" valeur={f.sport ?? ''} onChange={(h) => onChange({ sport: h })} erreur={erreurDe('sport')} />
      </OuiNon>
      <ChoixNombre
        id="siesteMinutes"
        titre={QUESTIONS_FACTEURS.sieste}
        unite="minutes"
        valeurs={[0, 10, 20, 30, 60, 90]}
        valeur={f.siesteMinutes}
        onChange={(siesteMinutes) => onChange({ siesteMinutes })}
        erreur={erreurDe('siesteMinutes')}
      />
      {props.reglages.facteursPersonnalises
        .filter((p) => p.actif)
        .map((p) => (
          <OuiNon
            key={p.id}
            titre={p.nom}
            valeur={f.personnalises[p.id] ?? null}
            onChange={(v) => {
              const { [p.id]: _retire, ...autres } = f.personnalises;
              onChange({ personnalises: v === null ? autres : { ...autres, [p.id]: v } });
            }}
          />
        ))}
      <OuiNon
        titre={QUESTIONS_FACTEURS.inhabituel}
        aide="Malade, en voyage, dans un autre lit… Elle ne comptera pas dans les comparaisons."
        valeur={f.inhabituel}
        onChange={(inhabituel) => onChange({ inhabituel })}
      />
    </details>
  );
}

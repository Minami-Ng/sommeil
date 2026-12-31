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
import { t } from '../textes';
import { ChoixNombre, Groupe, LigneHeure, OuiNon, Puce } from './champs';

const MINUTES = [5, 10, 15, 20, 30, 45, 60, 90] as const;
const NOMBRE_REVEILS = [0, 1, 2, 3] as const;

// « Rien » en dernier : on lit d'abord les activités. Pas de sous-titres, pour répondre sans faire défiler.
const AVANT_LE_LIT: readonly AvantLit[] = [...AVANT_LIT.filter((a) => a !== 'rien'), 'rien'];
const DANS_LE_LIT: readonly AuLit[] = [...AU_LIT.filter((a) => a !== 'rien'), 'rien'];
/** « rien » = « Debout tout de suite » : pour qui se lève sans traîner, même si les heures laissent quelques minutes. */
const AU_REVEIL: readonly ApresReveil[] = [...ACTIVITES_DU_MATIN, ...MAL_A_SE_LEVER, 'autre', 'rien'];

/** Visibles tout de suite. Les autres sont derrière « Plus ». */
const COURANTES: ReadonlySet<string> = new Set(['videos', 'reseaux', 'jeux', 'creation', 'lecture', 'rien']);
const COURANTES_AU_REVEIL: ReadonlySet<string> = new Set(['videos', 'reseaux', ...MAL_A_SE_LEVER]);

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
    if (essaye && manquants.includes(champ as ChampManquant)) return t.nuit.manquants[champ as ChampManquant];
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
      <section className="carte">
        {!b.pasDormi && (
          <>
            <h2>{t.nuit.verifieHeures}</h2>
            <LigneHeure titre={t.nuit.auLit} aide={t.nuit.auLitAide} valeur={b.heures.miseAuLit} onChange={heure('miseAuLit')} erreur={erreurDe('miseAuLit')} />
            <LigneHeure titre={t.nuit.lumiereEteinte} aide={t.nuit.lumiereEteinteAide} valeur={b.heures.essaiDormir} onChange={heure('essaiDormir')} erreur={erreurDe('essaiDormir')} />
            <LigneHeure titre={t.nuit.reveil} aide={t.nuit.reveilAide} valeur={b.heures.reveilFinal} onChange={heure('reveilFinal')} erreur={erreurDe('reveilFinal')} />
            <LigneHeure titre={t.nuit.debout} valeur={b.heures.sortieDuLit} onChange={heure('sortieDuLit')} erreur={erreurDe('sortieDuLit')} />
          </>
        )}
        <button
          type="button"
          className={b.pasDormi ? 'puce' : 'lien serre'}
          aria-pressed={b.pasDormi}
          onClick={() => changer({ pasDormi: !b.pasDormi })}
        >
          {t.nuit.pasDormi}
        </button>
      </section>

      {!b.pasDormi && (
        <section className="carte">
          <ChoixNombre
            id="minutesEndormissement"
            titre={t.nuit.endormissement}
            unite={t.nuit.minutes}
            valeurs={MINUTES}
            valeur={b.minutesEndormissement}
            onChange={(n) => changer({ minutesEndormissement: n })}
            erreur={erreurDe('minutesEndormissement')}
          />
          <ChoixNombre
            id="nombreReveils"
            titre={t.nuit.nombreReveils}
            unite={t.nuit.reveils}
            valeurs={NOMBRE_REVEILS}
            valeur={b.nombreReveils}
            onChange={(n) => changer({ nombreReveils: n })}
            erreur={erreurDe('nombreReveils')}
          />
          {b.nombreReveils !== null && b.nombreReveils > 0 && (
            <ChoixNombre
              id="minutesReveils"
              titre={t.nuit.minutesReveils}
              unite={t.nuit.minutes}
              valeurs={MINUTES}
              valeur={b.minutesReveils}
              onChange={(n) => changer({ minutesReveils: n })}
              erreur={erreurDe('minutesReveils')}
            />
          )}
        </section>
      )}

      <section className="carte">
        <div className="entete">
          <h2>{t.nuit.hierSoir}</h2>
          <span className="discret">{t.nuit.plusieursChoix}</span>
        </div>
        <Groupe titre={b.pasDormi ? t.nuit.avantLitSansDormir : t.nuit.avantLit} erreur={erreurDe('avantLit')}>
          <Choix choix={AVANT_LE_LIT} courantes={COURANTES} noms={t.reponses.avantLit} valeur={b.avantLit} onChange={(avantLit) => changer({ avantLit })} />
        </Groupe>
        {!b.pasDormi && sansDormir.soir && (
          <Groupe titre={t.nuit.avantDEteindre} erreur={erreurDe('auLit')}>
            <Choix choix={DANS_LE_LIT} courantes={COURANTES} noms={t.reponses.auLit} valeur={b.auLit} onChange={(auLit) => changer({ auLit })} />
          </Groupe>
        )}
        <Groupe titre={t.nuit.momentDeDormir} erreur={erreurDe('etats')}>
          {ETATS.map((e) => (
            <Puce key={e} active={b.etats.includes(e)} onClick={() => changer({ etats: basculerEtat(b.etats, e) })}>
              {t.reponses.etats[e]}
            </Puce>
          ))}
        </Groupe>
        {!b.pasDormi && (
          <OuiNon
            titre={t.nuit.plusTard}
            valeur={b.plusTard}
            onChange={(plusTard) => changer({ plusTard })}
          />
        )}
      </section>

      <section className="carte">
        <h2>{t.nuit.ceMatin}</h2>
        {!b.pasDormi && sansDormir.matin && (
          <Groupe titre={t.nuit.apresReveil} erreur={erreurDe('apresReveil')}>
            <Choix
              choix={AU_REVEIL}
              courantes={COURANTES_AU_REVEIL}
              noms={t.reponses.apresReveil}
              valeur={b.apresReveil}
              onChange={(apresReveil) => changer({ apresReveil })}
            />
          </Groupe>
        )}
        <OuiNon
          titre={t.nuit.obligation}
          aide={t.nuit.obligationAide}
          valeur={b.obligation}
          onChange={(obligation) => changer({ obligation })}
        />
        <Groupe titre={t.nuit.qualite} classe="echelle" erreur={erreurDe('qualite')}>
          {t.reponses.qualites.map((nom, i) => (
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

      <textarea
        className="ma-note"
        rows={1}
        aria-label={t.nuit.noteLue}
        placeholder={t.nuit.note}
        value={b.note}
        onChange={(e) => changer({ note: e.target.value })}
      />

      <div className="valider">
        {essaye && manquants.length > 0 && <p className="erreur">{t.nuit.manqueUneReponse}</p>}
        {bloque && <p className="erreur">{problemes[0]!.message}</p>}
        {aVerifier && !bloque && <p className="attention">{aVerifier.message}</p>}
        {echec && <p className="erreur">{t.nuit.pasEnregistree}</p>}
        <div className="cote-a-cote">
          {nuit && (
            <button type="button" onClick={quitter}>
              {t.commun.annuler}
            </button>
          )}
          <button type="submit" className="principal">
            {aVerifier && !bloque ? t.nuit.enregistrerQuandMeme : nuit ? t.nuit.enregistrer : t.nuit.enregistrerMaNuit}
          </button>
        </div>
      </div>
    </form>
  );
}

/** Plusieurs réponses possibles, un appui par réponse. Une réponse choisie reste toujours visible. */
function Choix<T extends string>(props: {
  choix: readonly T[];
  courantes: ReadonlySet<string>;
  noms: Record<T, string>;
  valeur: readonly T[];
  onChange: (v: T[]) => void;
}) {
  const { choix, courantes, valeur } = props;
  const [tout, setTout] = useState(false);
  const puce = (c: T) => (
    <Puce key={c} active={valeur.includes(c)} onClick={() => props.onChange(basculer(valeur, c))}>
      {props.noms[c]}
    </Puce>
  );
  return (
    <>
      {choix.filter((c) => c !== 'rien' && (tout || courantes.has(c) || valeur.includes(c))).map(puce)}
      {/* Avant « Rien », pour ne pas répondre « Rien » faute d'avoir vu la suite. */}
      {!tout && (
        <button type="button" className="puce plus" aria-expanded={false} onClick={() => setTout(true)}>
          {t.commun.plus}
        </button>
      )}
      {choix.filter((c) => c === 'rien').map(puce)}
    </>
  );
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
      <summary>{t.nuit.journee}</summary>
      <OuiNon titre={t.nuit.cafe} valeur={ouiNon(f.dernierCafe)} onChange={(v) => onChange({ dernierCafe: heureSi(v, props.cafeHabituel) })}>
        <LigneHeure titre={t.nuit.cafeHeure} valeur={f.dernierCafe ?? ''} onChange={(h) => onChange({ dernierCafe: h })} erreur={erreurDe('dernierCafe')} />
      </OuiNon>
      <OuiNon titre={t.nuit.alcool} valeur={f.alcool} onChange={(alcool) => onChange({ alcool })} />
      <OuiNon titre={t.nuit.sport} valeur={ouiNon(f.sport)} onChange={(v) => onChange({ sport: heureSi(v, props.sportHabituel) })}>
        <LigneHeure titre={t.nuit.sportHeure} valeur={f.sport ?? ''} onChange={(h) => onChange({ sport: h })} erreur={erreurDe('sport')} />
      </OuiNon>
      <ChoixNombre
        id="siesteMinutes"
        titre={t.nuit.sieste}
        unite={t.nuit.minutes}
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
        titre={t.nuit.inhabituel}
        aide={t.nuit.inhabituelAide}
        valeur={f.inhabituel}
        onChange={(inhabituel) => onChange({ inhabituel })}
      />
    </details>
  );
}

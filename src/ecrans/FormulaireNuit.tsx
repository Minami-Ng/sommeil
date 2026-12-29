import { useMemo, useState } from 'react';
import {
  basculerCause,
  brouillonDepuis,
  champsManquants,
  changerHeure,
  enNuit,
  nouveauBrouillon,
  type Brouillon,
  type ChampHeure,
  type ChampManquant,
} from '../domaine/brouillon';
import { heuresHabituelles } from '../domaine/habitudes';
import { CAUSES, type DateLocale, type Facteurs, type Nuit, type Reglages } from '../domaine/types';
import { estEnregistrable, verifierNuit } from '../domaine/verification';
import { base } from '../donnees/base';
import { ChoixNombre, Groupe, LigneHeure, OuiNon, Puce } from './champs';
import { NOMS_CAUSES, NOMS_FACTEURS } from './format';

const MINUTES = [5, 10, 15, 20, 30, 45, 60, 90] as const;
const NOMBRE_REVEILS = [0, 1, 2, 3, 4, 5] as const;

const MANQUANTS: Record<ChampManquant, string> = {
  minutesEndormissement: 'Indique une estimation, même approximative.',
  nombreReveils: 'Indique le nombre de réveils, 0 si aucun.',
  minutesReveils: 'Indique une estimation de leur durée totale.',
};

interface Props {
  date: DateLocale;
  aujourdhui: DateLocale;
  nuit: Nuit | undefined;
  nuits: readonly Nuit[];
  reglages: Reglages;
  termine: () => void;
}

export function FormulaireNuit({ date, aujourdhui, nuit, nuits, reglages, termine }: Props) {
  const habitudes = useMemo(() => heuresHabituelles(nuits, date), [nuits, date]);
  const [b, setB] = useState<Brouillon>(() =>
    nuit ? brouillonDepuis(nuit, habitudes) : nouveauBrouillon(habitudes),
  );
  const [essaye, setEssaye] = useState(false);
  const [echec, setEchec] = useState(false);

  const changer = (modifs: Partial<Brouillon>) => setB((avant) => ({ ...avant, ...modifs }));
  const heure = (champ: ChampHeure) => (h: string) => setB((avant) => changerHeure(avant, champ, h));

  // Une nuit corrigée garde le fuseau dans lequel elle a été dormie.
  const fuseau = nuit?.fuseau ?? Intl.DateTimeFormat().resolvedOptions().timeZone;
  const manquants = champsManquants(b);
  const resultat = enNuit(b, date, fuseau);
  const problemes = resultat ? verifierNuit(resultat, aujourdhui) : [];
  const erreurDe = (champ: string): string | undefined => {
    if (essaye && manquants.includes(champ as ChampManquant)) return MANQUANTS[champ as ChampManquant];
    return problemes.find((p) => p.champ === champ && p.gravite === 'erreur')?.message;
  };
  const aVerifier = problemes.find((p) => p.gravite === 'a-verifier');
  const bloque = !estEnregistrable(problemes);

  const enregistrer = async () => {
    setEssaye(true);
    if (!resultat) {
      document.getElementById(manquants[0]!)?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      return;
    }
    if (bloque) return;
    try {
      await base.nuits.put(resultat);
      termine();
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
            <LigneHeure titre="Mise au lit" aide="Même avec le téléphone" valeur={b.heures.miseAuLit} onChange={heure('miseAuLit')} erreur={erreurDe('miseAuLit')} />
            <LigneHeure titre="Extinction des feux" aide="Quand tu as voulu dormir" valeur={b.heures.essaiDormir} onChange={heure('essaiDormir')} erreur={erreurDe('essaiDormir')} />
            <LigneHeure titre="Réveil final" valeur={b.heures.reveilFinal} onChange={heure('reveilFinal')} erreur={erreurDe('reveilFinal')} />
            <LigneHeure titre="Sortie du lit" valeur={b.heures.sortieDuLit} onChange={heure('sortieDuLit')} erreur={erreurDe('sortieDuLit')} />
          </section>
          <section className="carte">
            <ChoixNombre
              id="minutesEndormissement"
              titre="Minutes pour m'endormir (estimation)"
              unite="minutes"
              valeurs={MINUTES}
              valeur={b.minutesEndormissement}
              onChange={(n) => changer({ minutesEndormissement: n })}
              erreur={erreurDe('minutesEndormissement')}
            />
            <ChoixNombre
              id="nombreReveils"
              titre="Réveils pendant la nuit"
              unite="réveils"
              valeurs={NOMBRE_REVEILS}
              valeur={b.nombreReveils}
              onChange={(n) => changer({ nombreReveils: n })}
              erreur={erreurDe('nombreReveils')}
            />
            {b.nombreReveils !== null && b.nombreReveils > 0 && (
              <ChoixNombre
                id="minutesReveils"
                titre="Durée totale de ces réveils, en minutes"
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
        <Groupe titre="Qu'est-ce qui a retardé ton sommeil ?" erreur={erreurDe('causes')}>
          {CAUSES.map((c) => (
            <Puce key={c} active={b.causes.includes(c)} onClick={() => changer({ causes: basculerCause(b.causes, c) })}>
              {NOMS_CAUSES[c]}
            </Puce>
          ))}
        </Groupe>
        <Groupe titre="Qualité ressentie, de 1 à 5 (très bonne)" erreur={erreurDe('qualite')}>
          {[1, 2, 3, 4, 5].map((q) => (
            <Puce key={q} active={b.qualite === q} label={`${q} sur 5`} onClick={() => changer({ qualite: b.qualite === q ? null : q })}>
              {q}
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
          <span>Note (facultatif)</span>
          <textarea rows={2} value={b.note} onChange={(e) => changer({ note: e.target.value })} />
        </label>
      </section>

      <div className="valider">
        {essaye && manquants.length > 0 && <p className="erreur">Il manque une réponse plus haut.</p>}
        {bloque && <p className="erreur">{problemes[0]!.message}</p>}
        {aVerifier && !bloque && <p className="attention">{aVerifier.message}</p>}
        {echec && <p className="erreur">L'enregistrement a échoué. Rien n'est perdu à l'écran : réessaie.</p>}
        <button type="submit" className="principal">
          {aVerifier && !bloque ? 'Oui, enregistrer' : 'Enregistrer'}
        </button>
      </div>
    </form>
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
      <summary>Facteurs de la veille (facultatif)</summary>
      <OuiNon titre={NOMS_FACTEURS.cafe} valeur={ouiNon(f.dernierCafe)} onChange={(v) => onChange({ dernierCafe: heureSi(v, props.cafeHabituel) })}>
        <LigneHeure titre="Le dernier à" valeur={f.dernierCafe ?? ''} onChange={(h) => onChange({ dernierCafe: h })} erreur={erreurDe('dernierCafe')} />
      </OuiNon>
      <OuiNon titre={NOMS_FACTEURS.alcool} valeur={f.alcool} onChange={(alcool) => onChange({ alcool })} />
      <OuiNon titre={NOMS_FACTEURS.sport} valeur={ouiNon(f.sport)} onChange={(v) => onChange({ sport: heureSi(v, props.sportHabituel) })}>
        <LigneHeure titre="À" valeur={f.sport ?? ''} onChange={(h) => onChange({ sport: h })} erreur={erreurDe('sport')} />
      </OuiNon>
      <OuiNon
        titre={NOMS_FACTEURS.ecran}
        valeur={f.ecranDerniereHeure}
        onChange={(ecranDerniereHeure) => onChange({ ecranDerniereHeure })}
      />
      <ChoixNombre
        id="siesteMinutes"
        titre={`${NOMS_FACTEURS.sieste}, en minutes (0 = pas de sieste)`}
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
    </details>
  );
}

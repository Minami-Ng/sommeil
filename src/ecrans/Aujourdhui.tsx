import { estDormie, tempsDeSommeil } from '../domaine/calculs';
import { CONSEILS, type IdConseil } from '../domaine/conseils';
import { raisonsDeConsulter } from '../domaine/consulter';
import { NUITS_PROCHES_REQUISES } from '../domaine/plan';
import { actionDuSoir, cocher, heuresRoutine, type HeuresRoutine, type PlanDuSoir } from '../domaine/soir';
import type { DateLocale, Nuit } from '../domaine/types';
import { changerReglages } from '../donnees/base';
import type { Contenu } from '../donnees/sauvegarde';
import { ListeDeSources } from './champs';
import { Loir } from './Loir';
import { dateDuJour, duree, heure, nuitsNotees } from './format';

interface Props extends Contenu {
  jour: DateLocale;
  plan: PlanDuSoir;
  estLaNuit: boolean;
  saisir: () => void;
  ouvrirReglages: () => void;
  ouvrirEcranDeNuit: () => void;
}

type Pret = Extract<PlanDuSoir, { etat: 'pret' }>;

export function Aujourdhui(props: Props) {
  const { nuits, reglages, jour, plan, estLaNuit, saisir, ouvrirReglages, ouvrirEcranDeNuit } = props;
  const routine = plan.etat === 'pret' ? heuresRoutine(plan.cible.coucher, reglages.routine) : null;
  const attendre = plan.etat === 'pret' && plan.decision?.attendreSomnolence === true;
  const boutonDeNuit = (
    <button type="button" className="bouton-nuit" onClick={ouvrirEcranDeNuit}>
      Je n'arrive pas à dormir
    </button>
  );

  return (
    <>
      <header className="avec-loir">
        <h1>{dateDuJour(jour)}</h1>
        <Loir />
      </header>
      {/* La nuit, ce bouton passe en premier : il doit se trouver sans chercher. */}
      {estLaNuit && boutonDeNuit}
      <DerniereNuit nuit={nuits.find((n) => n.dateReveil === jour)} saisir={saisir} />

      <section className="carte">
        <h2>Ce soir</h2>
        <Action id={actionDuSoir(nuits, plan, jour)} plan={plan} routine={routine} />
        {plan.etat === 'sans-objectif' && (
          <>
            <p className="discret">Pour calculer ton coucher conseillé, il manque l'heure de lever que tu vises.</p>
            <button type="button" className="principal" onClick={ouvrirReglages}>
              Choisir mon objectif
            </button>
          </>
        )}
        {plan.etat === 'trop-peu-de-nuits' && (
          <p className="discret">
            {plan.nuitsManquantes > 1 ? `Encore ${plan.nuitsManquantes} nuits à noter` : 'Encore une nuit à noter'} pour
            calculer un coucher conseillé à partir de tes horaires réels.
          </p>
        )}
        {plan.etat === 'pret' && <Cible plan={plan} jour={jour} leverSouhaite={reglages.objectif!.leverSouhaite} />}
      </section>

      <section className="carte">
        <h2>Routine</h2>
        {routine && (
          <ol className="routine">
            <li>
              <b>{heure(routine.finActivites)}</b> Fin des activités
            </li>
            <li>
              <b>{heure(routine.preparation)}</b> Préparation
            </li>
            <li>
              <b>{heure(routine.lit)}</b> {attendre ? 'Au lit, si tu as sommeil' : 'Au lit, lumière éteinte'}
            </li>
          </ol>
        )}
        <Cases cases={reglages.casesDuSoir} faites={reglages.casesFaites} jour={jour} />
        {routine && <AideAlarme heureAlarme={heure(routine.finActivites)} />}
      </section>

      <Consulter raisons={raisonsDeConsulter(nuits, reglages.signes, jour)} />
      {!estLaNuit && boutonDeNuit}
    </>
  );
}

function DerniereNuit({ nuit, saisir }: { nuit: Nuit | undefined; saisir: () => void }) {
  return (
    <section className="carte">
      <h2>Dernière nuit</h2>
      {!nuit && (
        <>
          <p>Comment as-tu dormi ?</p>
          <button type="button" className="principal" onClick={saisir}>
            Saisir ma nuit
          </button>
        </>
      )}
      {nuit && (
        <p>
          <span className="grand accueil">{estDormie(nuit) ? duree(tempsDeSommeil(nuit)) : '0 h'}</span> de sommeil
        </p>
      )}
    </section>
  );
}

function Action({ id, plan, routine }: { id: IdConseil; plan: PlanDuSoir; routine: HeuresRoutine | null }) {
  return (
    <div>
      <p className="action">{texteAction(id, plan, routine)}</p>
      <details className="pourquoi">
        <summary>Pourquoi ?</summary>
        <p>{CONSEILS[id].pourquoi}</p>
        <ListeDeSources sources={CONSEILS[id].sources} />
      </details>
    </div>
  );
}

function texteAction(id: IdConseil, plan: PlanDuSoir, routine: HeuresRoutine | null): string {
  switch (id) {
    case 'attendre-sommeil':
      return 'Va au lit seulement quand le sommeil arrive.';
    case 'telephone-hors-du-lit':
      return 'Laisse ton téléphone hors du lit.';
    case 'fin-des-activites':
      return `Arrête jeux, retouche et téléphone à ${heure(routine!.finActivites)}.`;
    case 'heure-du-coucher':
      return `Éteins la lumière avant ${heure(routine!.lit)}.`;
    default:
      return plan.etat === 'pret'
        ? `Règle ton réveil à ${heure(plan.cible.lever)}.`
        : 'Règle ton réveil à la même heure que ce matin.';
  }
}

function Cible({ plan, jour, leverSouhaite }: { plan: Pret; jour: DateLocale; leverSouhaite: string }) {
  const { cible, leverPropose, leverAccepte } = plan;
  const repondre = (accepte: boolean) => void changerReglages({ reponseLever: { jour, accepte } });
  return (
    <>
      <dl className="cible">
        <div>
          <dt>Coucher conseillé</dt>
          <dd>{heure(cible.coucher)}</dd>
        </div>
        <div>
          <dt>Lever cible</dt>
          <dd>{heure(cible.lever)}</dd>
        </div>
      </dl>
      <p className="discret">
        {expliquer(plan)}
        {cible.lever !== leverSouhaite && ` Lever visé à terme : ${heure(leverSouhaite)}.`}
      </p>
      {leverPropose && (
        <div className="confirmation">
          <p>Ton coucher a suivi. Avancer le lever à {heure(leverPropose)} dès demain ?</p>
          <button type="button" className="principal" onClick={() => repondre(true)}>
            Avancer à {heure(leverPropose)}
          </button>
          <button type="button" onClick={() => repondre(false)}>
            Garder {heure(cible.lever)}
          </button>
        </div>
      )}
      {leverAccepte && (
        <button type="button" className="lien" onClick={() => void changerReglages({ reponseLever: null })}>
          Annuler le nouveau lever
        </button>
      )}
    </>
  );
}

/** Dit en une phrase d'où vient la cible, avec les chiffres qui ont servi. */
function expliquer({ decision }: Pret): string {
  if (!decision) return 'Point de départ : tes horaires réels des 7 derniers jours.';
  const { bilan, raison } = decision;
  const moyen = bilan.coucherMoyen && heure(bilan.coucherMoyen);
  switch (raison) {
    case 'coucher-avance':
      return `Un peu plus tôt que ton coucher moyen des 7 derniers jours (${moyen}).`;
    case 'endormissement-long':
      return `Tu mets en moyenne ${duree(bilan.endormissementMoyen!)} à t'endormir : la cible n'avance pas pour l'instant.`;
    case 'palier-en-cours':
      return "La cible reste la même pendant 7 nuits, le temps de s'y habituer.";
    case 'cible-pas-tenue':
      return `${nuitsNotees(bilan.nuitsProches)} sur ${bilan.nuitsDormies} ${bilan.nuitsProches > 1 ? 'proches' : 'proche'} de la cible. Elle avancera à partir de ${NUITS_PROCHES_REQUISES}.`;
    case 'coucher-moyen-trop-tard':
      return `Coucher moyen des 7 derniers jours : ${moyen}. La cible t'attend, elle n'avance pas.`;
    case 'limite-atteinte':
      return "Ce coucher laisse assez de temps pour la durée visée : la cible n'a pas besoin d'avancer.";
    case 'pas-assez-de-nuits':
      return 'Moins de 4 nuits notées sur 7 jours : la cible ne change pas.';
  }
}

function Cases(props: { cases: string[]; faites: { jour: DateLocale; cases: string[] } | null; jour: DateLocale }) {
  const { cases, faites, jour } = props;
  const cochees = faites?.jour === jour ? faites.cases : [];
  return (
    <>
      {cases.map((nom) => (
        <label className="case" key={nom}>
          <input
            type="checkbox"
            checked={cochees.includes(nom)}
            onChange={(e) => {
              const coche = e.target.checked;
              void changerReglages((r) => ({ casesFaites: cocher(r.casesFaites, jour, nom, coche) }));
            }}
          />
          {nom}
        </label>
      ))}
    </>
  );
}

function AideAlarme({ heureAlarme }: { heureAlarme: string }) {
  return (
    <details className="pourquoi">
      <summary>Être prévenu par une alarme</summary>
      <p>L'app n'envoie pas de notification. L'iPhone peut sonner à sa place :</p>
      <ol>
        <li>Ouvre l'app Horloge, puis Alarmes.</li>
        <li>Touche + et choisis {heureAlarme}.</li>
        <li>Dans Récurrence, coche tous les jours.</li>
        <li>Dans Description, écris «&nbsp;Fin des activités&nbsp;», puis valide.</li>
      </ol>
      <p>Pense à la modifier quand ton coucher conseillé change.</p>
    </details>
  );
}

function Consulter({ raisons }: { raisons: IdConseil[] }) {
  if (raisons.length === 0) return null;
  return (
    <section className="carte">
      <h2>À voir avec un médecin</h2>
      {raisons.map((id) => (
        <div key={id}>
          <p>{CONSEILS[id].pourquoi}</p>
          <ListeDeSources sources={CONSEILS[id].sources} />
        </div>
      ))}
      <p className="discret">Ceci n'est pas un diagnostic.</p>
    </section>
  );
}

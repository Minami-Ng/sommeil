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
      {nuits.length === 0 ? (
        <Bienvenue saisir={saisir} />
      ) : (
        <DerniereNuit nuit={nuits.find((n) => n.dateReveil === jour)} saisir={saisir} />
      )}

      <section className="carte">
        <h2>Ce soir</h2>
        <Action id={actionDuSoir(nuits, plan, jour)} plan={plan} routine={routine} />
        {plan.etat === 'sans-objectif' && (
          <>
            <p className="discret">À quelle heure veux-tu te lever ? L'app calcule ensuite quand te coucher.</p>
            <button type="button" className="principal" onClick={ouvrirReglages}>
              Choisir mon heure de lever
            </button>
          </>
        )}
        {plan.etat === 'trop-peu-de-nuits' && (
          <p className="discret">
            Note encore {nuitsNotees(plan.nuitsManquantes)} pour savoir à quelle heure te coucher.
          </p>
        )}
        {plan.etat === 'pret' && <Cible plan={plan} jour={jour} leverSouhaite={reglages.objectif!.leverSouhaite} />}
      </section>

      <section className="carte">
        <h2>Avant de dormir</h2>
        {routine && (
          <ol className="routine">
            <li>
              <b>{heure(routine.finActivites)}</b> Fin des jeux et des écrans
            </li>
            <li>
              <b>{heure(routine.preparation)}</b> Dents, pyjama, réveil réglé
            </li>
            <li>
              <b>{heure(routine.lit)}</b> {attendre ? 'Au lit, si tu as sommeil' : 'Au lit, lumière éteinte'}
            </li>
          </ol>
        )}
        {reglages.casesDuSoir.length > 0 && (
          <div>
            <h3>Ma liste du soir</h3>
            <p className="discret">Coche ce qui est fait. La liste repart de zéro chaque soir.</p>
          </div>
        )}
        <Cases cases={reglages.casesDuSoir} faites={reglages.casesFaites} jour={jour} />
        {routine && <AideAlarme heureAlarme={heure(routine.finActivites)} />}
      </section>

      <Consulter raisons={raisonsDeConsulter(nuits, reglages.signes, jour)} />
      {!estLaNuit && boutonDeNuit}
    </>
  );
}

/** Vue seulement avant la toute première nuit. */
function Bienvenue({ saisir }: { saisir: () => void }) {
  return (
    <section className="carte">
      <h2>Bienvenue !</h2>
      <ol className="etapes">
        <li>
          <b>Le matin</b>, note ta nuit. Ça prend moins d'une minute.
        </li>
        <li>
          <b>Le soir</b>, regarde à quelle heure te coucher.
        </li>
        <li>
          <b>Au fil des semaines</b>, vois quand tu dors bien et quand tu dors mal.
        </li>
      </ol>
      <button type="button" className="principal" onClick={saisir}>
        Noter ma première nuit
      </button>
    </section>
  );
}

function DerniereNuit({ nuit, saisir }: { nuit: Nuit | undefined; saisir: () => void }) {
  return (
    <section className="carte">
      <h2>La nuit dernière</h2>
      {!nuit && (
        <>
          <p>Comment as-tu dormi ?</p>
          <button type="button" className="principal" onClick={saisir}>
            Noter ma nuit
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
      return 'Va au lit seulement quand tu as sommeil.';
    case 'telephone-hors-du-lit':
      return 'Pose ton téléphone loin du lit.';
    case 'fin-des-activites':
      return `Éteins tes jeux et tes écrans à ${heure(routine!.finActivites)}.`;
    case 'heure-du-coucher':
      return `Éteins la lumière avant ${heure(routine!.lit)}.`;
    default:
      return plan.etat === 'pret'
        ? `Mets ton réveil à ${heure(plan.cible.lever)}.`
        : 'Mets ton réveil à la même heure que ce matin.';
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
          <dt>Lever conseillé</dt>
          <dd>{heure(cible.lever)}</dd>
        </div>
      </dl>
      <p className="discret">
        {expliquer(plan)}
        {cible.lever !== leverSouhaite && ` Ton but : te lever à ${heure(leverSouhaite)}.`}
      </p>
      {leverPropose && (
        <div className="confirmation">
          <p>Tu te couches plus tôt. Et si tu te levais à {heure(leverPropose)} dès demain ?</p>
          <button type="button" className="principal" onClick={() => repondre(true)}>
            Oui, à {heure(leverPropose)}
          </button>
          <button type="button" onClick={() => repondre(false)}>
            Non, garder {heure(cible.lever)}
          </button>
        </div>
      )}
      {leverAccepte && (
        <button type="button" className="lien" onClick={() => void changerReglages({ reponseLever: null })}>
          Revenir à l'heure d'avant
        </button>
      )}
    </>
  );
}

/** Dit en une phrase d'où vient la cible, avec les chiffres qui ont servi. */
function expliquer({ decision }: Pret): string {
  if (!decision) return 'Pour commencer, on part de tes heures de ces 7 derniers jours.';
  const { bilan, raison } = decision;
  const moyen = bilan.coucherMoyen && heure(bilan.coucherMoyen);
  switch (raison) {
    case 'coucher-avance':
      return `C'est un peu plus tôt que d'habitude : ${moyen} en moyenne ces 7 derniers jours.`;
    case 'endormissement-long':
      return `Tu mets environ ${duree(bilan.endormissementMoyen!)} à t'endormir. On n'avance pas l'heure du coucher pour l'instant.`;
    case 'palier-en-cours':
      return "On garde la même heure pendant 7 nuits, le temps de t'y habituer.";
    case 'cible-pas-tenue':
      return `Ces 7 derniers jours, ${nuitsNotees(bilan.nuitsProches)} sur ${bilan.nuitsDormies} ${bilan.nuitsProches > 1 ? 'étaient proches' : 'était proche'} de cette heure. À partir de ${NUITS_PROCHES_REQUISES}, on avancera un peu.`;
    case 'coucher-moyen-trop-tard':
      return `En moyenne, tu te couches à ${moyen}. On garde cette heure, le temps de t'en rapprocher.`;
    case 'limite-atteinte':
      return "À cette heure-là, tu as assez de temps pour dormir. Pas besoin d'avancer plus.";
    case 'pas-assez-de-nuits':
      return 'Il faut au moins 4 nuits notées sur 7 jours. En attendant, on garde la même heure.';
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
      <summary>Mettre une alarme pour y penser</summary>
      <p>L'app ne peut pas sonner, mais ton iPhone oui :</p>
      <ol>
        <li>Ouvre l'app Horloge, puis Alarmes.</li>
        <li>Touche + et choisis {heureAlarme}.</li>
        <li>Dans Récurrence, coche tous les jours.</li>
        <li>Dans Description, écris « J'éteins mes écrans », puis valide.</li>
      </ol>
      <p>Quand ton coucher conseillé change, change aussi l'alarme.</p>
    </details>
  );
}

function Consulter({ raisons }: { raisons: IdConseil[] }) {
  if (raisons.length === 0) return null;
  return (
    <section className="carte">
      <h2>Parles-en à un médecin</h2>
      {raisons.map((id) => (
        <div key={id}>
          <p>{CONSEILS[id].pourquoi}</p>
          <ListeDeSources sources={CONSEILS[id].sources} />
        </div>
      ))}
      <p className="discret">Cette app ne remplace pas un médecin : elle ne peut pas dire ce que tu as.</p>
    </section>
  );
}

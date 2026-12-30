import { estDormie, tempsDeSommeil } from '../domaine/calculs';
import { CONSEILS, type IdConseil } from '../domaine/conseils';
import { raisonsDeConsulter } from '../domaine/consulter';
import { NUITS_PROCHES_REQUISES, PAS } from '../domaine/plan';
import { conseilDuSoir, heureSansEcran, type PlanDuSoir } from '../domaine/soir';
import type { DateLocale, Heure } from '../domaine/types';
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

/** Une information n'apparaît qu'une fois, et tout tient sur un écran. */
export function Aujourdhui(props: Props) {
  const { nuits, reglages, jour, plan, estLaNuit, saisir, ouvrirReglages, ouvrirEcranDeNuit } = props;
  const nuit = nuits.find((n) => n.dateReveil === jour);
  return (
    <>
      <header className="avec-loir">
        <div>
          <h1>{dateDuJour(jour)}</h1>
          {nuit && <p>{estDormie(nuit) ? <>Tu as dormi {duree(tempsDeSommeil(nuit))}</> : 'Nuit sans sommeil'}</p>}
        </div>
        <Loir />
      </header>
      {nuits.length === 0 ? (
        <Bienvenue saisir={saisir} />
      ) : (
        <>
          {/* La nuit seulement, et tout en haut : il doit se trouver sans chercher. */}
          {estLaNuit && (
            <button type="button" className="lien" onClick={ouvrirEcranDeNuit}>
              Je n'arrive pas à dormir
            </button>
          )}
          {!nuit && (
            <section className="carte">
              <h2>Comment as-tu dormi ?</h2>
              <button type="button" className="principal" onClick={saisir}>
                Noter ma nuit
              </button>
            </section>
          )}
          <section className="carte">
            <h2>Ce soir</h2>
            {plan.etat === 'sans-but' && (
              <>
                <p>À quelle heure veux-tu dormir ?</p>
                <button type="button" className={nuit ? 'principal' : ''} onClick={ouvrirReglages}>
                  Choisir mon heure
                </button>
              </>
            )}
            {plan.etat === 'trop-peu-de-nuits' && (
              <p>Note encore {nuitsNotees(plan.nuitsManquantes)} pour avoir ton heure de coucher.</p>
            )}
            {plan.etat === 'pret' && (
              <CeSoir
                plan={plan}
                conseil={conseilDuSoir(nuits, plan.decision?.attendreSomnolence === true, jour)}
                sansEcran={heureSansEcran(plan.cible.coucher, reglages.finDesEcrans)}
                but={reglages.coucherSouhaite!}
              />
            )}
          </section>
          <Consulter raisons={raisonsDeConsulter(nuits, reglages.signes, jour)} />
        </>
      )}
    </>
  );
}

/** Vue seulement avant la toute première nuit. */
function Bienvenue({ saisir }: { saisir: () => void }) {
  return (
    <section className="carte">
      <h2>Bienvenue !</h2>
      <p>Le matin, note ta nuit en moins d'une minute.</p>
      <p>Le soir, vois à quelle heure te coucher.</p>
      <button type="button" className="principal" onClick={saisir}>
        Noter ma première nuit
      </button>
    </section>
  );
}

/** Les autres conseils répéteraient les deux heures déjà affichées : ils restent dans « Pourquoi ? ». */
const CONSEILS_EN_PLUS: Partial<Record<IdConseil, string>> = {
  'attendre-sommeil': 'Va au lit seulement quand tu as sommeil.',
  'lever-regulier': 'Mets ton réveil à la même heure chaque jour.',
  'telephone-hors-du-lit': 'Pose ton téléphone loin du lit.',
};

function CeSoir({ plan, conseil, sansEcran, but }: { plan: Pret; conseil: IdConseil; sansEcran: Heure; but: Heure }) {
  const { coucher } = plan.cible;
  const enPlus = CONSEILS_EN_PLUS[conseil];
  return (
    <>
      <div>
        <p>Au lit, lumière éteinte</p>
        <p className="grand accueil soir">{heure(coucher)}</p>
      </div>
      <p>
        Écrans éteints à <b>{heure(sansEcran)}</b>
      </p>
      {enPlus && <p>{enPlus}</p>}
      <details className="pourquoi">
        <summary>Pourquoi ?</summary>
        <p>
          {expliquer(plan)}
          {coucher !== but && ` Ton but : ${heure(but)}, par étapes de ${PAS} min.`}
        </p>
        <p>{CONSEILS[conseil].pourquoi}</p>
        <ListeDeSources sources={CONSEILS[conseil].sources} />
      </details>
    </>
  );
}

/** Dit en une phrase d'où vient l'heure, avec les chiffres qui ont servi. */
function expliquer({ decision }: Pret): string {
  if (!decision) return 'On part de tes heures des 7 derniers jours.';
  const { bilan, raison } = decision;
  const moyen = bilan.coucherMoyen && heure(bilan.coucherMoyen);
  switch (raison) {
    case 'but-atteint':
      return "C'est l'heure que tu as choisie.";
    case 'coucher-avance':
      return `C'est un peu plus tôt que ta moyenne des 7 derniers jours : ${moyen}.`;
    case 'endormissement-long':
      return `Tu mets environ ${duree(bilan.endormissementMoyen!)} à t'endormir. On n'avance pas l'heure pour l'instant.`;
    case 'palier-en-cours':
      return "On garde la même heure pendant 7 nuits, le temps de t'y habituer.";
    case 'cible-pas-tenue':
      return `${nuitsNotees(bilan.nuitsProches)} sur ${bilan.nuitsDormies} ${bilan.nuitsProches > 1 ? 'étaient proches' : 'était proche'} de cette heure. À partir de ${NUITS_PROCHES_REQUISES}, on avancera un peu.`;
    case 'coucher-moyen-trop-tard':
      return `En moyenne, tu éteins à ${moyen}. On garde cette heure, le temps de t'en rapprocher.`;
    case 'pas-assez-de-nuits':
      return 'Il faut au moins 4 nuits notées sur 7 jours. En attendant, on garde la même heure.';
  }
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
      <p className="discret">Cette app ne remplace pas un médecin.</p>
    </section>
  );
}

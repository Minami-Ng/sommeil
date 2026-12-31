import { estDormie, tempsDeSommeil } from '../domaine/calculs';
import { CONSEILS, type IdConseil } from '../domaine/conseils';
import { raisonsDeConsulter } from '../domaine/consulter';
import { NUITS_PROCHES_REQUISES, PAS } from '../domaine/plan';
import { conseilDuSoir, heureSansEcran, type PlanDuSoir } from '../domaine/soir';
import type { DateLocale, Heure } from '../domaine/types';
import { palierDuNid, zuzuMaintenant } from '../domaine/zuzu';
import type { Contenu } from '../donnees/sauvegarde';
import { t } from '../textes';
import { ListeDeSources, Riche, Slogan } from './champs';
import { dateDuJour, duree, heure } from './format';
import { Nid } from './Nid';
import { Bulle, Zuzu } from './Zuzu';

interface Props extends Contenu {
  jour: DateLocale;
  heure: Heure;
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
  const attendreSomnolence = plan.etat === 'pret' && plan.decision?.attendreSomnolence === true;
  const zuzu = zuzuMaintenant({
    heure: props.heure,
    nuits,
    nuit,
    estLaNuit,
    soir: plan.etat === 'pret' ? { coucher: plan.cible.coucher, finDesEcrans: reglages.finDesEcrans, attendreSomnolence } : null,
  });
  const noter = (
    <button type="button" className="principal" onClick={saisir}>
      {t.aujourdhui.noter}
    </button>
  );
  return (
    <>
      <header>
        <p className="marque">{t.app.nom}</p>
        <h1>{dateDuJour(jour)}</h1>
        {nuit && <p>{estDormie(nuit) ? t.aujourdhui.dormi(duree(tempsDeSommeil(nuit))) : t.aujourdhui.sansSommeil}</p>}
      </header>
      <div className="scene">
        <Bulle parole={zuzu.parole} ecart={zuzu.ecart} pointe="bas" />
        <Nid palier={palierDuNid(nuits.length)}>
          <Zuzu humeur={zuzu.humeur} />
        </Nid>
        {/* Zuzu pose déjà la question : le bouton suffit. */}
        {zuzu.parole === 'oubli' && noter}
        {/* La nuit seulement, à la place de ses mots : il doit se trouver sans chercher. */}
        {estLaNuit && nuits.length > 0 && (
          <button type="button" className="lien" onClick={ouvrirEcranDeNuit}>
            {t.aujourdhui.pasDeSommeil}
          </button>
        )}
      </div>
      {nuits.length === 0 ? (
        <>
          <Bienvenue saisir={saisir} />
          <Slogan />
        </>
      ) : (
        <>
          {!nuit && zuzu.parole !== 'oubli' && (
            <section className="carte">
              <h2>{t.aujourdhui.commentDormi}</h2>
              {noter}
            </section>
          )}
          <section className="carte">
            <h2>{t.aujourdhui.ceSoir}</h2>
            {plan.etat === 'sans-but' && (
              <>
                <p>{t.aujourdhui.quelleHeure}</p>
                <button type="button" className={nuit ? 'principal' : ''} onClick={ouvrirReglages}>
                  {t.aujourdhui.choisirHeure}
                </button>
              </>
            )}
            {plan.etat === 'trop-peu-de-nuits' && (
              <p>{t.aujourdhui.encoreDesNuits(plan.nuitsManquantes)}</p>
            )}
            {plan.etat === 'pret' && (
              <CeSoir
                plan={plan}
                conseil={conseilDuSoir(nuits, attendreSomnolence, jour)}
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
      <h2>{t.aujourdhui.bienvenue}</h2>
      <p>{t.aujourdhui.bienvenueMatin}</p>
      <p>{t.aujourdhui.bienvenueSoir}</p>
      <button type="button" className="principal" onClick={saisir}>
        {t.aujourdhui.noterPremiere}
      </button>
    </section>
  );
}

function CeSoir({ plan, conseil, sansEcran, but }: { plan: Pret; conseil: IdConseil; sansEcran: Heure; but: Heure }) {
  const { coucher } = plan.cible;
  const enPlus = t.aujourdhui.conseilsEnPlus[conseil];
  return (
    <>
      <div>
        <p>{t.aujourdhui.coucher}</p>
        <p className="grand accueil soir">{heure(coucher)}</p>
      </div>
      <p>
        <Riche>{t.aujourdhui.ecransEteints(heure(sansEcran))}</Riche>
      </p>
      {enPlus && <p>{enPlus}</p>}
      <details className="pourquoi">
        <summary>{t.aujourdhui.pourquoi}</summary>
        <p>
          {expliquer(plan)}
          {coucher !== but && t.aujourdhui.parEtapes(heure(but), PAS)}
        </p>
        <p>{CONSEILS[conseil].pourquoi}</p>
        <ListeDeSources sources={CONSEILS[conseil].sources} />
      </details>
    </>
  );
}

/** Dit en une phrase d'où vient l'heure, avec les chiffres qui ont servi. */
function expliquer({ decision }: Pret): string {
  if (!decision) return t.plan.premierSoir;
  const { bilan, raison } = decision;
  const moyen = () => heure(bilan.coucherMoyen!);
  switch (raison) {
    case 'but-atteint':
      return t.plan.butAtteint;
    case 'coucher-avance':
      return t.plan.coucherAvance(moyen());
    case 'endormissement-long':
      return t.plan.endormissementLong(duree(bilan.endormissementMoyen!));
    case 'palier-en-cours':
      return t.plan.palierEnCours;
    case 'cible-pas-tenue':
      return t.plan.pasTenue(bilan.nuitsProches, bilan.nuitsDormies, NUITS_PROCHES_REQUISES);
    case 'coucher-moyen-trop-tard':
      return t.plan.tropTard(moyen());
    case 'pas-assez-de-nuits':
      return t.plan.pasAssezDeNuits;
  }
}

function Consulter({ raisons }: { raisons: IdConseil[] }) {
  if (raisons.length === 0) return null;
  return (
    <section className="carte">
      <h2>{t.aujourdhui.medecin}</h2>
      {raisons.map((id) => (
        <div key={id}>
          <p>{CONSEILS[id].pourquoi}</p>
          <ListeDeSources sources={CONSEILS[id].sources} />
        </div>
      ))}
      <p className="discret">{t.aujourdhui.pasUnMedecin}</p>
    </section>
  );
}

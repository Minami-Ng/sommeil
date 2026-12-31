// Tous les textes de l'app, dans un seul fichier.
//
// - Seule exception : les conseils de santé, dans src/domaine/conseils.ts, à côté de leurs sources.
// - Deux étoiles autour d'un mot le mettent en gras (`Riche`, dans src/ecrans/champs.tsx).
// - Espace insécable avant ? ! : ; » et après «, pour ne jamais couper une ligne à cet endroit. Un test le vérifie.
// - Pour l'anglais : écrire en.ts avec le type `Textes`, puis choisir la langue dans index.ts.

import type { ChampManquant } from '../domaine/brouillon';
import type { FacteurFixe } from '../domaine/comparaison';
import type { IdConseil } from '../domaine/conseils';
import type { ApresReveil, AuLit, AvantLit, Cause, Etat } from '../domaine/types';
import type { Parole } from '../domaine/zuzu';

/** 1 -> '1 nuit' ; 12 -> '12 nuits' */
const nuits = (n: number) => `${n} nuit${n > 1 ? 's' : ''}`;

// Des noms courts : deux ou trois réponses par ligne sur un téléphone, pour répondre sans faire défiler.

/** Les mêmes mots avant le lit, au lit et le matin. */
const ACTIVITES_COMMUNES = {
  videos: 'YouTube, séries',
  reseaux: 'Scroll, réseaux',
  jeux: 'Jeux',
  messages: 'Messages',
  lecture: 'Livre, BD',
} as const;

const avantLit: Record<AvantLit, string> = {
  ...ACTIVITES_COMMUNES,
  creation: 'Photo, montage',
  ecoute: 'Musique, podcast',
  proches: 'Amis, famille',
  repas: 'Repas, snack',
  douche: 'Douche, bain',
  travail: 'Travail, cours',
  autre: 'Autre chose',
  rien: 'Rien',
};

const auLit: Record<AuLit, string> = {
  ...ACTIVITES_COMMUNES,
  ecoute: 'Musique, podcast',
  autre: 'Autre chose',
  rien: 'Rien',
};

const etats: Record<Etat, string> = {
  sommeil: "J'avais sommeil",
  'pas-sommeil': 'Pas sommeil',
  pensees: 'Stress, pensées',
  gene: 'Bruit, inconfort',
};

const apresReveil: Record<ApresReveil, string> = {
  rien: 'Debout tout de suite',
  ...ACTIVITES_COMMUNES,
  'alarme-repoussee': 'Alarme repoussée',
  'encore-sommeil': 'Encore sommeil',
  'bien-au-lit': 'Trop bien au lit',
  autre: 'Autre chose',
};

/** Ancienne question : seulement pour relire les nuits notées avant le 29 décembre 2026. */
const causes: Record<Cause, string> = {
  rien: 'Rien',
  ...ACTIVITES_COMMUNES,
  creation: 'Photo, musique',
  travail: 'Travail, cours',
  proches: 'Amis, famille',
  occupe: 'Autre activité',
  'pas-sommeil': 'Pas sommeil',
  'au-lit-sans-dormir': "Du mal à m'endormir",
  autre: 'Autre raison',
};

const facteurs: Record<FacteurFixe, string> = {
  'ecran-avant-lit': 'Écran avant le lit',
  'ecran-au-lit': 'Écran au lit',
  pensees: 'Stress, pensées',
  cafe: 'Café',
  alcool: 'Alcool',
  sport: 'Sport',
  sieste: 'Sieste',
};

const manquants: Record<ChampManquant, string> = {
  minutesEndormissement: 'Choisis un nombre de minutes, même à peu près.',
  nombreReveils: 'Choisis un nombre, 0 si tu as dormi sans te réveiller.',
  minutesReveils: 'Choisis un nombre de minutes, même à peu près.',
};

/** Les autres conseils répéteraient les deux heures déjà affichées : ils restent dans « Pourquoi ? ». */
const conseilsEnPlus: Partial<Record<IdConseil, string>> = {
  'attendre-sommeil': 'Va au lit seulement quand tu as sommeil.',
  'lever-regulier': 'Mets ton réveil à la même heure chaque jour.',
  'telephone-hors-du-lit': 'Pose ton téléphone loin du lit.',
};

export const fr = {
  /** Pour les dates : le nom des jours et des mois. */
  langue: 'fr-FR',

  app: {
    nom: 'Dozmo',
    /** En anglais dans toutes les langues : c'est la signature de l'app. */
    slogan: 'Sleep well. Wake up proud.',
  },

  /** Ce que dit Zuzu. Jamais de reproche, de peur, de comparaison ni de conseil de santé. */
  zuzu: {
    // Selon les heures dormies : les seuils et leurs études sont dans domaine/zuzu.ts.
    blanche: "Nuit blanche. Aujourd'hui, on fait simple, et c'est déjà bien.",
    'moins-de-3h': "Dur, dur. J'ai mis le lait dans l'arbre et mes noisettes au frigo.",
    'moins-de-5h': 'Petite nuit. Je cherche mon bonnet, il est sur ma tête.',
    'moins-de-6h': "Un peu court. Mon oreiller n'avait pas fini de me parler.",
    'court-mais-bon': "Court, mais bon. J'en aurais bien repris un peu.",
    'moins-de-7h': 'Presque ! Il manquait juste un dernier rêve.',
    belle: 'Belle nuit. Je suis presque jaloux.',
    tranquille: 'Une nuit tranquille. On émerge doucement.',
    compliquee: "Assez d'heures, mais une nuit compliquée. On y va doucement aujourd'hui.",
    'plus-de-9h': 'Plus de 9 h ! Tu commences à dormir comme un loir.',
    oubli: 'Content de te revoir. On note cette nuit ?',
    soir: "Mon oreiller et moi, on t'attend.",
  } satisfies Record<Parole, string>,

  formats: {
    /** Dans la bulle de Zuzu, sous son commentaire. */
    ecart: (duree: string, enPlus: boolean) => `${duree} de ${enPlus ? 'plus' : 'moins'} que d'habitude`,
    minutes: (m: number) => `${m} min`,
    /** Une durée ou une heure : '7 h 05'. */
    heures: (h: number, minutes: string) => `${h} h ${minutes}`,
    heuresPiles: (h: number) => `${h} h`,
    pourcent: (v: number) => `${v} %`,
    nuits,
    nuitDe: (veille: string, reveil: string) => `Nuit de ${veille} à ${reveil}`,
    absent: '—',
  },

  commun: {
    oui: 'Oui',
    non: 'Non',
    rien: auLit.rien,
    plus: 'Plus…',
    autreNombre: 'Autre',
    combien: (unite: string) => `Combien ? (${unite})`,
    annuler: 'Annuler',
    supprimer: 'Supprimer',
    source: 'Source : ',
    sources: 'Sources : ',
  },

  menu: {
    nom: 'Écrans',
    aujourdhui: "Aujourd'hui",
    saisie: 'Ma nuit',
    tendances: 'Mes stats',
    reglages: 'Réglages',
  },

  panne: {
    titre: "L'app n'a pas pu s'ouvrir",
    quoiFaire: "Tes nuits n'ont pas été effacées. Ferme l'app puis ouvre-la de nouveau.",
    detail: (message: string) => `Détail technique : ${message}`,
  },

  reponses: {
    avantLit,
    auLit,
    etats,
    apresReveil,
    causes,
    /** De 1 à 5 dans les données. */
    qualites: ['Très mal', 'Mal', 'Moyen', 'Bien', 'Très bien'],
  },

  aujourdhui: {
    dormi: (duree: string) => `Tu as dormi ${duree}`,
    sansSommeil: 'Nuit sans sommeil',
    pasDeSommeil: "Je n'arrive pas à dormir",
    commentDormi: 'Comment as-tu dormi ?',
    noter: 'Noter ma nuit',
    ceSoir: 'Ce soir',
    quelleHeure: 'À quelle heure veux-tu dormir ?',
    choisirHeure: 'Choisir mon heure',
    encoreDesNuits: (n: number) => `Note encore ${nuits(n)} pour avoir ton heure de coucher.`,
    coucher: 'Au lit, lumière éteinte',
    ecransEteints: (heure: string) => `Écrans éteints à **${heure}**`,
    conseilsEnPlus,
    pourquoi: 'Pourquoi ?',
    parEtapes: (but: string, pas: number) => ` Ton but : ${but}, par étapes de ${pas} min.`,
    bienvenue: 'Bienvenue !',
    bienvenueMatin: "Le matin, note ta nuit en moins d'une minute.",
    bienvenueSoir: 'Le soir, vois à quelle heure te coucher.',
    noterPremiere: 'Noter ma première nuit',
    medecin: 'Parles-en à un médecin',
    pasUnMedecin: 'Cette app ne remplace pas un médecin.',
  },

  /** D'où vient l'heure conseillée, en une phrase. */
  plan: {
    premierSoir: 'On part de tes heures des 7 derniers jours.',
    butAtteint: "C'est l'heure que tu as choisie.",
    coucherAvance: (moyen: string) => `C'est un peu plus tôt que ta moyenne des 7 derniers jours : ${moyen}.`,
    endormissementLong: (duree: string) =>
      `Tu mets environ ${duree} à t'endormir. On n'avance pas l'heure pour l'instant.`,
    palierEnCours: "On garde la même heure pendant 7 nuits, le temps de t'y habituer.",
    pasTenue: (proches: number, dormies: number, requises: number) =>
      `${nuits(proches)} sur ${dormies} ${proches > 1 ? 'étaient proches' : 'était proche'} de cette heure. À partir de ${requises}, on avancera un peu.`,
    tropTard: (moyen: string) => `En moyenne, tu éteins à ${moyen}. On garde cette heure, le temps de t'en rapprocher.`,
    pasAssezDeNuits: 'Il faut au moins 4 nuits notées sur 7 jours. En attendant, on garde la même heure.',
  },

  /** Lu à 3 h du matin : le moins de mots possible. Rien de plus que ce que dit le conseil « se-relever ». */
  ecranDeNuit: {
    titre: 'Rien ne presse.',
    lignes: [
      'Pas de sommeil après une vingtaine de minutes ? Lève-toi.',
      'Peu de lumière, une activité calme.',
      'Retourne au lit quand le sommeil revient.',
      "Pose ton téléphone, oublie l'heure.",
    ],
    fermer: 'Fermer',
  },

  nuit: {
    precedente: 'Nuit précédente',
    suivante: 'Nuit suivante',
    choisirDate: 'Choisir une autre nuit, par la date du réveil',

    verifieHeures: 'Vérifie ces heures',
    auLit: 'Au lit',
    auLitAide: 'Même avec ton téléphone',
    lumiereEteinte: 'Lumière éteinte',
    lumiereEteinteAide: 'Quand tu as voulu dormir',
    reveil: 'Réveil',
    reveilAide: 'Le dernier',
    debout: 'Debout',
    pasDormi: "Je n'ai pas dormi du tout",
    endormissement: "Minutes pour t'endormir, environ ?",
    nombreReveils: 'Combien de réveils la nuit ?',
    minutesReveils: 'Minutes de réveil la nuit, en tout ?',
    minutes: 'minutes',
    reveils: 'réveils',

    hierSoir: 'Hier soir',
    plusieursChoix: 'plusieurs choix possibles',
    avantLit: "Que faisais-tu l'heure avant le lit ?",
    avantLitSansDormir: 'Que faisais-tu ?',
    avantDEteindre: "Et au lit, avant d'éteindre ?",
    momentDeDormir: 'Au moment de dormir ?',
    plusTard: 'Lumière éteinte plus tard que voulu ?',

    ceMatin: 'Ce matin',
    apresReveil: 'Au lit après ton réveil ?',
    obligation: 'Devais-tu te lever ?',
    obligationAide: 'Cours, travail, rendez-vous…',
    qualite: 'Comment as-tu dormi ?',

    journee: "Ma journée d'hier (facultatif)",
    cafe: 'Du café ?',
    cafeHeure: 'Le dernier, à quelle heure ?',
    alcool: "De l'alcool ?",
    sport: 'Du sport ?',
    sportHeure: 'À quelle heure ?',
    sieste: 'Combien de minutes de sieste ?',
    inhabituel: "Nuit pas comme d'habitude ?",
    inhabituelAide: 'Malade, en voyage… On ne la compare pas aux autres.',
    note: 'Une note ? (facultatif)',
    noteLue: 'Une note, facultatif',

    manquants,
    manqueUneReponse: 'Il manque une réponse, plus haut.',
    pasEnregistree: "Ta nuit n'a pas été enregistrée. Tes réponses sont toujours là : réessaie.",
    enregistrerQuandMeme: 'Oui, enregistrer',
    enregistrer: 'Enregistrer',
    enregistrerMaNuit: 'Enregistrer ma nuit',
  },

  /** Quand une saisie est impossible ou surprenante. Ce qui ne va pas, puis quoi faire. */
  verification: {
    dateInexistante: "Cette date n'existe pas.",
    dateFuture: 'Cette date est dans le futur.',
    fuseau: 'Fuseau horaire inconnu.',
    qualite: 'La qualité va de 1 à 5.',
    rienAccompagne: "Choisis « Rien » tout seul, ou d'autres réponses sans « Rien ».",
    etatsContraires: "Choisis « J'avais sommeil » ou « Pas sommeil », pas les deux.",
    heure: "Cette heure n'est pas valide.",
    minutes: 'Écris un nombre de minutes.',
    nombre: 'Écris un nombre entier, 0 ou plus.',
    minutesSansReveil: 'Tu as noté des minutes sans dormir, mais aucun réveil.',
    eteintAvantLit: '« Lumière éteinte » est avant « Au lit ». Vérifie ces deux heures.',
    reveilAvantEteint: '« Réveil » est avant « Lumière éteinte ». Vérifie ces deux heures.',
    deboutAvantReveil: '« Debout » est avant « Réveil ». Vérifie ces deux heures.',
    tropDeMinutes: "Tu as noté plus de minutes sans dormir que la nuit n'en compte. Vérifie les minutes et les heures.",
    sommeilTresLong: 'Ça fait plus de 14 heures de sommeil. Les heures sont-elles bonnes ?',
  },

  resume: {
    enregistree: 'Nuit enregistrée',
    deSommeil: 'de sommeil',
    sansSommeil: 'Nuit sans sommeil',
    auLit: 'Au lit',
    endormissement: "Pour t'endormir",
    qualite: 'Ton avis',
    avantLit: 'Avant le lit',
    auLitLeSoir: 'Au lit, le soir',
    etats: 'Ton état',
    auLitLeMatin: 'Au lit, le matin',
    retardSoir: 'Retard le soir',
    retardMatin: 'Retard le matin',
    retardMatinRien: 'Rien',
    note: 'Ta note',
    partDormie: (auLit: string, part: string) => `Tu as passé ${auLit} au lit, et tu as dormi ${part} de ce temps.`,
    modifier: 'Modifier cette nuit',
    supprimer: 'Supprimer cette nuit',
    confirmer: 'Supprimer cette nuit ? Tu ne pourras pas la récupérer.',
    rappel: (jours: number) => `Ta dernière sauvegarde date d'il y a ${jours} jours.`,
    jamaisSauvegarde: 'Tes nuits sont seulement sur cet appareil. Fais une sauvegarde pour ne pas les perdre.',
    sauvegarder: 'Faire une sauvegarde',
  },

  stats: {
    titre: 'Mes stats',
    periode: 'Période',
    jours: (n: number) => `${n} jours`,
    exemple: 'Exemple : nuits inventées',
    quitter: 'Quitter',
    voirExemple: 'Voir un exemple',
    aucuneNuit: 'Tes graphiques apparaîtront dès ta première nuit.',
    aucuneSurPeriode: 'Aucune nuit notée sur cette période.',
    plusDeDetails: 'Plus de détails',
    fleches: (nom: string) => `${nom}. Flèches gauche et droite pour lire chaque nuit.`,

    enMoyenne: (n: number) => `en moyenne, sur ${nuits(n)}`,
    moyenne7: 'moyenne 7 jours',
    dontMoyenne7: (date: string, moyenne: string) => `${date} · moyenne 7 jours ${moyenne}`,
    pasDeNuit: (date: string) => `${date} : pas de nuit notée`,

    duree: 'Combien de temps tu dors',
    dureeGraphique: 'Durée de sommeil par nuit',
    minimum: 'minimum conseillé',
    toucher: 'Touche une barre pour voir une nuit.',

    horaires: 'À quelle heure tu dors',
    horairesGraphique: 'Heures de coucher et de lever par nuit',
    conseille: 'coucher conseillé',
    dontConseille: (date: string, heure: string) => `${date} · coucher conseillé ${heure}`,
    regularite: (coucher: string, lever: string) =>
      `Sur 7 jours, ton coucher bouge d'environ **${coucher}**, ton lever de **${lever}**.`,

    retards: 'Ce qui retarde ton sommeil',
    autreChose: 'tu faisais autre chose',
    sommeilAbsent: 'le sommeil ne venait pas',
    retardAuLit: 'Au lit plus tard que conseillé',
    lumiereAllumee: 'Au lit, lumière allumée',
    endormissement: "Temps pour t'endormir",
    retardSansPlan: 'Visible dès que tu auras un coucher conseillé.',
    enMinutes: 'Les barres sont en minutes.',
    enAvance: (duree: string) => `${duree} en avance`,

    soirees: 'Ce que tu fais le soir',
    ecranLeSoir: (n: number, total: number) => `Un écran le soir : **${n}** fois sur ${nuits(total)}.`,
    avantLit: "L'heure avant le lit",
    avantDEteindre: "Au lit, avant d'éteindre",
    rienCompteAussi: (rien: string) => `« ${rien} » compte aussi les soirs où tu as éteint tout de suite.`,
    sur: (n: number) => `Sur ${nuits(n)}.`,
    plusFrequentes: (reponses: number, n: number) => `Les ${reponses} plus fréquentes, sur ${nuits(n)}.`,

    momentDeDormir: 'Au moment de dormir',
    enBleu: "En bleu, ce qui peut empêcher de s'endormir.",
    plusTard: (n: number, total: number) => `Lumière éteinte plus tard que voulu : **${n}** fois sur ${nuits(total)}.`,
    matins: 'Au lit après ton réveil',

    semaineEtWeekend: 'Semaine et week-end',
    semaine: 'Semaine',
    weekend: 'Week-end',
    sommeil: 'Sommeil',
    coucher: 'Coucher',
    lever: 'Lever',
    nuitsNotees: 'Nuits notées',
    weekendAide: 'En moyenne. Week-end : réveil un samedi ou un dimanche.',

    partDormie: 'Temps au lit passé à dormir',
    partDormieGraphique: 'Temps au lit passé à dormir, par nuit',
    uneNuit: 'une nuit',
    partDormieAide: "Exemple : 90 %, c'est 9 heures de sommeil pour 10 heures au lit.",

    toutesLesNuits: 'Toutes tes nuits',
    tableau: 'Tableau des nuits',
    colonnes: [
      'Nuit',
      'Sommeil',
      'Moy. 7 j',
      'Coucher',
      'Conseillé',
      'Lever',
      'Retard au lit',
      'Lumière allumée',
      "Pour t'endormir",
      '% dormi',
      'Moy. 7 j',
    ],
  },

  comparaison: {
    facteurs,
    titre: 'Tes habitudes et ton sommeil',
    pasAssez: (n: number) =>
      `Pas encore assez de nuits. Il en faut ${n} avec et ${n} sans, par exemple avec et sans écran au lit.`,
    sommeilEnPlus: (duree: string) => `**${duree}** de sommeil en plus`,
    sommeilEnMoins: (duree: string) => `**${duree}** de sommeil en moins`,
    plusPourSEndormir: (duree: string) => `**${duree}** de plus pour t'endormir`,
    moinsPourSEndormir: (duree: string) => `**${duree}** de moins pour t'endormir`,
    avecEtSans: (avec: number, sans: number) => `${nuits(avec)} avec, ${sans} sans`,
    pasNet: (noms: string) => `**Pas net**, peut-être le hasard : ${noms}`,
    pasUneCause: 'Un écart ne prouve pas la cause : autre chose peut jouer, comme le week-end.',
    enChiffres: 'Tes habitudes, en chiffres',
    sauf: "Toutes tes nuits, sauf celles « pas comme d'habitude ».",
    avec: 'Avec',
    sans: 'Sans',
    ecart: 'Écart',
    sommeil: 'Sommeil',
    endormissement: "Pour t'endormir",
    pasNetCourt: 'pas net',
    enAttente: 'Pas encore assez de nuits',
    attente: (avec: number, sans: number) => `${avec} avec, ${sans} sans`,
  },

  reglages: {
    titre: 'Réglages',
    but: 'Je veux dormir à',
    butAide: 'On y va petit à petit',
    prevision: (reveil: string, duree: string) =>
      `Avec ton réveil habituel (${reveil}), ça fait environ ${duree} de sommeil.`,
    tropPeu: "C'est peu : 7 h au moins sont conseillées aux adultes.",
    choisir: (heure: string) => `Choisir ${heure}`,
    finDesEcrans: 'Écrans éteints avant de dormir',

    mesNuits: 'Mes nuits',
    aucuneNuit: 'Aucune nuit notée.',
    surCetAppareil: (n: number) => `${nuits(n)}, seulement sur cet appareil.`,
    peutEffacer: ' Il peut les effacer pour faire de la place.',
    sauvegardeDu: (date: string) => `Sauvegarde du ${date}.`,
    sauvegarder: 'Sauvegarder',
    sauvegardeCreee: (n: number) => `Sauvegarde créée : ${nuits(n)}. Vérifie que tu retrouves bien le fichier.`,
    restaurer: 'Restaurer',
    restaurerLu: 'Restaurer une sauvegarde',
    contenu: (n: number, date: string | null) =>
      `Ce fichier contient ${nuits(n)}${date === null ? '' : ` (sauvegarde du ${date})`}.`,
    remplacera: ' Il remplacera tout ce qui est sur cet appareil.',
    perdues: (n: number) =>
      n > 1
        ? `${n} nuits notées ici ne sont pas dans le fichier : tu vas les perdre.`
        : "Une nuit notée ici n'est pas dans le fichier : tu vas la perdre.",
    restauree: (n: number) => `${nuits(n)} : tout est revenu.`,
    restaurationRatee: "La restauration a échoué. Tes données actuelles n'ont pas changé.",

    mesQuestions: 'Mes questions du matin',
    mesQuestionsAide: 'Deux questions oui / non au maximum, pour comparer tes nuits. Vider une case garde tes anciennes réponses.',
    question: (n: number) => `Question ${n}`,
    questionExemple: 'Par exemple : lecture au lit',

    sante: 'Ma santé',
    santeAide: "Facultatif. L'app te dira s'il vaut mieux en parler à un médecin.",
    respiration: "Ronfles-tu fort, ou ta respiration s'arrête-t-elle la nuit ?",
    volant: 'As-tu parfois sommeil au volant ?',

    alarme: 'Une alarme pour le soir',
    alarmeIntro: "L'app ne peut pas sonner, mais ton iPhone oui. Dans l'app Horloge :",
    alarmeEtapes: (heure: string | null) => [
      'Touche Alarmes, puis +.',
      `Choisis ${heure ?? "l'heure où tu éteins tes écrans"}.`,
      'Dans Récurrence, coche tous les jours.',
    ],
    alarmeSuite: "Quand ton heure de coucher change, change aussi l'alarme.",

    exporterOuSupprimer: 'Exporter ou supprimer',
    csvAide: "Un tableau CSV, pour Excel, Power BI ou Python. Ce n'est pas une sauvegarde.",
    exporter: 'Exporter mes nuits',
    toutSupprimer: 'Supprimer toutes mes données…',
    confirmer: (n: number) =>
      `Supprimer ${nuits(n)} et tes réglages ? Sans fichier de sauvegarde, tu ne pourras pas les récupérer.`,
    confirmerBouton: 'Tout supprimer',

    sources: 'Sources des conseils',
  },

  /** Pourquoi un fichier de sauvegarde est refusé. */
  fichier: {
    illisible: "Ce fichier n'est pas une sauvegarde lisible.",
    autreApp: 'Ce fichier ne vient pas de Dozmo.',
    autreVersion: "Cette sauvegarde vient d'une autre version de l'app.",
    numero: (n: number) => `n° ${n}`,
    nuitIllisible: (nuit: string) => `La nuit ${nuit} est illisible. Rien n'a été modifié.`,
    nuitEnDouble: (date: string) => `La nuit ${date} est en double. Rien n'a été modifié.`,
    reglagesIllisibles: "Les réglages sont illisibles. Rien n'a été modifié.",
  },
};

export type Textes = typeof fr;

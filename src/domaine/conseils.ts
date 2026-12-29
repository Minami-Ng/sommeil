// TOUS les conseils de l'app, chacun avec sa source.
//
// Règle : ne rien ajouter ici sans avoir ouvert la page et lu la phrase qui justifie le conseil.
// Sources ouvertes et relues le 29 décembre 2026.

export interface Source {
  organisme: string;
  titre: string;
  url: string;
}

export interface Conseil {
  /** Nom court, pour la liste des sources. */
  nom: string;
  /** Une ou deux phrases, sans promesse ni reproche. */
  pourquoi: string;
  sources: Source[];
}

const AMELI = 'https://www.ameli.fr/assure/sante/themes';
const MIEUX_DORMIR: Source = {
  organisme: 'Assurance Maladie',
  titre: "Comment mieux dormir à l'âge adulte ?",
  url: `${AMELI}/insomnie-adulte/vivre-insomnie`,
};
const AASM: Source = {
  organisme: 'American Academy of Sleep Medicine (en anglais)',
  titre: 'Healthy Sleep Habits',
  url: 'https://aasm.org/wp-content/uploads/2026/11/healthy-sleep-habits-AASM.pdf',
};

export const CONSEILS = {
  'lever-regulier': {
    nom: 'Se lever à heure régulière',
    pourquoi:
      "Se lever tous les jours à la même heure aide à régler l'heure du coucher et celle de l'endormissement.",
    sources: [
      {
        organisme: 'Assurance Maladie',
        titre: "Sommeil et santé mentale de l'adulte",
        url: `${AMELI}/insomnie-adulte/sommeil-sante-mentale-adulte`,
      },
      MIEUX_DORMIR,
    ],
  },
  'heure-du-coucher': {
    nom: 'Dormir assez',
    pourquoi: 'Il est recommandé aux adultes de dormir au moins 7 h par nuit. Les besoins varient selon les personnes.',
    sources: [
      {
        organisme: 'American Academy of Sleep Medicine (en anglais)',
        titre: 'Sleep is essential to health',
        url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8494094/',
      },
    ],
  },
  'attendre-sommeil': {
    nom: 'Aller au lit quand le sommeil arrive',
    pourquoi:
      "Se coucher quand on a vraiment sommeil augmente les chances de s'endormir vite. Les signes : bâillements, paupières lourdes.",
    sources: [
      {
        organisme: 'Stanford Health Care (en anglais)',
        titre: 'Stimulus Control',
        url: 'https://stanfordhealthcare.org/medical-treatments/c/cognitive-behavioral-therapy-insomnia/procedures/stimulus-control.html',
      },
      MIEUX_DORMIR,
    ],
  },
  'fin-des-activites': {
    nom: 'Arrêter les écrans avant le coucher',
    pourquoi:
      "Jeux et écrans stimulent le cerveau et repoussent l'endormissement. L'idéal est de les arrêter une heure avant le coucher.",
    sources: [
      MIEUX_DORMIR,
      {
        organisme: 'Assurance Maladie',
        titre: "Insomnie de l'adulte : facteurs favorisants",
        url: `${AMELI}/insomnie-adulte/definition-facteurs-favorisants`,
      },
    ],
  },
  'telephone-hors-du-lit': {
    nom: 'Laisser le téléphone hors du lit',
    pourquoi: 'Il est conseillé de réserver le lit au sommeil et de ranger ses écrans dans une autre pièce.',
    sources: [MIEUX_DORMIR],
  },
  'lumiere-douce': {
    nom: 'Baisser les lumières le soir',
    pourquoi: 'En soirée, mieux vaut un éclairage chaud et tamisé.',
    sources: [MIEUX_DORMIR, AASM],
  },
  'se-relever': {
    nom: "Quand le sommeil ne vient pas",
    pourquoi:
      "Après une vingtaine de minutes sans dormir, se lever pour une activité calme en lumière faible, puis revenir au lit quand le sommeil revient. Éviter les écrans et l'heure.",
    sources: [AASM, MIEUX_DORMIR],
  },
  'consulter-insomnie': {
    nom: 'Difficultés qui durent',
    pourquoi:
      "Depuis environ 3 mois, tu notes des nuits difficiles au moins 3 fois par semaine. Cela vaut la peine d'en parler à ton médecin : des traitements sans médicament existent.",
    sources: [
      { organisme: 'Santé.fr, service public', titre: 'Insomnie', url: 'https://www.sante.fr/insomnie' },
      {
        organisme: 'Assurance Maladie',
        titre: 'Insomnie : quand consulter un médecin ?',
        url: `${AMELI}/insomnie-adulte/diagnostic-evolution`,
      },
      AASM,
    ],
  },
  'consulter-respiration': {
    nom: 'Ronflements ou pauses respiratoires',
    pourquoi:
      "Des ronflements importants ou des pauses dans la respiration méritent d'être signalés à ton médecin.",
    sources: [
      {
        organisme: 'Assurance Maladie',
        titre: "Symptômes de l'apnée du sommeil",
        url: `${AMELI}/apnee-du-sommeil/symptomes-diagnostic-evolution`,
      },
    ],
  },
  'consulter-volant': {
    nom: 'Somnolence au volant',
    pourquoi: "Ne conduis pas quand tu as sommeil, arrête-toi dès les premiers signes, et parles-en vite à ton médecin.",
    sources: [
      MIEUX_DORMIR,
      {
        organisme: 'Assurance Maladie',
        titre: "Symptômes de l'apnée du sommeil",
        url: `${AMELI}/apnee-du-sommeil/symptomes-diagnostic-evolution`,
      },
    ],
  },
} satisfies Record<string, Conseil>;

export type IdConseil = keyof typeof CONSEILS;

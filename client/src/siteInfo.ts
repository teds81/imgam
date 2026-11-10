/**
 * Informations du site IMGAM : tout ce qui est modifiable à la main est ici.
 * Changez un texte, un numéro ou un nom dans ce fichier : toutes les pages se mettent à jour.
 */

export const SITE = {
  name: 'IMGAM',
  fullName: 'Institut de Management des Arts et Métiers',
  address: 'Ivandry, Antananarivo, Madagascar',
  email: 'contact@imgam.ovh',

  // Page Facebook officielle de l'IMGAM.
  facebookUrl: 'https://www.facebook.com/IMGAMMadagascar',

  // Texte utilisé pour placer le repère sur les cartes Google Maps.
  mapQuery: 'IMGAM Ivandry Antananarivo',
};

export const FACEBOOK_LINK =
  SITE.facebookUrl ||
  'https://www.facebook.com/search/top?q=' +
    encodeURIComponent('IMGAM Institut de Management des Arts et Métiers');

export const MAP_EMBED = `https://www.google.com/maps?q=${encodeURIComponent(SITE.mapQuery)}&output=embed`;
export const MAP_LINK = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(SITE.mapQuery)}`;

export type Phone = { number: string; label: string; href: string; whatsapp?: boolean };

export const PHONES: Phone[] = [
  {
    number: '+261 32 13 000 92',
    label: 'WhatsApp uniquement',
    href: 'https://wa.me/261321300092',
    whatsapp: true,
  },
  { number: '+261 32 13 000 93', label: 'Service Scolarité Licence', href: 'tel:+261321300093' },
  { number: '+261 32 13 000 94', label: 'Service Scolarité Master', href: 'tel:+261321300094' },
];

export const HISTORY: { when: string; title: string; text: string }[] = [
  {
    when: 'Octobre 1993',
    title: 'Création de l’IMGAM',
    text: 'L’institut ouvre ses portes à LTC Ampefiloha.',
  },
  {
    when: '1997',
    title: 'Installation à Antanimena',
    text: 'L’IMGAM s’installe à Antanimena pour accueillir davantage d’étudiants.',
  },
  {
    when: 'Depuis 2011',
    title: 'Le campus d’Ivandry',
    text: 'Depuis 2011, l’institut est établi à Ivandry, où il poursuit sa mission.',
  },
];

export const MISSION: { title: string; text: string }[] = [
  {
    title: 'La professionnalisation des métiers',
    text: 'La professionnalisation des métiers est le point focal de la raison d’être et des activités de l’IMGAM.',
  },
  {
    title: 'Une formation de qualité',
    text: 'L’IMGAM dispense une formation professionnelle de qualité, qui favorise le développement des compétences répondant aux besoins de l’économie nationale et s’adapte à l’évolution du contexte international.',
  },
  {
    title: 'Savoir-faire et savoir-être',
    text: 'L’IMGAM forme des étudiants et des professionnels dont la réussite est garantie par l’appropriation d’un savoir-faire et d’un savoir-être.',
  },
  {
    title: 'Des solutions pour les entreprises',
    text: 'L’IMGAM apporte des solutions innovantes aux entreprises, institutions et organismes soucieux de leurs performances.',
  },
];

export type Person = { role: string; name: string; summary?: string; photo?: string };

export const DIRECTION: Person[] = [
  {
    role: 'Président Directeur Général',
    name: 'RAKOTOSON Martin Pierre',
    photo: '/assets/imgam-president.jpg',
    summary: 'Porte la vision et l’orientation stratégique de l’institut.',
  },
  {
    role: 'Directeur Général',
    name: 'RAKOTOSON Dera',
    summary: 'Assure la direction et le pilotage général de l’établissement.',
  },
  {
    role: 'Directeur Général Adjoint',
    name: 'RABETOKOTANY Eugène',
    summary: 'Seconde la Direction Générale dans la conduite de l’institut.',
  },
  {
    role: 'Directeur des Études',
    name: 'SOLAY Georges RAKOTONIRAINY',
    summary: 'Veille à la qualité et à la coordination des enseignements.',
  },
  {
    role: 'Directeur des Affaires Générales',
    name: 'RANDRIANARIVONY Rolland',
    summary: 'Coordonne la vie administrative et logistique de l’institut.',
  },
];

export const SCIENCE: Person[] = [
  {
    role: 'Membre du conseil scientifique',
    name: 'Pr. RASMINDRAKOTROKA Andry',
    summary: 'Contribue à la rigueur scientifique et académique des formations.',
  },
  {
    role: 'Président des cellules de recherche et du développement',
    name: 'RAKOTOSON Jacques',
    summary: 'Anime la recherche et le développement au sein de l’institut.',
  },
];

export const PROGRAM_HEADS: Person[] = [
  { role: 'Chef de parcours · Administration', name: 'Mr RAZAFINDRAINONY Germain' },
  { role: 'Chef de parcours · Finance et Comptabilité', name: 'Mr RAZAKAMANANTSOA' },
  { role: 'Chef de parcours · Marketing et Commercialisation', name: 'Mr RAJHONSON Heritiana' },
  { role: 'Chef de parcours · Banque et Institution financière', name: 'Mme RALAITAHINA Sahondra' },
];

export type DomainLevel = { key: 'licence' | 'master'; name: string; bac: string; years: string };
const LICENCE: DomainLevel = { key: 'licence', name: 'Licence', bac: 'Bac + 3', years: '3 ans' };
const MASTER: DomainLevel = { key: 'master', name: 'Master', bac: 'Bac + 5', years: '2 ans' };

/** Domaines d'apprentissage. Création d'entreprise : Licence (3 ans) uniquement. */
export const DOMAINS: { title: string; text: string; levels: DomainLevel[] }[] = [
  {
    title: 'Administration',
    text: 'Maîtrisez l’organisation, la gestion et le pilotage administratif des entreprises et des institutions.',
    levels: [LICENCE, MASTER],
  },
  {
    title: 'Finance et Comptabilité',
    text: 'Construisez une expertise en gestion financière, comptable et en contrôle de gestion.',
    levels: [LICENCE, MASTER],
  },
  {
    title: 'Création d’entreprise',
    text: 'Apprenez à concevoir un projet entrepreneurial, créer une entreprise, structurer son modèle économique et développer son activité.',
    levels: [LICENCE],
  },
  {
    title: 'Marketing et Commercialisation',
    text: 'Maîtrisez les stratégies marketing, la vente et la relation client.',
    levels: [LICENCE, MASTER],
  },
  {
    title: 'Banque',
    text: 'Découvrez les métiers de la banque et des institutions financières.',
    levels: [LICENCE, MASTER],
  },
];

/** Admissions et inscriptions (brochure IMGAM). */
export const ADMISSION_INFO = {
  hours: 'Tous les jours de 7h à 16h',
  startCourses: 'Début de cours tous les mois',
  payments: ['Espèce à la caisse', 'Par mobile-money'],
  depositAddress: 'Bureau de l’IMGAM · Ambodivoanjo, Ivandry',
};

export const SYSTEM_POINTS: string[] = [
  'Système de formation modulaire « à la carte » : le diplôme s’obtient par la validation d’un nombre de matières, et non par une durée d’étude.',
  'Les études se déroulent par « vague » de 4 semaines : 3 semaines de cours, puis 1 semaine d’examen. Il y a une inscription à chaque vague.',
  'Chaque matière comporte une note de test et une note d’examen.',
  'Une matière est validée avec une moyenne générale (test + examen) supérieure ou égale à 11/20 en Licence et 10/20 en Master.',
];

export type GradeInfo = {
  grade: string;
  intro: string;
  documents: string[];
  parcours: string[];
  feesNational: string;
  feesForeign: string;
  registration: { label: string; value: string }[];
  modules: string;
  moduleDetails: string[];
  limit: string;
  extra?: { title: string; items: string[] };
};

export const GRADES: GradeInfo[] = [
  {
    grade: 'Licence',
    intro: 'Cours en ligne',
    documents: [
      '03 photos 4 x 4',
      'Photocopie certifiée du diplôme BACC et/ou du relevé de notes BACC',
      'Photocopie de la CIN ou du bulletin de naissance (moins de 18 ans)',
      '01 enveloppe moyenne (A5)',
      'Reçu de versement du droit d’inscription (20.000 Ar nationaux / 30.000 Ar étrangers) au compte BFV 00008 00003 21000499133 01 / IMGAM FPAEC — Motif : droit d’inscription',
    ],
    parcours: [
      'Création d’Entreprise',
      'Administration',
      'Marketing et Commercialisation',
      'Banque',
      'Finances et Comptabilités',
    ],
    feesNational: '20.000 Ar / matière / vague',
    feesForeign: '30.000 Ar / matière / vague',
    registration: [
      {
        label: 'Frais généraux (à payer sur place à l’IMGAM)',
        value: '32.000 Ar (nationaux) / 37.000 Ar (étrangers)',
      },
    ],
    modules: '40 matières à valider pour obtenir le diplôme de Licence',
    moduleDetails: [
      '11 matières obligatoires en L1',
      '14 matières au choix en L2',
      '15 matières au choix en L3',
    ],
    limit: 'Maximum de 3 matières autorisées par vague (en salle et en ligne confondus).',
  },
  {
    grade: 'Master',
    intro: 'Cours en ligne',
    documents: [
      'Lettre de motivation adressée à Monsieur le Directeur des Études de l’IMGAM',
      'Curriculum Vitae (CV)',
      'Copie légalisée du diplôme de Licence',
      'Copie légalisée du relevé de notes L2 et L3',
      'Photocopie de la CIN, 04 photos d’identité, pochette plastique',
    ],
    parcours: ['Administration', 'Marketing', 'Banque', 'Finances'],
    feesNational: '25.000 Ar / matière',
    feesForeign: '43.000 Ar / matière',
    registration: [
      { label: 'Droit d’inscription', value: '58.000 Ar (versé en espèce au bureau)' },
    ],
    modules: '45 matières à valider pour obtenir le diplôme de Master',
    moduleDetails: ['20 matières en M1', '25 matières en M2'],
    limit:
      'Maximum de 5 matières autorisées par vague (minimum : 2), en salle et en ligne confondus.',
    extra: {
      title: 'Pièces supplémentaires pour les étrangers',
      items: [
        'Visa long séjour et photocopie certifiée du passeport',
        'Certificat de résidence',
        'Droit d’inscription : 75.000 Ar (versé en espèce au bureau)',
      ],
    },
  },
];

export const TRANSFER_NOTE =
  'Étudiants ayant déjà suivi un parcours universitaire (transferts) : munissez-vous des copies conformes des relevés de notes et de l’attestation ou du diplôme justifiant ces études. La Direction Pédagogique statuera sur votre cas et vous accordera une « réduction de matières » en fonction des pièces présentées.';

export const DEPOSIT_NOTE =
  'Tous les dossiers sont à déposer au bureau de l’IMGAM Ambodivoanjo, Ivandry. Si vous ne pouvez pas vous déplacer, envoyez quelqu’un d’autre pour faire le dépôt de dossiers.';

/** Calendrier 2027 : début de chaque vague (3 semaines de cours puis 1 semaine d’examen). */
export const CALENDAR_YEAR = 2027;
export const WAVES: { n: number; courses: string; exams: string }[] = [
  { n: 1, courses: '4 – 24 janvier', exams: '25 – 31 janvier' },
  { n: 2, courses: '1 – 21 février', exams: '22 – 28 février' },
  { n: 3, courses: '1 – 21 mars', exams: '22 – 28 mars' },
  { n: 4, courses: '29 mars – 18 avril', exams: '19 – 25 avril' },
  { n: 5, courses: '26 avril – 16 mai', exams: '17 – 23 mai' },
  { n: 6, courses: '24 mai – 13 juin', exams: '14 – 20 juin' },
  { n: 7, courses: '21 juin – 11 juillet', exams: '12 – 18 juillet' },
  { n: 8, courses: '19 juillet – 8 août', exams: '9 – 15 août' },
  { n: 9, courses: '16 août – 5 septembre', exams: '6 – 12 septembre' },
  { n: 10, courses: '27 septembre – 17 octobre', exams: '18 – 24 octobre' },
  { n: 11, courses: '25 octobre – 14 novembre', exams: '15 – 21 novembre' },
  { n: 12, courses: '22 novembre – 12 décembre', exams: '13 – 19 décembre' },
];

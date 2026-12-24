/**
 * Configuration par défaut du module Planification (saison 2026/2027).
 * Reproduit la structure des 25 colonnes (B..Z), des lignes 1–3 et du
 * code visuel de la ligne 48 du fichier de référence calendrier 26_27.xlsx.
 */

// Jeu exclusif de 6 exports GestHand chargés par défaut pour le module Planification
export const FICHIERS_CSV_PLANIFICATION_DEFAUT = [
  'assets/csv/2026-12-21_export-0.csv',
  'assets/csv/2026-12-21_export-1.csv',
  'assets/csv/2026-12-21_export-2.csv',
  'assets/csv/2026-12-21_export-3.csv',
  'assets/csv/2026-12-21_export-4.csv',
  'assets/csv/2026-12-21_export-5.csv',
];

// Semaine pivot à partir de laquelle les matchs sans conclusion sont proposés
export const SEMAINE_PIVOT_DEFAUT = '2027-01';

// Code visuel exact issu des lignes 47–48 de calendrier 26_27.xlsx
export const COULEURS_LIGNE_48 = {
  exterieur: '#D8D8D8',
  domChapelainePur: '#FFFFFF',
  domAllianceChapelle: '#00B050',
  domAlliancePorterie: '#8DB3E2',
  domPorteriePur: '#4F81BD',
  domAllianceTreillieres: '#B2A1C7',
  vacances: '#FBD4B4',
  relache: '#FCE4D6',
  coupeReport: '#FFF2CC',
  texteDimanche: '#FF0000',
  texteCoupe: '#548DD4',
  texteFinale: '#C00000',
  texteRelache: '#808080',
  enteteDivision: '#000000',
  enteteLigne3: '#00B050',
  allianceChap: '#31859B',
  alliancePortChap: '#C4BD97',
  alliancePorterie: '#8DB3E2',
  alliancePorterieChapTreil: '#B6DDE8',
  allianceChapTreilPort: '#E5B8B7',
  allianceTreilChapPort: '#B2A1C7',
  chapPur: '#00B050',
  porteriePur: '#FF9900',
};

// Salles exclusivement utilisées par la planification automatique
export const SALLES_AUTOMATIQUES = ['coutanciere', 'jahan'];

// Salles partenaires et horaires globaux d'ouverture (en minutes ou HH:MM)
export const SALLES_PARTENAIRES_DEFAUT = {
  coutanciere: {
    id: 'coutanciere',
    nom: 'La Coutancière',
    nomCourt: 'La Chapelle',
    codeFfh: '240720570',
    auto: true,
    couleurAlliance: COULEURS_LIGNE_48.domAllianceChapelle,
  },
  mazaire: {
    id: 'mazaire',
    nom: 'Mazaire',
    nomCourt: 'Mazaire',
    codeFfh: '240720289',
    auto: false,
    couleurAlliance: COULEURS_LIGNE_48.domAllianceChapelle,
  },
  jahan: {
    id: 'jahan',
    nom: 'Jean Jahan',
    nomCourt: 'Porterie',
    codeFfh: '',
    auto: true,
    couleurAlliance: COULEURS_LIGNE_48.domAlliancePorterie,
  },
  olympie: {
    id: 'olympie',
    nom: 'Olympie',
    nomCourt: 'Treillières',
    codeFfh: '',
    auto: false,
    couleurAlliance: COULEURS_LIGNE_48.domAllianceTreillieres,
  },
};

export const OUVERTURE_SALLES_DEFAUT = {
  samedi: {
    debut: '13:30',
    dernierCoupEnvoi: '21:00',
  },
  dimanche: {
    debut: '10:00',
    debutSiAutorise: '09:00',
    pauseDebut: '11:30',
    pauseFin: '13:00',
    dernierCoupEnvoi: '17:00',
  },
  pasMinutes: 15,
};

const TRANCHES_KM_SENIORS = [
  { maxKm: 50, samedi: { debut: '18:30', fin: '21:30' }, dimanche: { debut: '09:30', fin: '17:00' } },
  { maxKm: 120, samedi: { debut: '18:30', fin: '21:00' }, dimanche: { debut: '10:00', fin: '17:00' } },
  { maxKm: Infinity, samedi: { debut: '18:30', fin: '21:00' }, dimanche: { debut: '11:00', fin: '16:00' } },
];

const TRANCHES_KM_U16_U15 = [
  { maxKm: 50, samedi: { debut: '14:30', fin: '18:30' }, dimanche: { debut: '09:30', fin: '16:00' } },
  { maxKm: 120, samedi: { debut: '15:00', fin: '18:00' }, dimanche: { debut: '10:00', fin: '15:00' } },
  { maxKm: Infinity, samedi: { debut: '15:00', fin: '18:00' }, dimanche: { debut: '11:00', fin: '14:00' } },
];

function creerLigne3Senior(ballon = 'Ballon 2/3') {
  return {
    ballon,
    formatJeu: '2x30mn',
    dureeCreneauMin: 120,
    samedi: { debut: '18:30', fin: '21:00' },
    dimanche: { matinDebut: '09:00', matinFin: '11:30', apresMidiDebut: '13:00', apresMidiFin: '17:00' },
    tranchesKm: TRANCHES_KM_SENIORS.map((t) => ({
      maxKm: t.maxKm,
      samedi: { ...t.samedi },
      dimanche: { ...t.dimanche },
    })),
  };
}

function creerLigne3U19U17(samediDebut = '15:00') {
  return {
    ballon: 'Ballon 3',
    formatJeu: '2x30mn',
    dureeCreneauMin: 105,
    samedi: { debut: samediDebut, fin: '20:00' },
    dimanche: { matinDebut: '09:00', matinFin: '11:30', apresMidiDebut: '13:00', apresMidiFin: '17:00' },
    tranchesKm: [],
  };
}

function creerLigne3U16U15(ballon) {
  return {
    ballon,
    formatJeu: '2x25mn',
    dureeCreneauMin: 90,
    samedi: { debut: '13:30', fin: '19:00' },
    dimanche: { matinDebut: '09:00', matinFin: '11:30', apresMidiDebut: '13:00', apresMidiFin: '17:00' },
    tranchesKm: TRANCHES_KM_U16_U15.map((t) => ({
      maxKm: t.maxKm,
      samedi: { ...t.samedi },
      dimanche: { ...t.dimanche },
    })),
  };
}

function creerLigne3Jeune(ballon, formatJeu, dureeCreneauMin = 90) {
  return {
    ballon,
    formatJeu,
    dureeCreneauMin,
    samedi: { debut: '13:30', fin: '18:30' },
    dimanche: { matinDebut: '09:00', matinFin: '11:30', apresMidiDebut: '13:00', apresMidiFin: '17:00' },
    tranchesKm: [],
  };
}

function creerLigne3Ecole() {
  return {
    ballon: 'Ballon 0',
    formatJeu: 'Plateau',
    dureeCreneauMin: 150,
    samedi: { debut: '09:00', fin: '11:30' },
    dimanche: { matinDebut: '09:00', matinFin: '11:30', apresMidiDebut: '13:00', apresMidiFin: '17:00' },
    tranchesKm: [],
  };
}

/**
 * Formate la chaîne multi-ligne affichée en Ligne 3 de la matrice et dans Google Sheets.
 * @param {Object} ligne3
 * @returns {string}
 */
export function formaterTexteLigne3(ligne3) {
  if (!ligne3) return '';
  const sam = `S ${ligne3.samedi.debut.replace(':', 'h')}–${ligne3.samedi.fin.replace(':', 'h')}`;
  const dm = `${ligne3.dimanche.matinDebut.replace(':', 'h')}–${ligne3.dimanche.matinFin.replace(':', 'h')}`;
  const da = `${ligne3.dimanche.apresMidiDebut.replace(':', 'h')}–${ligne3.dimanche.apresMidiFin.replace(':', 'h')}`;
  return `${ligne3.ballon}\n${ligne3.formatJeu} (${ligne3.dureeCreneauMin} min)\n${sam}\nD ${dm} / ${da}`;
}

/**
 * Formate les tranches kilométriques associées à une Ligne 3 pour la note Google Sheets.
 * @param {Object} ligne3
 * @returns {string}
 */
export function formaterNoteTranchesKm(ligne3) {
  const tranches = ligne3?.tranchesKm || [];
  if (tranches.length === 0) return '';
  const lignes = ['Contraintes horaires par distance :'];
  let borneMin = 0;
  tranches.forEach((t) => {
    const libDist = t.maxKm === Infinity || t.maxKm === null
      ? `> ${borneMin} km`
      : borneMin === 0
        ? `<= ${t.maxKm} km`
        : `${borneMin} à ${t.maxKm} km`;
    const sam = `S ${t.samedi.debut.replace(':', 'h')}–${t.samedi.fin.replace(':', 'h')}`;
    const dim = `D ${t.dimanche.debut.replace(':', 'h')}–${t.dimanche.fin.replace(':', 'h')}`;
    lignes.push(`${libDist} : ${sam} | ${dim}`);
    borneMin = t.maxKm === Infinity || t.maxKm === null ? borneMin : t.maxKm;
  });
  return lignes.join('\n');
}

// 25 colonnes (B..Z) identiques à calendrier 26_27.xlsx
export const COLONNES_COLLECTIFS_DEFAUT = [
  {
    lettre: 'B',
    id: 'SF-1',
    libelle: 'SENIORS F1\nAlliance Chap',
    division: 'Honneur\nRégion Poule A',
    couleurEntete: COULEURS_LIGNE_48.allianceChap,
    texteEnteteNoir: false,
    estAlliance: true,
    clubPur: null,
    clubPorteur: 'chapelaine',
    sallesAutorisees: ['coutanciere', 'jahan'],
    ordreAge: 30,
    estSenior: true,
    genre: 'F',
    ligne3: creerLigne3Senior('Ballon 2'),
  },
  {
    lettre: 'C',
    id: 'SF-2',
    libelle: 'SENIORS F2\nAlliance Porterie',
    division: '1ère Division\nterritoriale Poule B',
    couleurEntete: COULEURS_LIGNE_48.alliancePorterie,
    texteEnteteNoir: false,
    estAlliance: true,
    clubPur: null,
    clubPorteur: 'porterie',
    sallesAutorisees: ['coutanciere', 'jahan'],
    ordreAge: 30,
    estSenior: true,
    genre: 'F',
    ligne3: creerLigne3Senior('Ballon 2'),
  },
  {
    lettre: 'D',
    id: 'SM-1',
    libelle: 'SENIORS M1\nAlliance Chap',
    division: 'Honneur\nRégion Poule B',
    couleurEntete: COULEURS_LIGNE_48.allianceChap,
    texteEnteteNoir: false,
    estAlliance: true,
    clubPur: null,
    clubPorteur: 'chapelaine',
    sallesAutorisees: ['coutanciere', 'jahan'],
    ordreAge: 30,
    estSenior: true,
    genre: 'M',
    ligne3: creerLigne3Senior('Ballon 3'),
  },
  {
    lettre: 'E',
    id: 'SM-2',
    libelle: 'SENIORS M2\nAlliance Treillières',
    division: '1ère Division\nPoule Basse B',
    couleurEntete: COULEURS_LIGNE_48.allianceTreilChapPort,
    texteEnteteNoir: false,
    estAlliance: true,
    allianceTreillieres: true,
    clubPur: null,
    clubPorteur: 'treillieres',
    sallesAutorisees: ['coutanciere', 'jahan'],
    ordreAge: 30,
    estSenior: true,
    genre: 'M',
    ligne3: creerLigne3Senior('Ballon 3'),
  },
  {
    lettre: 'F',
    id: 'SM-3',
    libelle: 'SENIORS M3\nAlliance Porterie',
    division: '2ème Division\nPoule Haute A',
    couleurEntete: COULEURS_LIGNE_48.alliancePorterieChapTreil,
    texteEnteteNoir: true,
    estAlliance: true,
    allianceTreillieres: true,
    clubPur: null,
    clubPorteur: 'porterie',
    sallesAutorisees: ['coutanciere', 'jahan'],
    ordreAge: 30,
    estSenior: true,
    genre: 'M',
    ligne3: creerLigne3Senior('Ballon 3'),
  },
  {
    lettre: 'G',
    id: 'SM-4',
    libelle: 'SENIORS M4\nAlliance Porterie',
    division: '3ème Division\nPoule Basse A',
    couleurEntete: COULEURS_LIGNE_48.alliancePorterieChapTreil,
    texteEnteteNoir: true,
    estAlliance: true,
    allianceTreillieres: true,
    clubPur: null,
    clubPorteur: 'porterie',
    sallesAutorisees: ['coutanciere', 'jahan'],
    ordreAge: 30,
    estSenior: true,
    genre: 'M',
    ligne3: creerLigne3Senior('Ballon 3'),
  },
  {
    lettre: 'H',
    id: 'U19M-2',
    libelle: '19 M1\nAlliance Chap',
    division: 'Honneur A\nPoule 3',
    couleurEntete: COULEURS_LIGNE_48.allianceChapTreilPort,
    texteEnteteNoir: false,
    estAlliance: true,
    allianceTreillieres: true,
    clubPur: null,
    clubPorteur: 'treillieres',
    sallesAutorisees: ['coutanciere', 'jahan'],
    ordreAge: 19,
    estSenior: false,
    genre: 'M',
    ligne3: creerLigne3U19U17('16:00'),
  },
  {
    lettre: 'I',
    id: 'U19M-1',
    libelle: '19 M2\nAlliance Treillières',
    division: 'D 3',
    couleurEntete: COULEURS_LIGNE_48.allianceTreilChapPort,
    texteEnteteNoir: false,
    estAlliance: true,
    allianceTreillieres: true,
    clubPur: null,
    clubPorteur: 'chapelaine',
    sallesAutorisees: ['coutanciere', 'jahan'],
    ordreAge: 19,
    estSenior: false,
    genre: 'M',
    ligne3: creerLigne3U19U17('15:00'),
  },
  {
    lettre: 'J',
    id: 'U17F-1',
    libelle: '17 F\nAlliance Chap',
    division: 'Région\nPoule B',
    couleurEntete: COULEURS_LIGNE_48.allianceChapTreilPort,
    texteEnteteNoir: false,
    estAlliance: true,
    allianceTreillieres: true,
    clubPur: null,
    clubPorteur: 'chapelaine',
    sallesAutorisees: ['coutanciere', 'jahan'],
    ordreAge: 17,
    estSenior: false,
    genre: 'F',
    ligne3: creerLigne3U19U17('15:00'),
  },
  {
    lettre: 'K',
    id: 'U16M-1',
    libelle: '16 M1\nAlliance Chap/Port',
    division: 'D 5',
    couleurEntete: COULEURS_LIGNE_48.allianceChap,
    texteEnteteNoir: false,
    estAlliance: true,
    clubPur: null,
    clubPorteur: 'chapelaine',
    sallesAutorisees: ['coutanciere', 'jahan'],
    ordreAge: 16,
    estSenior: false,
    genre: 'M',
    ligne3: creerLigne3U16U15('Ballon 2'),
  },
  {
    lettre: 'L',
    id: 'U16M-2',
    libelle: '16 M2\nAlliance Port/Chap',
    division: 'D 6',
    couleurEntete: COULEURS_LIGNE_48.alliancePortChap,
    texteEnteteNoir: false,
    estAlliance: true,
    clubPur: null,
    clubPorteur: 'porterie',
    sallesAutorisees: ['coutanciere', 'jahan'],
    ordreAge: 16,
    estSenior: false,
    genre: 'M',
    ligne3: creerLigne3U16U15('Ballon 2'),
  },
  {
    lettre: 'M',
    id: 'U15F-2',
    libelle: '15 F1\nAlliance Port/Chap',
    division: 'D 3',
    couleurEntete: COULEURS_LIGNE_48.allianceChap,
    texteEnteteNoir: false,
    estAlliance: true,
    clubPur: null,
    clubPorteur: 'porterie',
    sallesAutorisees: ['coutanciere', 'jahan'],
    ordreAge: 15,
    estSenior: false,
    genre: 'F',
    ligne3: creerLigne3U16U15('Ballon 2'),
  },
  {
    lettre: 'N',
    id: 'U15F-1',
    libelle: '15 F2\nAlliance Chap/Port',
    division: 'D 2',
    couleurEntete: COULEURS_LIGNE_48.alliancePortChap,
    texteEnteteNoir: false,
    estAlliance: true,
    clubPur: null,
    clubPorteur: 'chapelaine',
    sallesAutorisees: ['coutanciere', 'jahan'],
    ordreAge: 15,
    estSenior: false,
    genre: 'F',
    ligne3: creerLigne3U16U15('Ballon 1'),
  },
  {
    lettre: 'O',
    id: 'U14M-1',
    libelle: '14 M1',
    division: 'D 1',
    couleurEntete: COULEURS_LIGNE_48.chapPur,
    texteEnteteNoir: false,
    estAlliance: false,
    clubPur: 'chapelaine',
    clubPorteur: 'chapelaine',
    sallesAutorisees: ['coutanciere'],
    ordreAge: 14,
    estSenior: false,
    genre: 'M',
    ligne3: creerLigne3Jeune('Ballon 1', '2x25mn', 90),
  },
  {
    lettre: 'P',
    id: 'U14M-2',
    libelle: '14 M2',
    division: 'D 10',
    couleurEntete: COULEURS_LIGNE_48.chapPur,
    texteEnteteNoir: false,
    estAlliance: false,
    clubPur: 'chapelaine',
    clubPorteur: 'chapelaine',
    sallesAutorisees: ['coutanciere'],
    ordreAge: 14,
    estSenior: false,
    genre: 'M',
    ligne3: creerLigne3Jeune('Ballon 1', '2x25mn', 90),
  },
  {
    lettre: 'Q',
    id: 'U13F-2',
    libelle: '13 F1\nAlliance Port/Chap',
    division: 'D 2',
    couleurEntete: COULEURS_LIGNE_48.allianceChap,
    texteEnteteNoir: false,
    estAlliance: true,
    clubPur: null,
    clubPorteur: 'porterie',
    sallesAutorisees: ['coutanciere', 'jahan'],
    ordreAge: 13,
    estSenior: false,
    genre: 'F',
    ligne3: creerLigne3Jeune('Ballon 1', '3x15mn', 90),
  },
  {
    lettre: 'R',
    id: 'U13F-1',
    libelle: '13 F2\nAlliance Chap/Porterie',
    division: 'D 6',
    couleurEntete: COULEURS_LIGNE_48.alliancePortChap,
    texteEnteteNoir: false,
    estAlliance: true,
    clubPur: null,
    clubPorteur: 'chapelaine',
    sallesAutorisees: ['coutanciere', 'jahan'],
    ordreAge: 13,
    estSenior: false,
    genre: 'F',
    ligne3: creerLigne3Jeune('Ballon 1', '3x15mn', 90),
  },
  {
    lettre: 'S',
    id: 'U12M-1',
    libelle: '12 M1',
    division: 'D 9',
    couleurEntete: COULEURS_LIGNE_48.chapPur,
    texteEnteteNoir: false,
    estAlliance: false,
    clubPur: 'chapelaine',
    clubPorteur: 'chapelaine',
    sallesAutorisees: ['coutanciere'],
    ordreAge: 12,
    estSenior: false,
    genre: 'M',
    ligne3: creerLigne3Jeune('Ballon 0', '3x15mn', 90),
  },
  {
    lettre: 'T',
    id: 'U12M-2',
    libelle: '12 M2',
    division: 'D 11',
    couleurEntete: COULEURS_LIGNE_48.chapPur,
    texteEnteteNoir: false,
    estAlliance: false,
    clubPur: 'chapelaine',
    clubPorteur: 'chapelaine',
    sallesAutorisees: ['coutanciere'],
    ordreAge: 12,
    estSenior: false,
    genre: 'M',
    ligne3: creerLigne3Jeune('Ballon 0', '3x15mn', 90),
  },
  {
    lettre: 'U',
    id: 'U11F-1',
    libelle: '11 F',
    division: 'D 4',
    couleurEntete: COULEURS_LIGNE_48.chapPur,
    texteEnteteNoir: false,
    estAlliance: false,
    clubPur: 'chapelaine',
    clubPorteur: 'chapelaine',
    sallesAutorisees: ['coutanciere'],
    ordreAge: 11,
    estSenior: false,
    genre: 'F',
    ligne3: creerLigne3Jeune('Ballon 0', '4x10mn', 90),
  },
  {
    lettre: 'V',
    id: 'U11M-1',
    libelle: '11 M1',
    division: 'D 3',
    couleurEntete: COULEURS_LIGNE_48.chapPur,
    texteEnteteNoir: false,
    estAlliance: false,
    clubPur: 'chapelaine',
    clubPorteur: 'chapelaine',
    sallesAutorisees: ['coutanciere'],
    ordreAge: 11,
    estSenior: false,
    genre: 'M',
    ligne3: creerLigne3Jeune('Ballon 0', '4x10mn', 90),
  },
  {
    lettre: 'W',
    id: 'U11M-2',
    libelle: '11 M2',
    division: 'D 7',
    couleurEntete: COULEURS_LIGNE_48.chapPur,
    texteEnteteNoir: false,
    estAlliance: false,
    clubPur: 'chapelaine',
    clubPorteur: 'chapelaine',
    sallesAutorisees: ['coutanciere'],
    ordreAge: 11,
    estSenior: false,
    genre: 'M',
    ligne3: creerLigne3Jeune('Ballon 0', '4x10mn', 90),
  },
  {
    lettre: 'X',
    id: 'U11M-Porterie',
    libelle: 'U11 Mixte Porterie',
    division: 'D 6',
    couleurEntete: COULEURS_LIGNE_48.porteriePur,
    texteEnteteNoir: false,
    estAlliance: false,
    clubPur: 'porterie',
    clubPorteur: 'porterie',
    sallesAutorisees: ['jahan'],
    ordreAge: 11,
    estSenior: false,
    genre: 'X',
    ligne3: creerLigne3Jeune('Ballon 0', '4x10mn', 90),
  },
  {
    lettre: 'Y',
    id: 'Ecole-F',
    libelle: 'Ecole F',
    division: '',
    couleurEntete: COULEURS_LIGNE_48.chapPur,
    texteEnteteNoir: false,
    estAlliance: false,
    clubPur: 'chapelaine',
    clubPorteur: 'chapelaine',
    sallesAutorisees: ['coutanciere'],
    ordreAge: 9,
    estSenior: false,
    genre: 'F',
    ligne3: creerLigne3Ecole(),
  },
  {
    lettre: 'Z',
    id: 'Ecole-M',
    libelle: 'Ecole M',
    division: '',
    couleurEntete: COULEURS_LIGNE_48.chapPur,
    texteEnteteNoir: false,
    estAlliance: false,
    clubPur: 'chapelaine',
    clubPorteur: 'chapelaine',
    sallesAutorisees: ['coutanciere'],
    ordreAge: 9,
    estSenior: false,
    genre: 'X',
    ligne3: creerLigne3Ecole(),
  },
];

// Semaines de la saison 2026/2027 (lignes 4 à 45 de calendrier 26_27.xlsx)
export const SEMAINES_SAISON_DEFAUT = [
  { semaine: '2026-36', libelle: '05/06\nSEP', phase: 1, vacances: false, codeJournee: '', surchargesCategories: {}, indisponibilitesSalles: [] },
  { semaine: '2026-37', libelle: '12/13\nSEP', phase: 1, vacances: false, codeJournee: '', surchargesCategories: {}, indisponibilitesSalles: [] },
  { semaine: '2026-38', libelle: '19/20\nSEP', phase: 1, vacances: false, codeJournee: '', surchargesCategories: {}, indisponibilitesSalles: [] },
  { semaine: '2026-39', libelle: '26/27\nSEP', phase: 1, vacances: false, codeJournee: '', surchargesCategories: {}, indisponibilitesSalles: [] },
  { semaine: '2026-40', libelle: '03/04\nOCT', phase: 1, vacances: false, codeJournee: '', surchargesCategories: {}, indisponibilitesSalles: [] },
  {
    semaine: '2026-41',
    libelle: '10/11\nOCT',
    phase: 1,
    vacances: false,
    codeJournee: '',
    surchargesCategories: {},
    indisponibilitesSalles: [
      { id: 'indisp-41-volley', salle: 'coutanciere', jourSemaine: 'dimanche', debut: '09:00', fin: '13:00', motif: 'Volley 11/10' },
    ],
  },
  {
    semaine: '2026-42',
    libelle: '17/18\nOCT',
    phase: 1,
    vacances: true,
    codeJournee: 'R',
    surchargesCategories: {},
    indisponibilitesSalles: [
      { id: 'indisp-42-bad', salle: 'coutanciere', jourSemaine: 'dimanche', debut: '13:00', fin: '17:00', motif: 'BAD 18/10' },
    ],
  },
  { semaine: '2026-43', libelle: '24/25\nOCT', phase: 1, vacances: true, codeJournee: 'R', surchargesCategories: {}, indisponibilitesSalles: [] },
  { semaine: '2026-44', libelle: '31 OCT\n1er NOV', phase: 1, vacances: true, codeJournee: 'R', surchargesCategories: {}, indisponibilitesSalles: [] },
  { semaine: '2026-45', libelle: '07/08\nNOV', phase: 1, vacances: false, codeJournee: '', surchargesCategories: {}, indisponibilitesSalles: [] },
  {
    semaine: '2026-46',
    libelle: '14/15\nNOV',
    phase: 1,
    vacances: false,
    codeJournee: '',
    surchargesCategories: {},
    indisponibilitesSalles: [
      { id: 'indisp-46-volley', salle: 'coutanciere', jourSemaine: 'dimanche', debut: '09:00', fin: '13:00', motif: 'Volley 15/11' },
    ],
  },
  {
    semaine: '2026-47',
    libelle: '21/22\nNOV',
    phase: 1,
    vacances: false,
    codeJournee: '',
    surchargesCategories: {},
    indisponibilitesSalles: [
      { id: 'indisp-47-volley', salle: 'coutanciere', jourSemaine: 'dimanche', debut: '13:00', fin: '17:00', motif: 'Volley 22/11' },
    ],
  },
  { semaine: '2026-48', libelle: '28/29\nNOV', phase: 1, vacances: false, codeJournee: '', surchargesCategories: {}, indisponibilitesSalles: [] },
  { semaine: '2026-49', libelle: '05/06\nDEC', phase: 1, vacances: false, codeJournee: '', surchargesCategories: {}, indisponibilitesSalles: [] },
  {
    semaine: '2026-50',
    libelle: '12/13\nDEC',
    phase: 1,
    vacances: false,
    codeJournee: '',
    surchargesCategories: {},
    indisponibilitesSalles: [
      { id: 'indisp-50-volley', salle: 'coutanciere', jourSemaine: 'dimanche', debut: '09:00', fin: '13:00', motif: 'Volley 13/12' },
    ],
  },
  {
    semaine: '2026-51',
    libelle: '19/20\nDEC',
    phase: 1,
    vacances: true,
    codeJournee: '',
    surchargesCategories: {},
    indisponibilitesSalles: [
      { id: 'indisp-51-bad', salle: 'coutanciere', jourSemaine: 'dimanche', debut: '14:00', fin: '17:00', motif: 'BAD 20/12' },
    ],
  },
  { semaine: '2026-52', libelle: '26/27\nDEC', phase: 1, vacances: true, codeJournee: '', surchargesCategories: {}, indisponibilitesSalles: [] },
  { semaine: '2026-53', libelle: '02/03\nJAN', phase: 1, vacances: true, codeJournee: '', surchargesCategories: {}, indisponibilitesSalles: [] },
  {
    semaine: '2027-01',
    libelle: '09/10\nJAN',
    phase: 2,
    vacances: false,
    codeJournee: 'C*/R',
    surchargesCategories: {},
    indisponibilitesSalles: [
      { id: 'indisp-01-volley', salle: 'coutanciere', jourSemaine: 'dimanche', debut: '14:00', fin: '17:00', motif: 'Volley 10/01' },
    ],
  },
  {
    semaine: '2027-02',
    libelle: '16/17\nJAN',
    phase: 2,
    vacances: false,
    codeJournee: 'J1',
    surchargesCategories: {
      'SF-1': { type: 'coupe', libelle: 'Coupe Pays de Loire' },
      'SM-1': { type: 'coupe', libelle: 'Coupe Pays de Loire' },
      'SM-2': { type: 'coupe', libelle: 'Coupe Pays de Loire' },
      'SM-3': { type: 'coupe', libelle: 'Coupe Pays de Loire' },
      'SM-4': { type: 'coupe', libelle: 'Coupe Pays de Loire' },
    },
    indisponibilitesSalles: [
      { id: 'indisp-02-volley', salle: 'coutanciere', jourSemaine: 'dimanche', debut: '13:00', fin: '17:00', motif: 'Volley 17/01' },
    ],
  },
  { semaine: '2027-03', libelle: '23/24\nJAN', phase: 2, vacances: false, codeJournee: 'J2', surchargesCategories: {}, indisponibilitesSalles: [] },
  {
    semaine: '2027-04',
    libelle: '30/31\nJAN',
    phase: 2,
    vacances: false,
    codeJournee: 'J3',
    surchargesCategories: {},
    indisponibilitesSalles: [
      { id: 'indisp-04-bad', salle: 'coutanciere', jourSemaine: 'samedi', debut: '13:00', fin: '16:00', motif: 'BAD 30/01' },
    ],
  },
  { semaine: '2027-05', libelle: '06/07\nFEV', phase: 2, vacances: false, codeJournee: 'J4', surchargesCategories: {}, indisponibilitesSalles: [] },
  { semaine: '2027-06', libelle: '13/14\nFEV', phase: 2, vacances: false, codeJournee: 'J5', surchargesCategories: {}, indisponibilitesSalles: [] },
  {
    semaine: '2027-07',
    libelle: '20/21\nFEV',
    phase: 2,
    vacances: true,
    codeJournee: 'C*/R',
    surchargesCategories: {
      'SF-1': { type: 'coupe', libelle: 'Coupe Pays de Loire' },
      'SM-1': { type: 'coupe', libelle: 'Coupe' },
      'SM-2': { type: 'coupe', libelle: 'Coupe' },
      'SM-3': { type: 'coupe', libelle: 'Coupe' },
      'SM-4': { type: 'coupe', libelle: 'Coupe' },
      'U19M-1': { type: 'coupe', libelle: 'Coupe' },
      'U17F-1': { type: 'coupe', libelle: 'Coupe' },
      'U16M-1': { type: 'coupe', libelle: 'Coupe' },
      'U14M-1': { type: 'coupe', libelle: 'Coupe' },
    },
    indisponibilitesSalles: [],
  },
  { semaine: '2027-08', libelle: '27/28\nFEV', phase: 2, vacances: true, codeJournee: 'R', surchargesCategories: {}, indisponibilitesSalles: [] },
  { semaine: '2027-09', libelle: '06/07\nMARS', phase: 2, vacances: true, codeJournee: 'R', surchargesCategories: {}, indisponibilitesSalles: [] },
  { semaine: '2027-10', libelle: '13/14\nMARS', phase: 2, vacances: false, codeJournee: 'J6', surchargesCategories: {}, indisponibilitesSalles: [] },
  { semaine: '2027-11', libelle: '20/21\nMARS', phase: 2, vacances: false, codeJournee: 'J7', surchargesCategories: {}, indisponibilitesSalles: [] },
  {
    semaine: '2027-12',
    libelle: '27/28\nMARS',
    phase: 2,
    vacances: false,
    codeJournee: 'C/R',
    // Ligne 33 de calendrier 26_27.xlsx : Coupe pour Séniors et certains jeunes, relâche pour les autres
    surchargesCategories: {
      'SF-1': { type: 'coupe', libelle: 'Coupe Pays de Loire' },
      'SM-1': { type: 'coupe', libelle: 'Coupe Pays de Loire' },
      'SM-2': { type: 'coupe', libelle: 'Coupe Pays de Loire' },
      'SM-3': { type: 'coupe', libelle: 'Coupe Pays de Loire' },
      'SM-4': { type: 'coupe', libelle: 'Coupe Pays de Loire' },
      'U19M-1': { type: 'coupe', libelle: 'Coupe' },
      'U17F-1': { type: 'coupe', libelle: 'Coupe' },
      'U16M-1': { type: 'coupe', libelle: 'Coupe' },
      'U15F-1': { type: 'coupe', libelle: 'Coupe' },
      'U14M-1': { type: 'coupe', libelle: 'Coupe' },
      'U19M-2': { type: 'relache', libelle: 'R' },
      'U16M-2': { type: 'relache', libelle: 'R' },
      'U15F-2': { type: 'relache', libelle: 'R' },
      'U14M-2': { type: 'relache', libelle: 'R' },
      'U13F-1': { type: 'relache', libelle: 'R' },
      'U13F-2': { type: 'relache', libelle: 'R' },
      'U12M-1': { type: 'relache', libelle: 'R' },
      'U12M-2': { type: 'relache', libelle: 'R' },
      'U11F-1': { type: 'relache', libelle: 'R' },
      'U11M-1': { type: 'relache', libelle: 'R' },
      'U11M-2': { type: 'relache', libelle: 'R' },
      'U11M-Porterie': { type: 'relache', libelle: 'R' },
    },
    indisponibilitesSalles: [],
  },
  { semaine: '2027-13', libelle: '03/04\nAVRIL', phase: 2, vacances: false, codeJournee: 'J8', surchargesCategories: {}, indisponibilitesSalles: [] },
  { semaine: '2027-14', libelle: '10/11\nAVRIL', phase: 2, vacances: false, codeJournee: 'J9', surchargesCategories: {}, indisponibilitesSalles: [] },
  { semaine: '2027-15', libelle: '17/18\nAVRIL', phase: 2, vacances: true, codeJournee: 'C*/R', surchargesCategories: {}, indisponibilitesSalles: [] },
  {
    semaine: '2027-16',
    libelle: '24/25\nAVR',
    phase: 2,
    vacances: true,
    codeJournee: 'R',
    // Ligne 37 de calendrier 26_27.xlsx : relâche/report global en vacances
    surchargesCategories: {
      'U11M-Porterie': { type: 'relache', libelle: 'R' },
    },
    indisponibilitesSalles: [],
  },
  {
    semaine: '2027-17',
    libelle: '01/02\nMAI',
    phase: 2,
    vacances: true,
    codeJournee: 'R',
    // Ligne 38 de calendrier 26_27.xlsx : vacances/report (SM-1 joue exceptionnellement)
    surchargesCategories: {
      'U11M-Porterie': { type: 'relache', libelle: 'R' },
    },
    indisponibilitesSalles: [],
  },
  { semaine: '2027-18', libelle: '08/09\nMAI', phase: 2, vacances: false, codeJournee: 'R', surchargesCategories: {}, indisponibilitesSalles: [] },
  { semaine: '2027-19', libelle: '15/16\nMAI', phase: 2, vacances: false, codeJournee: 'J10', surchargesCategories: {}, indisponibilitesSalles: [] },
  { semaine: '2027-20', libelle: '22/23\nMAI', phase: 2, vacances: false, codeJournee: '', surchargesCategories: {}, indisponibilitesSalles: [] },
  { semaine: '2027-21', libelle: '29/30\nMAI', phase: 2, vacances: false, codeJournee: '', surchargesCategories: {}, indisponibilitesSalles: [] },
  {
    semaine: '2027-22',
    libelle: '06/07\nJUIN',
    phase: 2,
    vacances: false,
    codeJournee: 'FINALE 44',
    surchargesCategories: {
      'U11M-Porterie': { type: 'finale', libelle: 'FINALE 44' },
    },
    indisponibilitesSalles: [],
  },
  { semaine: '2027-23', libelle: '13/14\nJUIN', phase: 2, vacances: false, codeJournee: '', surchargesCategories: {}, indisponibilitesSalles: [] },
  { semaine: '2027-24', libelle: '20/21\nJUIN', phase: 2, vacances: false, codeJournee: '', surchargesCategories: {}, indisponibilitesSalles: [] },
];

/**
 * Salles réellement jouées en Phase 1 extraites de calendrier 26_27.xlsx.
 * Comble l'absence de la colonne "nom salle" dans les exports CSV "resultat" de GestHand
 * afin d'initialiser fidèlement l'équité des salles Alliance dès la Phase 2.
 */
export const SALLES_CONNUES_PHASE1 = {
  '2026-37:SM-3': 'jahan',
  '2026-37:U17F-1': 'coutanciere',
  '2026-37:U16M-1': 'coutanciere',
  '2026-38:SF-2': 'coutanciere',
  '2026-38:SM-1': 'coutanciere',
  '2026-38:SM-2': 'olympie',
  '2026-38:SM-4': 'jahan',
  '2026-38:U19M-2': 'olympie',
  '2026-38:U19M-1': 'coutanciere',
  '2026-38:U16M-2': 'jahan',
  '2026-38:U15F-2': 'jahan',
  '2026-38:U15F-1': 'coutanciere',
  '2026-39:SF-1': 'coutanciere',
  '2026-39:SM-1': 'coutanciere',
  '2026-39:SM-2': 'olympie',
  '2026-39:SM-3': 'jahan',
  '2026-39:U17F-1': 'jahan',
  '2026-39:U14M-1': 'coutanciere',
  '2026-39:U13F-2': 'coutanciere',
  '2026-39:U13F-1': 'coutanciere',
  '2026-40:SF-1': 'coutanciere',
  '2026-40:SF-2': 'jahan',
  '2026-40:SM-4': 'jahan',
  '2026-40:U17F-1': 'jahan',
  '2026-40:U16M-1': 'coutanciere',
  '2026-40:U16M-2': 'coutanciere',
  '2026-40:U15F-1': 'jahan',
  '2026-40:U13F-2': 'coutanciere',
  '2026-40:U11M-Porterie': 'jahan',
  '2026-41:SM-1': 'jahan',
  '2026-41:SM-2': 'olympie',
  '2026-41:SM-3': 'jahan',
  '2026-41:U19M-2': 'olympie',
  '2026-41:U19M-1': 'coutanciere',
  '2026-41:U15F-2': 'jahan',
  '2026-41:U14M-1': 'coutanciere',
  '2026-42:SF-1': 'coutanciere',
  '2026-45:SF-1': 'jahan',
  '2026-45:SF-2': 'coutanciere',
  '2026-45:SM-1': 'jahan',
  '2026-45:SM-2': 'olympie',
  '2026-45:SM-4': 'coutanciere',
  '2026-45:U19M-2': 'olympie',
  '2026-45:U19M-1': 'jahan',
  '2026-45:U16M-2': 'jahan',
  '2026-45:U13F-2': 'coutanciere',
  '2026-45:U13F-1': 'coutanciere',
  '2026-45:U11M-Porterie': 'jahan',
  '2026-46:SM-3': 'coutanciere',
  '2026-46:U17F-1': 'coutanciere',
  '2026-46:U16M-1': 'jahan',
  '2026-46:U14M-1': 'coutanciere',
  '2026-46:U13F-2': 'jahan',
  '2026-46:U13F-1': 'jahan',
  '2026-47:SM-1': 'coutanciere',
  '2026-47:U19M-2': 'olympie',
  '2026-47:U19M-1': 'jahan',
  '2026-47:U16M-1': 'coutanciere',
  '2026-47:U16M-2': 'jahan',
  '2026-47:U15F-2': 'jahan',
  '2026-47:U15F-1': 'coutanciere',
  '2026-47:U11M-Porterie': 'jahan',
  '2026-48:SM-1': 'jahan',
  '2026-48:SM-4': 'jahan',
  '2026-48:U15F-2': 'jahan',
  '2026-48:U13F-1': 'jahan',
  '2026-49:SF-1': 'jahan',
  '2026-49:SF-2': 'jahan',
  '2026-49:SM-2': 'olympie',
  '2026-49:SM-3': 'coutanciere',
  '2026-49:U19M-2': 'coutanciere',
  '2026-49:U19M-1': 'jahan',
  '2026-49:U15F-1': 'jahan',
  '2026-49:U14M-1': 'coutanciere',
  '2026-49:U13F-2': 'coutanciere',
  '2026-49:U13F-1': 'jahan',
  '2026-49:U12M-1': 'coutanciere',
  '2026-49:U12M-2': 'coutanciere',
  '2026-49:U11M-1': 'coutanciere',
  '2026-50:SF-2': 'jahan',
  '2026-50:SM-1': 'coutanciere',
  '2026-50:SM-4': 'jahan',
  '2026-50:U16M-1': 'coutanciere',
  '2026-50:U16M-2': 'jahan',
  '2026-50:U15F-2': 'coutanciere',
  '2026-50:U15F-1': 'jahan',
  '2026-50:U11M-Porterie': 'jahan',
  '2026-51:SF-1': 'jahan',
  '2027-01:SF-1': 'jahan',
  '2027-01:SM-1': 'jahan',
  '2027-01:U15F-1': 'coutanciere',
  '2027-01:U14M-1': 'coutanciere',
};

/**
 * Retourne une copie profonde JSON-compatible (en convertissant Infinity en null pour le stockage).
 * @param {any} valeur
 * @returns {any}
 */
function clonerPropre(valeur) {
  return JSON.parse(
    JSON.stringify(valeur, (_cle, val) => (val === Infinity ? null : val))
  );
}

/**
 * Crée la configuration initiale éditable et persistable du module Planification.
 * @returns {Object}
 */
export function creerConfigurationInitiale() {
  return {
    version: 3,
    saison: '2026-2027',
    semainePivot: SEMAINE_PIVOT_DEFAUT,
    ouvertureSalles: clonerPropre(OUVERTURE_SALLES_DEFAUT),
    colonnes: clonerPropre(COLONNES_COLLECTIFS_DEFAUT),
    semaines: clonerPropre(SEMAINES_SAISON_DEFAUT),
    sallesConnuesPhase1: { ...SALLES_CONNUES_PHASE1 },
    ajustementsEquite: {},
    decisions: {},
    propositions: {},
    liberesManuellement: {},
    planificationInitialeAutoFaite: false,
    semainesAutorisees9h: {},
    reglesConfig: {},
    derniereSync: null,
  };
}

/**
 * Normalise et migre une configuration chargée depuis localStorage ou JSON
 * pour garantir l'exclusivité Jean-Jahan des équipes Porterie et la restriction
 * stricte du solveur automatique aux seules salles La Coutancière et Jean-Jahan.
 * @param {Object|null} cfg
 * @returns {Object|null}
 */
export function normaliserConfigurationChargee(cfg) {
  if (!cfg || typeof cfg !== 'object' || !Array.isArray(cfg.colonnes) || !Array.isArray(cfg.semaines)) {
    return null;
  }

  const versionOriginale = parseInt(cfg.version) || 1;
  const copie = clonerPropre(cfg);

  copie.liberesManuellement = copie.liberesManuellement && typeof copie.liberesManuellement === 'object'
    ? copie.liberesManuellement
    : {};
  copie.decisions = copie.decisions && typeof copie.decisions === 'object' ? copie.decisions : {};
  copie.propositions = copie.propositions && typeof copie.propositions === 'object' ? copie.propositions : {};
  copie.semainesAutorisees9h = copie.semainesAutorisees9h && typeof copie.semainesAutorisees9h === 'object'
    ? copie.semainesAutorisees9h
    : {};
  copie.reglesConfig = copie.reglesConfig && typeof copie.reglesConfig === 'object' ? copie.reglesConfig : {};
  copie.semaines.forEach((sem) => {
    sem.commentaireJournee = typeof sem.commentaireJournee === 'string' ? sem.commentaireJournee : '';
  });

  copie.colonnes.forEach((col) => {
    const def = COLONNES_COLLECTIFS_DEFAUT.find((c) => c.id === col.id);
    if (!col.clubPorteur) {
      col.clubPorteur = def?.clubPorteur || (col.clubPur === 'porterie' ? 'porterie' : 'chapelaine');
    }
    if (typeof col.allianceTreillieres !== 'boolean') {
      col.allianceTreillieres = Boolean(def?.allianceTreillieres);
    }
    if (col.id === 'U17F-1' && col.division === 'Pré Région\nPoule B' && def?.division) {
      col.division = def.division;
    }
    if (col.clubPur === 'porterie') {
      col.sallesAutorisees = ['jahan'];
      return;
    }
    const filtrees = (col.sallesAutorisees || []).filter((s) => SALLES_AUTOMATIQUES.includes(s));
    col.sallesAutorisees = filtrees.length > 0
      ? filtrees
      : (col.estAlliance ? ['coutanciere', 'jahan'] : ['coutanciere']);
  });

  // Purger toute proposition automatique pointant hors des salles automatiques autorisées
  Object.keys(copie.propositions).forEach((cle) => {
    const prop = copie.propositions[cle];
    if (!prop || !SALLES_AUTOMATIQUES.includes(prop.salle)) {
      delete copie.propositions[cle];
    }
  });

  if (versionOriginale < 3) {
    copie.colonnes.forEach((col) => {
      if (/^Ecole-/.test(col.id || '')) {
        col.ligne3 = { ...(col.ligne3 || creerLigne3Ecole()), samedi: { debut: '09:00', fin: '11:30' } };
      }
    });
    copie.version = 3;
    copie.propositions = {};
    copie.planificationInitialeAutoFaite = false;
  } else {
    copie.planificationInitialeAutoFaite = Boolean(copie.planificationInitialeAutoFaite);
  }

  return copie;
}

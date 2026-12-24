/**
 * Synchronisation bidirectionnelle du module Planification avec Google Sheets
 * (même classeur GOOGLE_CONFIG.spreadsheetId que le kifekoi) et repli hors-ligne
 * via localStorage et export/import JSON.
 *
 * Onglet visuel : "Calendrier 26-27" (code couleur et bordures fidèles aux lignes 47–48).
 * Onglet technique : "_Config_Planification" (JSON découpé en blocs < 40 000 car.).
 */

import { GOOGLE_CONFIG } from '../com-hebdo/google-config.js';
import { GoogleSheets } from '../com-hebdo/google-sheets.js';
import {
  COULEURS_LIGNE_48,
  formaterNoteTranchesKm,
  formaterTexteLigne3,
} from './config-defaut.js';
import {
  formaterHoraireCourt,
  formaterTexteCellule,
  minutesVersHoraireHHMM,
  resoudreStyleCellule,
} from './modele-calendrier.js';

export const NOM_ONGLET_CALENDRIER = 'Calendrier 26-27';
export const NOM_ONGLET_CONFIG = '_Config_Planification';
export const SPREADSHEET_ID_IMPORT_PLANIFICATION = '18vH-lYEBX54Uu2dZc2Iv6q0n1yfZNN0_OfUCf0Oua88';
export const CLE_LOCAL_STORAGE = 'super-chapelaine:planification:v1';

const TAILLE_BLOC_JSON = 40000;
const NOIR_RGB = { red: 0, green: 0, blue: 0 };
const BLANC_RGB = { red: 1, green: 1, blue: 1 };

/**
 * Convertit une couleur hexadécimale (#RRGGBB) en objet couleur Google Sheets (0..1).
 * @param {string} hex
 * @returns {{ red: number, green: number, blue: number }}
 */
export function hexVersRgbSheets(hex) {
  const propre = (hex || '#FFFFFF').replace('#', '');
  if (propre.length !== 6) return { ...BLANC_RGB };
  return {
    red: parseInt(propre.slice(0, 2), 16) / 255,
    green: parseInt(propre.slice(2, 4), 16) / 255,
    blue: parseInt(propre.slice(4, 6), 16) / 255,
  };
}

/**
 * Construit une bordure Google Sheets uniforme sur les 4 côtés.
 * @param {boolean} epaisse
 * @returns {Object}
 */
function creerBordures(epaisse) {
  const cote = {
    style: epaisse ? 'SOLID_THICK' : 'SOLID',
    color: NOIR_RGB,
  };
  return { top: cote, bottom: cote, left: cote, right: cote };
}

/**
 * Construit une cellule CellData pour batchUpdate updateCells.
 * @param {string} texte
 * @param {Object} options
 * @returns {Object}
 */
function creerCelluleSheets(texte, options = {}) {
  const bg = options.fond && options.fond !== 'transparent'
    ? hexVersRgbSheets(options.fond)
    : BLANC_RGB;
  const fg = hexVersRgbSheets(options.texte || '#000000');
  const format = {
    backgroundColor: bg,
    wrapStrategy: 'WRAP',
    horizontalAlignment: options.align || 'CENTER',
    verticalAlignment: 'MIDDLE',
    textFormat: {
      foregroundColor: fg,
      bold: options.gras !== false,
      italic: Boolean(options.italique),
      strikethrough: Boolean(options.barre),
      fontSize: options.taille || 9,
    },
    borders: creerBordures(Boolean(options.bordureEpaisse)),
  };

  const cell = {
    userEnteredValue: { stringValue: texte || '' },
    userEnteredFormat: format,
  };
  if (options.note) {
    cell.note = options.note;
  }
  return cell;
}

// ===== PERSISTANCE LOCALE & JSON =====

/**
 * Sauvegarde la configuration de planification dans localStorage.
 * @param {Object} config
 */
export function sauvegarderDansLocalStorage(config) {
  try {
    localStorage.setItem(CLE_LOCAL_STORAGE, JSON.stringify(config));
  } catch (err) {
    console.warn('[Planification] Sauvegarde localStorage impossible :', err);
  }
}

/**
 * Recharge la configuration depuis localStorage (ou null si absente/invalide).
 * @returns {Object|null}
 */
export function chargerDepuisLocalStorage() {
  try {
    const brut = localStorage.getItem(CLE_LOCAL_STORAGE);
    if (!brut) return null;
    return JSON.parse(brut);
  } catch (err) {
    console.warn('[Planification] Lecture localStorage invalide :', err);
    return null;
  }
}

/**
 * Efface la sauvegarde locale de planification.
 */
export function effacerLocalStorage() {
  try {
    localStorage.removeItem(CLE_LOCAL_STORAGE);
  } catch (err) {
    console.warn('[Planification] Suppression localStorage impossible :', err);
  }
}

/**
 * Sérialise l'état de configuration en JSON lisible.
 * @param {Object} config
 * @returns {string}
 */
export function exporterEtatEnJson(config) {
  const charge = {
    ...config,
    derniereSync: config.derniereSync || new Date().toISOString(),
  };
  return JSON.stringify(charge, null, 2);
}

/**
 * Parse et valide un JSON importé par l'utilisateur.
 * @param {string} contenuJson
 * @returns {Object}
 */
export function parserEtatJson(contenuJson) {
  const objet = JSON.parse(contenuJson);
  if (!objet || typeof objet !== 'object' || !Array.isArray(objet.colonnes) || !Array.isArray(objet.semaines)) {
    throw new Error('Format JSON de planification invalide (colonnes ou semaines manquantes).');
  }
  return objet;
}

// ===== DÉCOUPAGE / RÉASSEMBLAGE POUR _Config_Planification =====

/**
 * Découpe un objet JSON en lignes de cellules < 40 000 caractères pour Google Sheets.
 * @param {Object} config
 * @returns {Array<Array<string>>}
 */
export function decouperJsonEnLignes(config) {
  const serialise = JSON.stringify(config);
  const blocs = [];
  for (let i = 0; i < serialise.length; i += TAILLE_BLOC_JSON) {
    blocs.push(serialise.slice(i, i + TAILLE_BLOC_JSON));
  }
  const horodatage = new Date().toISOString();
  const lignes = [['META', String(config.version || 1), horodatage, String(blocs.length)]];
  blocs.forEach((bloc, idx) => {
    lignes.push([`CHUNK_${idx}`, bloc]);
  });
  return lignes;
}

/**
 * Réassemble et parse l'objet de configuration lu depuis _Config_Planification.
 * @param {Array<Array<string>>} lignes
 * @returns {Object}
 */
export function reassemblerJsonDepuisLignes(lignes) {
  if (!Array.isArray(lignes) || lignes.length < 2) {
    throw new Error('Onglet _Config_Planification vide ou introuvable.');
  }
  const meta = lignes[0];
  if (meta[0] !== 'META') {
    throw new Error('En-tête META invalide dans _Config_Planification.');
  }
  const nbBlocs = parseInt(meta[3]) || 0;
  const morceaux = [];
  for (let i = 1; i < lignes.length; i++) {
    if (String(lignes[i][0] || '').startsWith('CHUNK_')) {
      morceaux.push(String(lignes[i][1] || ''));
    }
  }
  if (nbBlocs > 0 && morceaux.length !== nbBlocs) {
    throw new Error(`Configuration incomplète (${morceaux.length}/${nbBlocs} blocs reçus).`);
  }
  const texte = morceaux.join('');
  return parserEtatJson(texte);
}

// ===== CONSTRUCTION DE LA GRILLE GOOGLE SHEETS CALENDRIER 26-27 =====

/**
 * Construit les requêtes batchUpdate complètes pour styliser et remplir "Calendrier 26-27".
 * @param {number} sheetId
 * @param {Object} modele
 * @param {Object} config
 * @returns {Array<Object>}
 */
export function construireRequetesBatchCalendrier(sheetId, modele, config) {
  const colonnes = config.colonnes || [];
  const semaines = config.semaines || [];
  const rows = [];
  const totalCols = 1 + colonnes.length;

  // Ligne 1 : Divisions
  const ligne1 = [creerCelluleSheets('DIVISION', { fond: COULEURS_LIGNE_48.enteteDivision, texte: '#FFFFFF' })];
  colonnes.forEach((col) => {
    ligne1.push(
      creerCelluleSheets(col.division || '', {
        fond: col.division ? COULEURS_LIGNE_48.enteteDivision : '#FFFFFF',
        texte: col.division ? '#FFFFFF' : '#000000',
        taille: 8,
      })
    );
  });
  rows.push({ values: ligne1 });

  // Ligne 2 : Date du jour + Collectifs / couleurs d'alliance
  const aujourdhui = new Date().toLocaleDateString('fr-FR');
  const ligne2 = [creerCelluleSheets(aujourdhui, { fond: COULEURS_LIGNE_48.enteteLigne3, texte: '#FFFFFF' })];
  colonnes.forEach((col) => {
    ligne2.push(
      creerCelluleSheets(col.libelle || col.id, {
        fond: col.couleurEntete || COULEURS_LIGNE_48.chapPur,
        texte: col.texteEnteteNoir ? '#000000' : '#FFFFFF',
      })
    );
  });
  rows.push({ values: ligne2 });

  // Ligne 3 : Contraintes par catégorie (format, ballon, durée, créneaux + note km)
  const ligne3 = [
    creerCelluleSheets('Contraintes\n(Ligne 3)', { fond: COULEURS_LIGNE_48.enteteLigne3, texte: '#FFFFFF', taille: 8 }),
  ];
  colonnes.forEach((col) => {
    const noteKm = formaterNoteTranchesKm(col.ligne3);
    ligne3.push(
      creerCelluleSheets(formaterTexteLigne3(col.ligne3), {
        fond: COULEURS_LIGNE_48.enteteLigne3,
        texte: '#FFFFFF',
        taille: 8,
        note: noteKm || undefined,
      })
    );
  });
  rows.push({ values: ligne3 });

  // Lignes 4..N : Semaines de la saison
  semaines.forEach((sem) => {
    const notesIndisp = (sem.indisponibilitesSalles || [])
      .map((i) => `${i.motif || 'Indisponible'} (${i.salle}, ${i.jourSemaine} ${i.debut}–${i.fin})`)
      .join('\n');
    const commentaireJour = (sem.commentaireJournee || '').trim();
    const partiesNoteA = [];
    if (commentaireJour) partiesNoteA.push(commentaireJour);
    if (notesIndisp && notesIndisp !== commentaireJour) partiesNoteA.push(notesIndisp);
    const noteA = partiesNoteA.join('\n');
    const cellules = [
      creerCelluleSheets(sem.libelle, {
        fond: sem.vacances ? COULEURS_LIGNE_48.vacances : '#FFFFFF',
        texte: '#000000',
        note: noteA || undefined,
        taille: 8,
      }),
    ];

    colonnes.forEach((col) => {
      const cle = `${sem.semaine}:${col.id}`;
      const evt = modele.evenementsParCle?.get(cle);
      const surcharge = sem.surchargesCategories?.[col.id];

      if (evt) {
        const style = resoudreStyleCellule(evt, col);
        const texte = formaterTexteCellule(evt);
        const notes = [];
        // Les commentaires de forçage / d'inversion restent internes (_Config_Planification) : jamais exportés en note
        if (evt.statut === 'propose') {
          notes.push('[Proposition automatique non envoyée]');
        }
        if (evt.detailsTriangulaire) {
          notes.push(evt.detailsTriangulaire);
        }

        cellules.push(
          creerCelluleSheets(texte, {
            fond: style.fond,
            texte: style.texte,
            bordureEpaisse: style.bordureEpaisse,
            barre: style.barre,
            note: notes.length ? notes.join('\n\n') : undefined,
            taille: 8,
          })
        );
      } else if (surcharge) {
        let fond = '#FFFFFF';
        let texteCouleur = '#000000';
        let italique = false;
        if (surcharge.type === 'coupe') {
          texteCouleur = COULEURS_LIGNE_48.texteCoupe;
        } else if (surcharge.type === 'relache') {
          fond = sem.vacances ? COULEURS_LIGNE_48.relache : '#FFFFFF';
          texteCouleur = COULEURS_LIGNE_48.texteRelache;
          italique = true;
        } else if (surcharge.type === 'finale') {
          fond = COULEURS_LIGNE_48.coupeReport;
          texteCouleur = COULEURS_LIGNE_48.texteFinale;
        }
        cellules.push(
          creerCelluleSheets(surcharge.libelle || '', {
            fond,
            texte: texteCouleur,
            italique,
            taille: 8,
          })
        );
      } else {
        cellules.push(creerCelluleSheets('', { fond: '#FFFFFF', taille: 8 }));
      }
    });

    rows.push({ values: cellules });
  });

  // Ligne vide de séparation avant la légende
  rows.push({
    values: Array.from({ length: totalCols }, () => creerCelluleSheets('', { fond: '#FFFFFF' })),
  });

  // Ligne 47 (légende haute)
  const legende47 = Array.from({ length: totalCols }, () => creerCelluleSheets('', { fond: '#FFFFFF', taille: 8 }));
  legende47[1] = creerCelluleSheets('GYMNASES', { fond: '#FFFFFF', italique: true, taille: 8 });
  legende47[3] = creerCelluleSheets('COUTANCIERE', { fond: '#FFFFFF', taille: 8 });
  legende47[4] = creerCelluleSheets('240720570', { fond: '#FFFFFF', taille: 8 });
  legende47[10] = creerCelluleSheets('Coupe', { fond: '#FFFFFF', texte: COULEURS_LIGNE_48.texteCoupe, taille: 8 });
  legende47[11] = creerCelluleSheets('d = dimanche', {
    fond: '#FFFFFF',
    texte: COULEURS_LIGNE_48.texteDimanche,
    italique: true,
    taille: 8,
  });
  rows.push({ values: legende47 });

  // Ligne 48 (code couleur complet de référence)
  const legende48 = Array.from({ length: totalCols }, () => creerCelluleSheets('', { fond: '#FFFFFF', taille: 8 }));
  legende48[0] = creerCelluleSheets('Matches\nextérieurs', { fond: COULEURS_LIGNE_48.exterieur, taille: 8 });
  legende48[1] = creerCelluleSheets('vacances\nscolaires', { fond: COULEURS_LIGNE_48.vacances, taille: 8 });
  legende48[3] = creerCelluleSheets('MAZAIRE', { fond: '#FFFFFF', taille: 8 });
  legende48[4] = creerCelluleSheets('240720289', { fond: '#FFFFFF', taille: 8 });
  legende48[10] = creerCelluleSheets('Conclusions envoyées\nmatches à La Chap', {
    fond: '#FFFFFF',
    bordureEpaisse: true,
    gras: false,
    taille: 8,
  });
  legende48[11] = creerCelluleSheets('[V] Clubs en maillots verts\nà domicile', {
    fond: '#FFFFFF',
    gras: false,
    taille: 8,
  });
  legende48[13] = creerCelluleSheets('Matches Alliance à\nLa Chapelle', {
    fond: COULEURS_LIGNE_48.domAllianceChapelle,
    taille: 8,
  });
  legende48[14] = creerCelluleSheets('Matches Alliance à\nPorterie', {
    fond: COULEURS_LIGNE_48.domAlliancePorterie,
    taille: 8,
  });
  legende48[15] = creerCelluleSheets('Matches Alliance à\nTreillières', {
    fond: COULEURS_LIGNE_48.domAllianceTreillieres,
    taille: 8,
  });
  legende48[17] = creerCelluleSheets('Alliance Porterie\nChap / Treillières', {
    fond: COULEURS_LIGNE_48.alliancePorterieChapTreil,
    taille: 8,
  });
  legende48[18] = creerCelluleSheets('Alliance Chap Treillières / Porterie', {
    fond: COULEURS_LIGNE_48.allianceChapTreilPort,
    taille: 8,
  });
  legende48[19] = creerCelluleSheets('Alliance Treillières\nChap / Porterie', {
    fond: COULEURS_LIGNE_48.allianceTreilChapPort,
    taille: 8,
  });
  legende48[20] = creerCelluleSheets('Alliance Chap\nPorterie', {
    fond: COULEURS_LIGNE_48.allianceChap,
    texte: '#FFFFFF',
    taille: 8,
  });
  legende48[21] = creerCelluleSheets('Alliance Porterie\nChap', {
    fond: COULEURS_LIGNE_48.alliancePortChap,
    taille: 8,
  });
  rows.push({ values: legende48 });

  return [
    {
      updateSheetProperties: {
        properties: {
          sheetId,
          gridProperties: {
            frozenRowCount: 3,
            frozenColumnCount: 1,
            rowCount: Math.max(52, rows.length + 2),
            columnCount: Math.max(26, totalCols),
          },
        },
        fields: 'gridProperties(frozenRowCount,frozenColumnCount,rowCount,columnCount)',
      },
    },
    {
      updateCells: {
        start: { sheetId, rowIndex: 0, columnIndex: 0 },
        rows,
        fields: 'userEnteredValue,userEnteredFormat,note',
      },
    },
    {
      updateDimensionProperties: {
        range: { sheetId, dimension: 'COLUMNS', startIndex: 0, endIndex: 1 },
        properties: { pixelSize: 95 },
        fields: 'pixelSize',
      },
    },
    {
      updateDimensionProperties: {
        range: { sheetId, dimension: 'COLUMNS', startIndex: 1, endIndex: totalCols },
        properties: { pixelSize: 120 },
        fields: 'pixelSize',
      },
    },
  ];
}

// ===== OPÉRATIONS RÉSEAU GOOGLE SHEETS =====

async function obtenirOuCreerFeuille(token, nomFeuille, options = {}) {
  const baseUrl = `https://sheets.googleapis.com/v4/spreadsheets/${GOOGLE_CONFIG.spreadsheetId}`;
  const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
  const meta = await fetch(baseUrl, { headers }).then((r) => r.json());
  const existante = meta.sheets?.find((s) => s.properties.title === nomFeuille);

  if (existante) {
    return existante.properties.sheetId;
  }

  const r = await fetch(`${baseUrl}:batchUpdate`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      requests: [
        {
          addSheet: {
            properties: {
              title: nomFeuille,
              hidden: Boolean(options.hidden),
            },
          },
        },
      ],
    }),
  });
  const json = await r.json();
  if (!r.ok) {
    throw new Error(json.error?.message || `Impossible de créer l'onglet ${nomFeuille}.`);
  }
  return json.replies[0].addSheet.properties.sheetId;
}

/**
 * Exporte la matrice visuelle et la configuration JSON vers le classeur Google Sheets partagé.
 * @param {Object} modele
 * @param {Object} config
 * @returns {Promise<{ horodatage: string }>}
 */
export async function exporterVersGoogleSheets(modele, config) {
  const token = await GoogleSheets.authentifier();
  const baseUrl = `https://sheets.googleapis.com/v4/spreadsheets/${GOOGLE_CONFIG.spreadsheetId}`;
  const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };

  const horodatage = new Date().toISOString();
  const configSync = { ...config, derniereSync: horodatage };

  // 1. Onglet visuel "Calendrier 26-27"
  const sheetIdCal = await obtenirOuCreerFeuille(token, NOM_ONGLET_CALENDRIER, { hidden: false });
  await fetch(`${baseUrl}/values/${encodeURIComponent(NOM_ONGLET_CALENDRIER)}!A1:AZ200:clear`, {
    method: 'POST',
    headers,
  });

  const requests = construireRequetesBatchCalendrier(sheetIdCal, modele, configSync);
  const resCal = await fetch(`${baseUrl}:batchUpdate`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ requests }),
  });
  if (!resCal.ok) {
    const err = await resCal.json();
    throw new Error(err.error?.message || 'Erreur lors de la mise en forme de Calendrier 26-27.');
  }

  // 2. Onglet technique "_Config_Planification"
  await obtenirOuCreerFeuille(token, NOM_ONGLET_CONFIG, { hidden: true });
  await fetch(`${baseUrl}/values/${encodeURIComponent(NOM_ONGLET_CONFIG)}!A1:Z200:clear`, {
    method: 'POST',
    headers,
  });

  const lignesConfig = decouperJsonEnLignes(configSync);
  const resCfg = await fetch(
    `${baseUrl}/values/${encodeURIComponent(NOM_ONGLET_CONFIG)}!A1?valueInputOption=RAW`,
    {
      method: 'PUT',
      headers,
      body: JSON.stringify({ values: lignesConfig }),
    }
  );
  if (!resCfg.ok) {
    const err = await resCfg.json();
    throw new Error(err.error?.message || 'Erreur lors de la sauvegarde de _Config_Planification.');
  }

  return { horodatage };
}

function normaliserLibelleDateColA(texte) {
  return String(texte || '')
    .replace(/\[[^\]]*\]/g, ' ')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

/**
 * Extrait les commentaires/notes de la colonne A d'une feuille Google Sheets
 * (réponse GridData rowData) et les associe à chaque code semaine (ex. '2027-02').
 * @param {Array<Object>} rowData
 * @param {Array<Object>} semainesConfig
 * @returns {Object<string, string>}
 */
export function extraireNotesColonneA(rowData, semainesConfig = []) {
  const notesParSemaine = {};
  if (!Array.isArray(rowData) || !Array.isArray(semainesConfig)) return notesParSemaine;

  const mapParLibelle = new Map();
  semainesConfig.forEach((s) => {
    const cle = normaliserLibelleDateColA(s.libelle);
    if (cle) mapParLibelle.set(cle, s.semaine);
  });

  rowData.forEach((row, rowIndex) => {
    // Ignorer les 3 lignes d'en-tête (Division, Collectifs, Contraintes Ligne 3)
    if (rowIndex < 3) return;
    const cellA = row?.values?.[0];
    const note = (cellA?.note || '').trim();
    if (!note) return;

    const libNorm = normaliserLibelleDateColA(cellA?.formattedValue || '');
    let codeSemaine = libNorm ? mapParLibelle.get(libNorm) : undefined;
    if (!codeSemaine) {
      const idxSemaine = rowIndex - 3;
      if (idxSemaine >= 0 && idxSemaine < semainesConfig.length) {
        codeSemaine = semainesConfig[idxSemaine].semaine;
      }
    }
    if (codeSemaine) {
      notesParSemaine[codeSemaine] = note;
    }
  });

  return notesParSemaine;
}

/**
 * Applique les notes extraites de la colonne A dans sem.commentaireJournee.
 * @param {Object} config
 * @param {Object<string, string>} notesParSemaine
 * @returns {{ config: Object, nbNotesImportees: number }}
 */
export function appliquerNotesColonneASurConfig(config, notesParSemaine = {}) {
  const copie = JSON.parse(JSON.stringify(config));
  let nbNotesImportees = 0;
  (copie.semaines || []).forEach((sem) => {
    if (Object.hasOwn(notesParSemaine, sem.semaine)) {
      sem.commentaireJournee = notesParSemaine[sem.semaine];
      nbNotesImportees += 1;
    }
  });
  return { config: copie, nbNotesImportees };
}

/**
 * Recharge la configuration et les commentaires de la colonne A depuis le classeur d'import
 * (SPREADSHEET_ID_IMPORT_PLANIFICATION).
 * Si _Config_Planification est absent du classeur, conserve configCourante et y injecte les notes.
 * @param {Object|null} [configCourante]
 * @returns {Promise<{ config: Object, nbNotesImportees: number, sourceConfigSheets: boolean }>}
 */
export async function chargerDepuisGoogleSheets(configCourante = null) {
  const token = await GoogleSheets.authentifier();
  const baseUrl = `https://sheets.googleapis.com/v4/spreadsheets/${SPREADSHEET_ID_IMPORT_PLANIFICATION}`;
  const headers = { Authorization: `Bearer ${token}` };

  const metaRes = await fetch(`${baseUrl}?fields=sheets(properties(title,sheetId,hidden))`, { headers });
  const metaJson = await metaRes.json();
  if (!metaRes.ok) {
    throw new Error(metaJson.error?.message || 'Impossible de lire les métadonnées du Google Sheet d\'import.');
  }

  const feuilles = (metaJson.sheets || []).map((s) => s.properties);
  const ongletConfig = feuilles.find((f) => f.title === NOM_ONGLET_CONFIG);

  let configBase = null;
  let sourceConfigSheets = false;
  if (ongletConfig) {
    const resCfg = await fetch(
      `${baseUrl}/values/${encodeURIComponent(NOM_ONGLET_CONFIG)}!A1:B200`,
      { headers }
    );
    if (resCfg.ok) {
      const jsonCfg = await resCfg.json();
      configBase = reassemblerJsonDepuisLignes(jsonCfg.values || []);
      sourceConfigSheets = true;
    }
  }

  if (!configBase) {
    if (!configCourante) {
      throw new Error('Onglet _Config_Planification absent et aucune configuration locale disponible.');
    }
    configBase = JSON.parse(JSON.stringify(configCourante));
  }

  const feuilleVisuelle = feuilles.find((f) => f.title === NOM_ONGLET_CALENDRIER)
    || feuilles.find((f) => !f.hidden && f.title !== NOM_ONGLET_CONFIG)
    || null;

  if (!feuilleVisuelle) {
    return { config: configBase, nbNotesImportees: 0, sourceConfigSheets };
  }

  const plageA = `${feuilleVisuelle.title}!A1:A60`;
  const gridUrl = `${baseUrl}?ranges=${encodeURIComponent(plageA)}`
    + '&includeGridData=true&fields=sheets(data(rowData(values(formattedValue,note))))';
  const gridRes = await fetch(gridUrl, { headers });
  if (!gridRes.ok) {
    const err = await gridRes.json();
    throw new Error(err.error?.message || 'Impossible de lire les commentaires de la colonne A.');
  }
  const gridJson = await gridRes.json();
  const rowData = gridJson.sheets?.[0]?.data?.[0]?.rowData || [];
  const notesParSemaine = extraireNotesColonneA(rowData, configBase.semaines || []);
  const { config, nbNotesImportees } = appliquerNotesColonneASurConfig(configBase, notesParSemaine);

  return { config, nbNotesImportees, sourceConfigSheets };
}

// ===== VÉRIFICATION DE CONFORMITÉ EXPORT / IMPORT GOOGLE SHEETS =====

const PALETTE_LIEUX_RGB = [
  { lieu: 'exterieur', rgb: hexVersRgbSheets(COULEURS_LIGNE_48.exterieur) },
  { lieu: 'coutanciere', rgb: hexVersRgbSheets(COULEURS_LIGNE_48.domAllianceChapelle) },
  { lieu: 'jahan', rgb: hexVersRgbSheets(COULEURS_LIGNE_48.domAlliancePorterie) },
  { lieu: 'jahan', rgb: hexVersRgbSheets(COULEURS_LIGNE_48.domPorteriePur) },
  { lieu: 'olympie', rgb: hexVersRgbSheets(COULEURS_LIGNE_48.domAllianceTreillieres) },
  { lieu: 'blanc', rgb: BLANC_RGB },
  { lieu: 'nonMatch', rgb: hexVersRgbSheets(COULEURS_LIGNE_48.vacances) },
  { lieu: 'nonMatch', rgb: hexVersRgbSheets(COULEURS_LIGNE_48.relache) },
  { lieu: 'nonMatch', rgb: hexVersRgbSheets(COULEURS_LIGNE_48.coupeReport) },
];

const SEUIL_DISTANCE_RGB = 0.22;

function colonneIndexVersLettre(index) {
  let n = index;
  let resultat = '';
  while (n >= 0) {
    resultat = String.fromCharCode((n % 26) + 65) + resultat;
    n = Math.floor(n / 26) - 1;
  }
  return resultat;
}

function extraireRgbCellule(colorStyle, colorLegacy) {
  const brut = colorStyle?.rgbColor || colorLegacy || null;
  if (!brut || typeof brut !== 'object' || Object.keys(brut).length === 0) return null;
  return {
    red: Number(brut.red ?? 0),
    green: Number(brut.green ?? 0),
    blue: Number(brut.blue ?? 0),
  };
}

function classifierCouleurFondSheets(rgb, colonne) {
  if (!rgb) {
    return !colonne?.estAlliance && colonne?.clubPur === 'chapelaine' ? 'coutanciere' : null;
  }

  let meilleure = null;
  let minDist = Infinity;
  PALETTE_LIEUX_RGB.forEach((entree) => {
    const dr = rgb.red - entree.rgb.red;
    const dg = rgb.green - entree.rgb.green;
    const db = rgb.blue - entree.rgb.blue;
    const dist = Math.sqrt(dr * dr + dg * dg + db * db);
    if (dist < minDist) {
      minDist = dist;
      meilleure = entree.lieu;
    }
  });

  if (!meilleure || minDist > SEUIL_DISTANCE_RGB || meilleure === 'nonMatch') return null;
  if (meilleure === 'blanc') {
    return !colonne?.estAlliance && colonne?.clubPur === 'chapelaine' ? 'coutanciere' : null;
  }
  return meilleure;
}

function estCouleurRougeDimanche(rgb) {
  return Boolean(rgb && rgb.red >= 0.7 && rgb.green <= 0.35 && rgb.blue <= 0.35);
}

function estTexteSurchargeSansMatch(texte) {
  const norm = String(texte || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
  if (!norm) return true;
  return /^(r|relache|report|coupe(\b.*)?|finale(\b.*)?|vacances)$/.test(norm);
}

function extraireHoraireEtJourTexte(texte, estTexteRouge) {
  const re = /(?:^|[\s\n(\[])(?:(dim\.?|d)\s*)?(\d{1,2})\s*(?:([hH])\s*(\d{2})?|(:)\s*(\d{2}))(?=$|[\s\n),;\]])/i;
  const m = re.exec(String(texte || ''));
  if (!m) {
    return {
      horaire: '',
      horaireMin: null,
      jour: estTexteRouge ? 'dimanche' : '',
    };
  }
  const h = parseInt(m[2], 10);
  const min = parseInt(m[4] || m[6] || '0', 10);
  if (h < 0 || h > 23 || min < 0 || min > 59) {
    return {
      horaire: '',
      horaireMin: null,
      jour: estTexteRouge ? 'dimanche' : '',
    };
  }
  const horaireMin = h * 60 + min;
  const aPrefixeDim = Boolean(m[1]);
  return {
    horaire: minutesVersHoraireHHMM(horaireMin),
    horaireMin,
    jour: aPrefixeDim || estTexteRouge ? 'dimanche' : 'samedi',
  };
}

/**
 * Extrait les informations de planification (lieu, jour, horaire, barré) d'une cellule Google Sheets.
 * @param {Object|null} cellule
 * @param {Object} colonne
 * @returns {Object}
 */
export function extraireCelluleGrilleSheets(cellule, colonne) {
  const texte = String(cellule?.formattedValue || '').trim();
  const eff = cellule?.effectiveFormat || cellule?.userEnteredFormat || {};
  const estBarre = Boolean(eff.textFormat?.strikethrough);
  const bgRgb = extraireRgbCellule(eff.backgroundColorStyle, eff.backgroundColor);
  const fgRgb = extraireRgbCellule(eff.textFormat?.foregroundColorStyle, eff.textFormat?.foregroundColor);
  const estTexteRouge = estCouleurRougeDimanche(fgRgb);
  const { horaire, horaireMin, jour } = extraireHoraireEtJourTexte(texte, estTexteRouge);
  const lieuBrut = classifierCouleurFondSheets(bgRgb, colonne);
  const estSurcharge = !horaire
    && estTexteSurchargeSansMatch(texte)
    && lieuBrut !== 'exterieur'
    && (lieuBrut === null || (!colonne?.estAlliance && colonne?.clubPur === 'chapelaine'));
  const estVide = !texte || estSurcharge;
  const estMatchActif = !estVide && !estBarre;

  return {
    texte,
    estVide,
    estBarre,
    estMatchActif,
    lieu: estMatchActif ? lieuBrut : null,
    jour: estMatchActif ? jour : '',
    horaire: estMatchActif ? horaire : '',
    horaireMin: estMatchActif ? horaireMin : null,
  };
}

/**
 * Transforme le rowData Google Sheets en table indexée par clé "semaine:idColonne".
 * @param {Array<Object>} rowData
 * @param {Object} config
 * @returns {{ cellulesParCle: Map<string, Object>, nbSemainesLues: number }}
 */
export function extraireGrilleVerificationSheets(rowData, config) {
  const cellulesParCle = new Map();
  const colonnes = config?.colonnes || [];
  const semaines = config?.semaines || [];
  if (!Array.isArray(rowData) || colonnes.length === 0 || semaines.length === 0) {
    return { cellulesParCle, nbSemainesLues: 0 };
  }

  const mapParLibelle = new Map();
  semaines.forEach((s) => {
    const cle = normaliserLibelleDateColA(s.libelle);
    if (cle) mapParLibelle.set(cle, s.semaine);
  });

  let nbSemainesLues = 0;
  rowData.forEach((row, rowIndex) => {
    if (rowIndex < 3) return;
    const cellA = row?.values?.[0];
    const libNorm = normaliserLibelleDateColA(cellA?.formattedValue || '');
    let codeSemaine = libNorm ? mapParLibelle.get(libNorm) : undefined;
    if (!codeSemaine) {
      const idxSemaine = rowIndex - 3;
      if (idxSemaine >= 0 && idxSemaine < semaines.length) {
        codeSemaine = semaines[idxSemaine].semaine;
      }
    }
    if (!codeSemaine) return;
    nbSemainesLues += 1;

    colonnes.forEach((col, colIdx) => {
      const cellSheet = row?.values?.[colIdx + 1] || null;
      const cle = `${codeSemaine}:${col.id}`;
      cellulesParCle.set(cle, extraireCelluleGrilleSheets(cellSheet, col));
    });
  });

  return { cellulesParCle, nbSemainesLues };
}

/**
 * Charge la grille visuelle complète depuis le classeur dédié d'import (SPREADSHEET_ID_IMPORT_PLANIFICATION).
 * @param {Object} config
 * @returns {Promise<{ cellulesParCle: Map<string, Object>, nbSemainesLues: number, nomOnglet: string, horodatage: string }>}
 */
export async function chargerGrilleVerificationSheets(config) {
  const token = await GoogleSheets.authentifier();
  const baseUrl = `https://sheets.googleapis.com/v4/spreadsheets/${SPREADSHEET_ID_IMPORT_PLANIFICATION}`;
  const headers = { Authorization: `Bearer ${token}` };

  const metaRes = await fetch(`${baseUrl}?fields=sheets(properties(title,sheetId,hidden))`, { headers });
  const metaJson = await metaRes.json();
  if (!metaRes.ok) {
    throw new Error(metaJson.error?.message || 'Impossible de lire les métadonnées du Google Sheet d\'import.');
  }

  const feuilles = (metaJson.sheets || []).map((s) => s.properties);
  const feuilleVisuelle = feuilles.find((f) => f.title === NOM_ONGLET_CALENDRIER)
    || feuilles.find((f) => !f.hidden && f.title !== NOM_ONGLET_CONFIG)
    || null;
  if (!feuilleVisuelle) {
    throw new Error('Aucun onglet de calendrier visible trouvé dans le Google Sheet d\'import.');
  }

  const colonnes = config?.colonnes || [];
  const semaines = config?.semaines || [];
  const derniereCol = colonneIndexVersLettre(colonnes.length);
  const nbLignes = Math.max(50, 3 + semaines.length + 2);
  const plage = `${feuilleVisuelle.title}!A1:${derniereCol}${nbLignes}`;
  const gridUrl = `${baseUrl}?ranges=${encodeURIComponent(plage)}`
    + '&includeGridData=true'
    + '&fields=sheets(data(rowData(values(formattedValue,effectiveFormat(backgroundColor,backgroundColorStyle,textFormat(foregroundColor,foregroundColorStyle,strikethrough))))))';

  const gridRes = await fetch(gridUrl, { headers });
  if (!gridRes.ok) {
    const err = await gridRes.json();
    throw new Error(err.error?.message || 'Impossible de lire la grille du Google Sheet d\'import.');
  }
  const gridJson = await gridRes.json();
  const rowData = gridJson.sheets?.[0]?.data?.[0]?.rowData || [];
  const { cellulesParCle, nbSemainesLues } = extraireGrilleVerificationSheets(rowData, config);

  return {
    cellulesParCle,
    nbSemainesLues,
    nomOnglet: feuilleVisuelle.title,
    horodatage: new Date().toISOString(),
  };
}

function normaliserLieuComparaison(lieu) {
  if (lieu === 'mazaire') return 'coutanciere';
  return lieu || null;
}

function libelleLieuVerification(lieu) {
  if (lieu === 'exterieur') return 'Extérieur';
  if (lieu === 'coutanciere') return 'La Coutancière';
  if (lieu === 'mazaire') return 'Mazaire';
  if (lieu === 'jahan') return 'Jean Jahan';
  if (lieu === 'olympie') return 'Olympie';
  return 'Non défini';
}

function libelleJourVerification(jour) {
  if (jour === 'samedi') return 'Samedi';
  if (jour === 'dimanche') return 'Dimanche';
  return 'Non défini';
}

/**
 * Compare la planification locale avec la grille extraite du Google Sheet d'import
 * sur les critères : journée, horaire et lieu.
 * @param {Object} modele
 * @param {Object} config
 * @param {{ cellulesParCle: Map<string, Object> }} grilleSheet
 * @returns {Map<string, { cle: string, motifs: Array<string>, details: Array<string>, appli: Object, sheet: Object }>}
 */
export function comparerPlanificationAvecSheets(modele, config, grilleSheet) {
  const ecarts = new Map();
  if (!grilleSheet?.cellulesParCle) return ecarts;

  const colonnes = config?.colonnes || [];
  const semaines = config?.semaines || [];

  semaines.forEach((sem) => {
    colonnes.forEach((col) => {
      const cle = `${sem.semaine}:${col.id}`;
      const evt = modele?.evenementsParCle?.get(cle) || null;
      const cellSheet = grilleSheet.cellulesParCle.get(cle) || null;

      const appliActif = Boolean(evt && evt.statut !== 'report');
      const sheetActif = Boolean(cellSheet?.estMatchActif);

      let lieuAppli = null;
      let jourAppli = '';
      let horaireAppli = '';
      let horaireMinAppli = null;

      if (appliActif) {
        if (!evt.estDomicile) {
          lieuAppli = 'exterieur';
        } else if (evt.salleEffectif) {
          lieuAppli = evt.salleEffectif;
        } else if (!col.estAlliance && col.clubPur === 'chapelaine') {
          lieuAppli = 'coutanciere';
        }
        jourAppli = evt.jourSemaine === 'dimanche' ? 'dimanche' : evt.jourSemaine === 'samedi' ? 'samedi' : '';
        horaireAppli = evt.horaireEffectif ? formaterHoraireCourt(evt.horaireEffectif) : '';
        if (evt.horaireEffectif) {
          const m = String(evt.horaireEffectif).match(/^(\d{1,2})\s*[:hH]\s*(\d{2})/);
          if (m) horaireMinAppli = parseInt(m[1], 10) * 60 + parseInt(m[2], 10);
        }
      }

      const appli = {
        actif: appliActif,
        estDomicile: Boolean(evt?.estDomicile),
        statut: evt?.statut || '',
        lieu: lieuAppli,
        jour: jourAppli,
        horaire: horaireAppli,
        horaireMin: horaireMinAppli,
        adversaire: evt?.adversaire || '',
      };

      const sheet = {
        actif: sheetActif,
        estBarre: Boolean(cellSheet?.estBarre),
        lieu: cellSheet?.lieu || null,
        jour: cellSheet?.jour || '',
        horaire: cellSheet?.horaire ? formaterHoraireCourt(cellSheet.horaire) : '',
        horaireMin: cellSheet?.horaireMin ?? null,
        texte: cellSheet?.texte || '',
      };

      if (!appliActif && !sheetActif) return;

      const motifs = [];
      const details = [];

      if (appliActif && !sheetActif) {
        motifs.push('presence');
        const resumeAppli = `${libelleLieuVerification(appli.lieu)}, ${libelleJourVerification(appli.jour)} ${appli.horaire || '—'}`;
        details.push(
          `Match présent dans l'appli (${resumeAppli}) mais ${sheet.estBarre ? 'barré (reporté)' : 'absent'} dans le Sheet`
        );
      } else if (!appliActif && sheetActif) {
        motifs.push('presence');
        const resumeSheet = `${libelleLieuVerification(sheet.lieu)}, ${libelleJourVerification(sheet.jour)} ${sheet.horaire || '—'}`;
        details.push(
          `Match présent dans le Sheet (« ${sheet.texte.replace(/\n/g, ' ')} » — ${resumeSheet}) mais ${evt?.statut === 'report' ? 'reporté' : 'absent'} dans l'appli`
        );
      } else {
        if (normaliserLieuComparaison(appli.lieu) !== normaliserLieuComparaison(sheet.lieu)) {
          motifs.push('lieu');
          details.push(`Lieu : ${libelleLieuVerification(appli.lieu)} (appli) ≠ ${libelleLieuVerification(sheet.lieu)} (Sheet)`);
        }
        if (appli.estDomicile) {
          if (appli.jour && (appli.jour !== (sheet.jour || ''))) {
            motifs.push('journee');
            details.push(`Journée : ${libelleJourVerification(appli.jour)} (appli) ≠ ${libelleJourVerification(sheet.jour)} (Sheet)`);
          } else if (!appli.jour && sheet.jour === 'dimanche') {
            motifs.push('journee');
            details.push(`Journée : ${libelleJourVerification(appli.jour)} (appli) ≠ ${libelleJourVerification(sheet.jour)} (Sheet)`);
          }
          if ((appli.horaireMin ?? null) !== (sheet.horaireMin ?? null)) {
            motifs.push('horaire');
            details.push(`Horaire : ${appli.horaire || 'Non défini'} (appli) ≠ ${sheet.horaire || 'Non défini'} (Sheet)`);
          }
        } else {
          if (appli.jour && sheet.jour && appli.jour !== sheet.jour) {
            motifs.push('journee');
            details.push(`Journée : ${libelleJourVerification(appli.jour)} (appli) ≠ ${libelleJourVerification(sheet.jour)} (Sheet)`);
          }
          if (appli.horaireMin !== null && sheet.horaireMin !== null && appli.horaireMin !== sheet.horaireMin) {
            motifs.push('horaire');
            details.push(`Horaire : ${appli.horaire || 'Non défini'} (appli) ≠ ${sheet.horaire || 'Non défini'} (Sheet)`);
          }
        }
      }

      if (details.length > 0) {
        ecarts.set(cle, { cle, motifs, details, appli, sheet });
      }
    });
  });

  return ecarts;
}

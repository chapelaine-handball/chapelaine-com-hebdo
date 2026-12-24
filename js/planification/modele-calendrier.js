/**
 * Construction du modèle calendrier du module Planification à partir des CSV GestHand.
 * Fusionne résultats et programmes, dédoublonne par "code renc", détecte les états
 * (conclu, à planifier, forcé, proposé, extérieur, report), repère les maillots verts [V],
 * estime les distances simples (km) et calcule le bilan d'équité des salles Alliance.
 */

import { CsvParser } from '../com-hebdo/csv-parser.js';
import { DataCleaner, estNotreClub, estNotreEquipe } from '../com-hebdo/data-cleaner.js';
import { nomPoule } from '../com-hebdo/competitions.js';
import {
  COORD_COUTANCIERE,
  calculerDistanceRoutiereArKm,
  resoudreDestinationMatch,
} from '../frais-km/distances-clubs.js';
import { COULEURS_LIGNE_48, SEMAINE_PIVOT_DEFAUT } from './config-defaut.js';

/**
 * Normalise une chaîne pour les comparaisons sans accents ni casse.
 * @param {string} texte
 * @returns {string}
 */
function normaliser(texte) {
  return (texte || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/**
 * Convertit un horaire HH:MM ou HH:MM:SS ou 15h30 en minutes depuis minuit.
 * @param {string} horaire
 * @returns {number|null}
 */
export function horaireVersMinutes(horaire) {
  if (!horaire) return null;
  const m = String(horaire).trim().match(/^(\d{1,2})\s*[:hH]\s*(\d{2})/);
  if (!m) return null;
  const h = parseInt(m[1]);
  const min = parseInt(m[2]);
  if (h < 0 || h > 23 || min < 0 || min > 59) return null;
  return h * 60 + min;
}

/**
 * Convertit un nombre de minutes depuis minuit en format HH:MM.
 * @param {number} minutes
 * @returns {string}
 */
export function minutesVersHoraireHHMM(minutes) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/**
 * Formate un horaire HH:MM en format court club (ex. 19:00 → 19h, 15:30 → 15h30).
 * @param {string} horaire
 * @returns {string}
 */
export function formaterHoraireCourt(horaire) {
  if (!horaire) return '';
  const mins = horaireVersMinutes(horaire);
  if (mins === null) return horaire;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m === 0 ? `${h}h` : `${h}h${String(m).padStart(2, '0')}`;
}

/**
 * Retourne le jour de week-end ('samedi' | 'dimanche' | 'autre') d'une date JJ/MM/AAAA.
 * @param {string} dateStr
 * @returns {string}
 */
export function detecterJourSemaine(dateStr) {
  if (!dateStr) return '';
  const parts = dateStr.trim().split('/');
  if (parts.length !== 3) return '';
  const dt = new Date(parseInt(parts[2]), parseInt(parts[1]) - 1, parseInt(parts[0]));
  const j = dt.getDay();
  if (j === 6) return 'samedi';
  if (j === 0) return 'dimanche';
  return 'autre';
}

/**
 * Identifie la salle normalisée du club ('coutanciere' | 'mazaire' | 'jahan' | 'olympie' | null).
 * @param {string} nomSalle
 * @returns {string|null}
 */
export function normaliserSalleClub(nomSalle) {
  const s = normaliser(nomSalle);
  if (!s) return null;
  if (/inconnu|a\s*definir|non\s*defini/.test(s)) return null;
  if (s.includes('mazaire')) return 'mazaire';
  if (s.includes('coutanciere')) return 'coutanciere';
  if (s.includes('jahan') || s.includes('porterie')) return 'jahan';
  if (s.includes('olympie') || s.includes('marathon') || s.includes('treillieres')) return 'olympie';
  return null;
}

/**
 * Détermine si un libellé de compétition ou code poule correspond à une coupe.
 * @param {Object} ligne
 * @returns {boolean}
 */
function estMatchCoupe(ligne) {
  const comp = normaliser(ligne['competition']);
  const poule = normaliser(ligne['poule']);
  const numPoule = (ligne['num poule'] || '').trim().toUpperCase();
  return comp.includes('coupe') || poule.includes('coupe') || /[RDU]$/.test(numPoule);
}

/**
 * Détermine si une rencontre est un tournoi de détection extérieur sans club hôte explicite.
 * @param {Object} ligne
 * @returns {boolean}
 */
function estTournoiExterieurSansHote(ligne) {
  const comp = normaliser(ligne['competition']);
  const poule = normaliser(ligne['poule']);
  if (!comp.includes('tournoi') && !poule.includes('tournoi')) return false;
  if ((ligne['club hote'] || '').trim()) return false;
  const m = poule.match(/\ba\s+([a-z0-9\s\-']+)$/i);
  if (!m) return false;
  const lieu = m[1].trim();
  return !lieu.includes('chapelle') && !lieu.includes('porterie') && !lieu.includes('nantes');
}

/**
 * Détermine la distance simple (km) de l'adversaire depuis La Coutancière.
 * @param {Object} ligne
 * @param {boolean} estDomicile
 * @param {Map<string, Object>} cacheDestinations
 * @returns {number|null}
 */
function estimerDistanceSimpleKm(ligne, estDomicile, cacheDestinations) {
  const advNum = (estDomicile ? ligne['Num vis'] : ligne['Num rec']) || '';
  const advNom = (estDomicile ? ligne['club vis'] : ligne['club rec']) || '';
  if (!advNum && !advNom) return null;

  const cle = `${advNum}|${advNom}`;
  if (!cacheDestinations.has(cle)) {
    const dest = resoudreDestinationMatch({
      numRec: advNum,
      clubRec: advNom,
      codeRenc: '',
    }, new Map());
    cacheDestinations.set(cle, dest);
  }
  const dest = cacheDestinations.get(cle);
  const coord = dest?.coord;
  if (!coord || coord.lat === undefined || coord.lon === undefined) return null;
  if (coord.lat === COORD_COUTANCIERE.lat && coord.lon === COORD_COUTANCIERE.lon) {
    return null;
  }
  const kmAr = calculerDistanceRoutiereArKm(COORD_COUTANCIERE, coord);
  if (!kmAr || Number.isNaN(kmAr)) return null;
  return Math.max(1, Math.round(kmAr / 2));
}

/**
 * Retourne un identifiant de colonne pour une équipe de notre club dans une ligne CSV.
 * @param {Object} ligne
 * @param {string} nomEquipe
 * @param {string} numEquipe
 * @param {Set<string>} idsColonnes
 * @returns {string|null}
 */
function resoudreIdColonne(ligne, nomEquipe, numEquipe, idsColonnes) {
  const id = nomPoule(ligne['num poule'], ligne['poule'], nomEquipe, ligne['competition'], numEquipe);
  return idsColonnes.has(id) ? id : null;
}

/**
 * Détecte le club porteur ('treillieres' | 'porterie' | 'chapelaine') d'un événement.
 * @param {Array<Object>} sousMatchs
 * @param {Object} colonne
 * @returns {string}
 */
function detecterClubPorteur(sousMatchs, colonne) {
  const cibles = sousMatchs.filter((m) => m._cote === 'rec');
  const liste = cibles.length > 0 ? cibles : sousMatchs.filter((m) => m._estDom);
  for (const m of liste) {
    const numRec = (m['Num rec'] || '').trim();
    if (numRec === '6244085') return 'treillieres';
    if (numRec === '6244021') return 'porterie';
    if (numRec === '6244038') return 'chapelaine';
  }
  for (const m of liste) {
    const clubRec = m['club rec'] || '';
    if (/HBC\s*(?:DU\s*)?GESVRES|TREILLIERES/i.test(clubRec)) return 'treillieres';
    if (/PORTERIE/i.test(clubRec)) return 'porterie';
    if (/CHAPEL/i.test(clubRec)) return 'chapelaine';
  }
  return colonne?.clubPorteur || (colonne?.clubPur === 'porterie' ? 'porterie' : 'chapelaine');
}

/**
 * Construit le libellé court d'un événement à afficher dans une cellule du calendrier.
 * @param {Array<Object>} sousMatchs
 * @param {boolean} estDomicile
 * @param {boolean} estCoupe
 * @returns {string}
 */
function construireLibelleAdversaire(sousMatchs, estDomicile, estCoupe) {
  const premier = sousMatchs[0];
  const comp = normaliser(premier['competition']);
  const pouleBrute = premier['poule'] || '';

  if (comp.includes('ecole de hand')) {
    const hote = DataCleaner.cleanNomEquipe(premier['club hote'] || '');
    return hote ? `Plateau ${hote}` : 'Plateau École';
  }
  if (comp.includes('tournois de detection') || normaliser(pouleBrute).includes('detection')) {
    const lieu = pouleBrute.replace(/.*\bA\s+/i, '').trim();
    const propre = lieu ? DataCleaner.cleanNomEquipe(lieu) : '';
    return propre ? `Tournoi ${propre}` : 'Tournoi Détection';
  }

  const adversaires = [];
  const vus = new Set();
  sousMatchs.forEach((m) => {
    const rec = m['club rec'] || '';
    const vis = m['club vis'] || '';
    const recNous = estNotreEquipe(rec, m['Num rec']);
    const visNous = estNotreEquipe(vis, m['Num vis']);

    let nomAdv = '';
    if (recNous && visNous) {
      nomAdv = DataCleaner.cleanNomEquipe(m._cote === 'rec' ? vis : rec);
    } else if (!recNous && !visNous) {
      return;
    } else {
      const clubAdv = recNous ? vis : rec;
      const numAdv = recNous ? m['Num vis'] : m['Num rec'];
      nomAdv = estNotreEquipe(clubAdv, numAdv)
        ? nomPoule(m['num poule'], m['poule'], clubAdv, m['competition'], numAdv)
        : DataCleaner.cleanNomEquipe(clubAdv);
    }

    if (nomAdv && !vus.has(nomAdv)) {
      vus.add(nomAdv);
      adversaires.push(nomAdv);
    }
  });

  const base = adversaires.join(' / ') || (estDomicile ? 'À définir' : DataCleaner.cleanNomEquipe(premier['club hote']));
  if (estCoupe) {
    if (comp.includes('pays de la loire') || comp.includes('pdll')) {
      return `CPDL ${base}`;
    }
    if (comp.includes('coupe de france')) {
      return `CdF ${base}`;
    }
    return `Coupe ${base}`;
  }
  return base;
}

/**
 * Calcule la durée d'occupation salle effective (en minutes) d'un événement.
 * @param {Array<Object>} sousMatchs
 * @param {Object} colonne
 * @returns {number}
 */
function calculerDureeEffective(sousMatchs, colonne) {
  const horaires = sousMatchs
    .map((m) => horaireVersMinutes(m['horaire']))
    .filter((v) => v !== null)
    .sort((a, b) => a - b);

  // Plateau École de hand : mini-matchs simultanés sur terrains transversaux
  if (/ecole\s+de\s+hand/.test(normaliser(sousMatchs[0]?.['competition'] || '')) && horaires.length < 2) {
    return colonne?.ligne3?.dureeCreneauMin || 150;
  }
  if (sousMatchs.length >= 3) {
    if (horaires.length >= 2) {
      return Math.max(180, (horaires[horaires.length - 1] - horaires[0]) + 60);
    }
    return 210;
  }
  if (sousMatchs.length === 2) {
    if (horaires.length >= 2) {
      return Math.max(120, (horaires[horaires.length - 1] - horaires[0]) + 60);
    }
    return 150;
  }
  return colonne?.ligne3?.dureeCreneauMin || 90;
}

/**
 * Détermine les couleurs visuelles exactes (Ligne 48) pour un événement de cellule.
 * @param {Object} evt
 * @param {Object} colonne
 * @returns {{ fond: string, texte: string, bordureEpaisse: boolean, barre: boolean }}
 */
export function resoudreStyleCellule(evt, colonne) {
  if (!evt) {
    return { fond: 'transparent', texte: '#000000', bordureEpaisse: false, barre: false };
  }
  if (evt.statut === 'report') {
    return { fond: COULEURS_LIGNE_48.exterieur, texte: '#000000', bordureEpaisse: false, barre: true };
  }
  if (!evt.estDomicile || evt.statut === 'exterieur') {
    return {
      fond: COULEURS_LIGNE_48.exterieur,
      texte: evt.estCoupe
        ? COULEURS_LIGNE_48.texteCoupe
        : evt.jourSemaine === 'dimanche'
          ? COULEURS_LIGNE_48.texteDimanche
          : '#000000',
      bordureEpaisse: false,
      barre: false,
    };
  }

  // Match à domicile : respect strict de la convention Ligne 48
  const salleEffective = evt.salleEffectif || null;
  let fond = COULEURS_LIGNE_48.domChapelainePur;
  if (!colonne?.estAlliance) {
    if (colonne?.clubPur === 'porterie') {
      fond = COULEURS_LIGNE_48.domPorteriePur;
    } else if (evt.estEquipePorterie || salleEffective === 'jahan') {
      fond = COULEURS_LIGNE_48.domAlliancePorterie;
    } else if (salleEffective === 'olympie') {
      fond = COULEURS_LIGNE_48.domAllianceTreillieres;
    } else {
      fond = COULEURS_LIGNE_48.domChapelainePur;
    }
  } else if (salleEffective === 'coutanciere' || salleEffective === 'mazaire') {
    fond = COULEURS_LIGNE_48.domAllianceChapelle;
  } else if (salleEffective === 'jahan') {
    fond = COULEURS_LIGNE_48.domAlliancePorterie;
  } else if (salleEffective === 'olympie') {
    fond = COULEURS_LIGNE_48.domAllianceTreillieres;
  } else {
    fond = COULEURS_LIGNE_48.domChapelainePur;
  }

  let texte = '#000000';
  if (evt.jourSemaine === 'dimanche') {
    texte = COULEURS_LIGNE_48.texteDimanche;
  } else if (evt.estCoupe && !salleEffective) {
    texte = COULEURS_LIGNE_48.texteCoupe;
  }

  return {
    fond,
    texte,
    bordureEpaisse: evt.statut === 'conclu',
    barre: false,
  };
}

/**
 * Formate le texte affiché à l'intérieur d'une cellule match (web et Google Sheets).
 * @param {Object} evt
 * @returns {string}
 */
export function formaterTexteCellule(evt) {
  if (!evt) return '';
  const prefixeVert = evt.maillotVert && evt.estDomicile ? '[V] ' : '';
  const horaire = evt.horaireEffectif ? formaterHoraireCourt(evt.horaireEffectif) : '';
  const prefixeDim = evt.jourSemaine === 'dimanche' && horaire ? 'd ' : '';
  const ligne2 = horaire ? `\n${prefixeDim}${horaire}` : '';
  return `${prefixeVert}${evt.adversaire}${ligne2}`;
}

/**
 * Construit le modèle calendrier complet à partir des contenus CSV bruts.
 * @param {Array<{ nom: string, contenu: string }>} fichiersTextes
 * @param {Object} config
 * @param {{ semainePivot?: string }} options
 * @returns {Object}
 */
export function construireModeleCalendrier(fichiersTextes, config, options = {}) {
  const semainePivot = options.semainePivot || config?.semainePivot || SEMAINE_PIVOT_DEFAUT;
  const colonnesParId = new Map((config?.colonnes || []).map((c) => [c.id, c]));
  const idsColonnes = new Set(colonnesParId.keys());
  const cacheDestinations = new Map();

  // 1. Parsing, filtrage club et dédoublonnage par "code renc"
  const lignesParCode = new Map();
  let indexAuto = 0;

  (fichiersTextes || []).forEach(({ contenu }) => {
    if (!contenu) return;
    const sansBom = contenu.replace(/^\uFEFF/, '');
    const lignes = CsvParser.parse(sansBom);
    const type = CsvParser.detectType(lignes);

    lignes.forEach((ligne) => {
      const rec = ligne['club rec'] || '';
      const vis = ligne['club vis'] || '';
      const hote = ligne['club hote'] || '';
      const concerneClub = estNotreEquipe(rec, ligne['Num rec'])
        || estNotreEquipe(vis, ligne['Num vis'])
        || estNotreClub(hote);
      if (!concerneClub) return;

      const code = (ligne['code renc'] || '').trim() || `auto-${indexAuto++}`;
      const existant = lignesParCode.get(code);
      if (!existant) {
        lignesParCode.set(code, { ...ligne, _typeSource: type });
        return;
      }

      // Fusion : priorité à programme pour salle/hote/couleurs, conservation des scores
      if (type === 'programme') {
        const fusion = { ...existant };
        Object.keys(ligne).forEach((k) => {
          if (ligne[k]) fusion[k] = ligne[k];
        });
        fusion._typeSource = 'fusion';
        lignesParCode.set(code, fusion);
      } else {
        Object.keys(ligne).forEach((k) => {
          if (ligne[k] && !existant[k]) existant[k] = ligne[k];
        });
        existant._typeSource = 'fusion';
      }
    });
  });

  // Déterminer l'équipe dominante par poule (pour les matchs tiers hébergés en triangulaire)
  const compteParPoule = new Map();
  lignesParCode.forEach((l) => {
    const numPoule = l['num poule'];
    if (!numPoule) return;
    if (!compteParPoule.has(numPoule)) compteParPoule.set(numPoule, new Map());
    const map = compteParPoule.get(numPoule);
    [
      { nom: l['club rec'], num: l['Num rec'] || '' },
      { nom: l['club vis'], num: l['Num vis'] || '' },
    ].forEach(({ nom, num }) => {
      if (!nom || !estNotreEquipe(nom, num)) return;
      const cur = map.get(nom) || { count: 0, num };
      cur.count += 1;
      if (!cur.num && num) cur.num = num;
      map.set(nom, cur);
    });
  });

  const equipeDominante = new Map();
  compteParPoule.forEach((map, numPoule) => {
    const tri = [...map.entries()].sort((a, b) => b[1].count - a[1].count);
    if (tri[0]) equipeDominante.set(numPoule, { nom: tri[0][0], num: tri[0][1].num });
  });

  // 2. Projection de chaque rencontre dans la ou les colonnes de collectifs concernées
  const groupesCellules = new Map();
  const ajouterSousMatch = (semaine, idColonne, sousMatch) => {
    const cle = `${semaine}:${idColonne}`;
    if (!groupesCellules.has(cle)) {
      groupesCellules.set(cle, { semaine, idColonne, sousMatchs: [] });
    }
    groupesCellules.get(cle).sousMatchs.push(sousMatch);
  };

  lignesParCode.forEach((ligne) => {
    const semaine = (ligne['semaine'] || '').trim();
    if (!semaine) return;

    const rec = ligne['club rec'] || '';
    const vis = ligne['club vis'] || '';
    const numRec = ligne['Num rec'] || '';
    const numVis = ligne['Num vis'] || '';
    const recNous = estNotreEquipe(rec, numRec);
    const visNous = estNotreEquipe(vis, numVis);
    const estDomicileBase = estTournoiExterieurSansHote(ligne) ? false : DataCleaner.isMatchDom(ligne);

    // Cas derby entre deux de nos collectifs distincts (ex. U11M-2 vs U11M-Porterie)
    if (recNous && visNous) {
      const idRec = resoudreIdColonne(ligne, rec, numRec, idsColonnes);
      const idVis = resoudreIdColonne(ligne, vis, numVis, idsColonnes);
      if (idRec) ajouterSousMatch(semaine, idRec, { ...ligne, _cote: 'rec', _estDom: true });
      if (idVis && idVis !== idRec) {
        ajouterSousMatch(semaine, idVis, { ...ligne, _cote: 'vis', _estDom: false });
      }
      return;
    }

    let equipe = null;
    let cote = 'dom';
    if (recNous) {
      equipe = { nom: rec, num: numRec };
      cote = 'rec';
    } else if (visNous) {
      equipe = { nom: vis, num: numVis };
      cote = 'vis';
    } else {
      equipe = equipeDominante.get(ligne['num poule']) || null;
    }

    if (!equipe) return;
    const idColonne = resoudreIdColonne(ligne, equipe.nom, equipe.num, idsColonnes);
    if (!idColonne) return;

    ajouterSousMatch(semaine, idColonne, { ...ligne, _cote: cote, _estDom: estDomicileBase });
  });

  // 3. Agrégation par cellule (semaine:idColonne)
  const evenements = [];
  const evenementsParCle = new Map();
  const decisions = config?.decisions || {};
  const propositions = config?.propositions || {};
  const sallesPhase1 = config?.sallesConnuesPhase1 || {};

  groupesCellules.forEach(({ semaine, idColonne, sousMatchs }, cle) => {
    const colonne = colonnesParId.get(idColonne);
    if (!colonne) return;

    const estDomicile = sousMatchs.some((m) => m._estDom);
    const estCoupe = sousMatchs.some((m) => estMatchCoupe(m));
    const premier = sousMatchs[0];
    const codesRenc = sousMatchs.map((m) => m['code renc']).filter(Boolean);
    const adversaire = construireLibelleAdversaire(sousMatchs, estDomicile, estCoupe);
    const maillotVert = estDomicile && sousMatchs.some((m) => /vert/i.test(m['Coul. Vis'] || ''));

    const aScore = sousMatchs.some(
      (m) => (m['sc rec'] || '').trim() !== '' || (m['fdme rec'] || '').trim() !== ''
    );
    const tousReports = sousMatchs.every((m) => /forfait|report/i.test(m['Etat'] || ''));

    // Chercher une date, un horaire et une salle existants dans les sous-matchs
    const datesValides = sousMatchs.map((m) => (m['le'] || '').trim()).filter(Boolean);
    const horairesTries = sousMatchs
      .map((m) => (m['horaire'] || '').trim())
      .filter(Boolean)
      .sort((a, b) => (horaireVersMinutes(a) ?? 9999) - (horaireVersMinutes(b) ?? 9999));
    const sallesNorm = sousMatchs.map((m) => normaliserSalleClub(m['nom salle'] || '')).filter(Boolean);

    const dateExistante = datesValides[0] || '';
    const horaireExistant = horairesTries[0] || '';
    const salleExistante = sallesNorm[0] || (semaine < semainePivot ? sallesPhase1[cle] || null : null);
    const conclusionCompleteCsv = Boolean(dateExistante && horaireExistant && sallesNorm.length > 0);
    const estPasse = aScore || semaine < semainePivot;

    const decision = decisions[cle] || null;
    const proposition = propositions[cle] || null;

    let statut = 'aPlanifier';
    let verrouille = false;
    let salleEffectif = salleExistante;
    let jourSemaine = detecterJourSemaine(dateExistante);
    let horaireEffectif = horaireExistant ? horaireExistant.slice(0, 5) : '';
    let commentaire = '';
    let contraintesForcees = [];

    if (!estDomicile) {
      statut = 'exterieur';
      salleEffectif = null;
      verrouille = true;
    } else if (tousReports) {
      statut = 'report';
      verrouille = true;
    } else if (conclusionCompleteCsv || estPasse || decision?.type === 'conclu') {
      statut = 'conclu';
      verrouille = true;
      salleEffectif = salleExistante || sallesPhase1[cle] || decision?.salle || null;
      if (decision?.commentaire) commentaire = decision.commentaire;
    } else if (decision?.type === 'force') {
      statut = 'force';
      verrouille = true;
      salleEffectif = decision.salle;
      jourSemaine = decision.jourSemaine;
      horaireEffectif = decision.horaire;
      commentaire = decision.commentaire || '';
      contraintesForcees = decision.contraintesForcees || [];
    } else if (proposition) {
      statut = 'propose';
      salleEffectif = proposition.salle;
      jourSemaine = proposition.jourSemaine;
      horaireEffectif = proposition.horaire;
    }

    // Estimer la distance max des adversaires de la cellule
    const distances = sousMatchs
      .map((m) => estimerDistanceSimpleKm(m, estDomicile, cacheDestinations))
      .filter((d) => d !== null);
    const distanceKm = distances.length > 0 ? Math.max(...distances) : null;

    const estTriangulaire = sousMatchs.length > 1
      && (normaliser(premier['poule']).includes('triangulaire') || estCoupe);
    const dureeMin = calculerDureeEffective(sousMatchs, colonne);
    const hotePorterie = !colonne.estAlliance && sousMatchs.some((m) => {
      const h = (m['club hote'] || '').toUpperCase();
      const r = (m['club rec'] || '').toUpperCase();
      return (h.includes('PORTERIE') && !h.includes('CHAPEL'))
        || (!h && m._estDom && r.includes('PORTERIE') && !r.includes('CHAPEL'));
    });
    const estEquipePorterie = colonne.clubPur === 'porterie' || hotePorterie;
    const clubPorteur = detecterClubPorteur(sousMatchs, colonne);
    const estAllianceTreillieres = Boolean(colonne.allianceTreillieres)
      || sousMatchs.some((m) => /ALLIANCE\s+ERDRE\s+ET\s+GESVRES/i.test(`${m['club rec'] || ''} ${m['club vis'] || ''}`));

    const evt = {
      cle,
      semaine,
      idColonne,
      codesRenc,
      estDomicile,
      estEquipePorterie,
      clubPorteur,
      estPorteParTreillieres: clubPorteur === 'treillieres',
      estAllianceTreillieres,
      estCoupe,
      estTriangulaire,
      nbSousMatchs: sousMatchs.length,
      maillotVert,
      adversaire,
      competition: premier['competition'] || '',
      poule: premier['poule'] || '',
      dateExistante,
      horaireExistant,
      salleExistante,
      statut,
      verrouille,
      salleEffectif,
      jourSemaine,
      horaireEffectif,
      dureeMin,
      distanceKm,
      commentaire,
      contraintesForcees,
      coulVis: sousMatchs.map((m) => m['Coul. Vis']).filter(Boolean).join(', '),
      detailsTriangulaire: estTriangulaire
        ? sousMatchs
          .map((m) => {
            const h = formaterHoraireCourt(m['horaire']);
            return `${DataCleaner.cleanNomEquipe(m['club rec'])} vs ${DataCleaner.cleanNomEquipe(m['club vis'])}${h ? ` (${h})` : ''}`;
          })
          .join('\n')
        : '',
    };

    evenements.push(evt);
    evenementsParCle.set(cle, evt);
  });

  const bilanEquite = calculerBilanEquiteSalles(evenements, config);

  return {
    evenements,
    evenementsParCle,
    bilanEquite,
    stats: {
      nbRencontresUniques: lignesParCode.size,
      nbEvenements: evenements.length,
      nbConclus: evenements.filter((e) => e.statut === 'conclu').length,
      nbAPlanifier: evenements.filter((e) => e.statut === 'aPlanifier').length,
      nbProposes: evenements.filter((e) => e.statut === 'propose').length,
      nbForces: evenements.filter((e) => e.statut === 'force').length,
      nbExterieurs: evenements.filter((e) => e.statut === 'exterieur').length,
    },
  };
}

/**
 * Calcule les compteurs d'équité de répartition des salles pour chaque collectif Alliance.
 * @param {Array<Object>} evenements
 * @param {Object} config
 * @returns {Array<Object>}
 */
export function calculerBilanEquiteSalles(evenements, config) {
  const sallesIds = ['coutanciere', 'jahan', 'olympie'];
  const ajustements = config?.ajustementsEquite || {};

  return (config?.colonnes || []).map((col) => {
    const realise = { coutanciere: 0, jahan: 0, olympie: 0 };
    const propose = { coutanciere: 0, jahan: 0, olympie: 0 };
    const total = { coutanciere: 0, jahan: 0, olympie: 0 };
    let domicileRealise = 0;
    let domicilePropose = 0;
    let exterieur = 0;

    const ajCol = ajustements[col.id] || {};
    sallesIds.forEach((s) => {
      const val = parseInt(ajCol[s]) || 0;
      realise[s] += val;
    });

    evenements.forEach((evt) => {
      if (evt.idColonne !== col.id || evt.statut === 'report') return;

      if (evt.jourSemaine === 'dimanche') {
        if (evt.estDomicile) {
          if (evt.statut === 'conclu') {
            domicileRealise += 1;
          } else if (evt.statut === 'force' || evt.statut === 'propose') {
            domicilePropose += 1;
          }
        } else {
          exterieur += 1;
        }
      }

      if (!evt.estDomicile) return;
      const salle = evt.salleEffectif;
      if (!salle || !(salle in realise)) return;
      if (evt.statut === 'conclu') {
        realise[salle] += 1;
      } else if (evt.statut === 'force' || evt.statut === 'propose') {
        propose[salle] += 1;
      }
    });

    sallesIds.forEach((s) => {
      total[s] = realise[s] + propose[s];
    });

    const domicile = domicileRealise + domicilePropose;

    return {
      idColonne: col.id,
      libelle: col.libelle.replace(/\n/g, ' — '),
      estAlliance: Boolean(col.estAlliance),
      sallesAutorisees: [...col.sallesAutorisees],
      realise,
      propose,
      total,
      dimanche: {
        domicileRealise,
        domicilePropose,
        domicile,
        exterieur,
        total: domicile + exterieur,
      },
    };
  });
}

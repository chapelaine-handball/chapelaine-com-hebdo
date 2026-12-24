/**
 * Module Frais kilométriques & Abandon de frais (article 200 du CGI).
 * Permet de sélectionner ses collectifs, de cocher les déplacements passés
 * à l'extérieur, de calculer les distances depuis l'adresse de départ
 * (La Coutancière par défaut) selon le barème officiel de l'État, et de
 * télécharger la déclaration PDF (.pdf) avec l'en-tête officielle du club.
 */

import { CsvParser } from '../com-hebdo/csv-parser.js';
import { DataCleaner, estNotreClub, estNotreEquipe } from '../com-hebdo/data-cleaner.js';
import { nomPoule } from '../com-hebdo/competitions.js';
import { TYPES_VEHICULES, calculerMontantBareme } from './bareme-etat.js';
import {
  ADRESSE_COUTANCIERE_DEFAUT,
  ADRESSE_JEAN_JAHAN_DEFAUT,
  COORD_COUTANCIERE,
  COORD_JEAN_JAHAN,
  calculerDistanceRoutiereArKm,
  resoudreDestinationMatch,
  geocoderAdresse,
} from './distances-clubs.js';
import { genererDocumentAbandonPdf } from './generateur-abandon-pdf.js';

const FICHIERS_CSV_DEFAUT = [
  'assets/csv/export-0.csv',
  'assets/csv/export-1.csv',
  'assets/csv/export-2.csv',
  'assets/csv/export-3.csv',
  'assets/csv/export-4.csv',
  'assets/csv/export-5.csv',
];

const ANNEE_CIVILE_MIN = 2026;

const CLUBS_FRAIS_KM = {
  chapelaine: {
    id: 'chapelaine',
    nom: 'La Chapelaine Handball',
    adresseDefaut: ADRESSE_COUTANCIERE_DEFAUT,
    coordDefaut: COORD_COUTANCIERE,
    libelleAdresseLabel: 'Adresse de départ (par défaut : La Coutancière — La Chapelle-sur-Erdre)',
    libelleBoutonReset: 'La Coutancière',
    villeSignature: 'La Chapelle-sur-Erdre',
    contactEnvoi: 'P.A. Dewitte',
    utiliseBanniereChapelaine: true,
    logoPdf: null,
  },
  porterie: {
    id: 'porterie',
    nom: 'Porterie Handball',
    adresseDefaut: ADRESSE_JEAN_JAHAN_DEFAUT,
    coordDefaut: COORD_JEAN_JAHAN,
    libelleAdresseLabel: 'Adresse de départ (par défaut : Salle Jean Jahan — Nantes)',
    libelleBoutonReset: 'Salle Jean Jahan',
    villeSignature: 'Nantes',
    contactEnvoi: 'Grégoire Decamp',
    utiliseBanniereChapelaine: false,
    logoPdf: 'assets/img/logo-porterie-handball.png',
  },
};

const etat = {
  deplacements: [],                    // Tous les matchs passés à l'extérieur (>= 2026, hors tournois/triangulaires)
  anneesDisponibles: [],               // Années civiles disponibles (>= 2026), triées décroissantes
  anneeSelectionnee: null,             // Année civile active pour la génération de l'attestation
  saisonsDisponibles: [],              // Saisons disponibles pour l'année civile active
  saisonsSelectionnees: new Set(),
  collectifsDisponiblesParSaison: new Map(),   // saison -> string[] triés
  collectifsSelectionnesParSaison: new Map(),  // saison -> Set<string>
  clubSelectionne: 'chapelaine',
  adressePersonnalisee: false,
  coordDepart: { ...COORD_COUTANCIERE },
  adresseDepart: ADRESSE_COUTANCIERE_DEFAUT,
};

/**
 * Retourne la configuration du club bénéficiaire actuellement sélectionné.
 * @returns {Object}
 */
function obtenirClubActif() {
  return CLUBS_FRAIS_KM[etat.clubSelectionne] || CLUBS_FRAIS_KM.chapelaine;
}

/**
 * Indique si l'adresse saisie correspond à l'une des adresses par défaut des clubs (ou est vide).
 * @param {string} texte
 * @returns {boolean}
 */
function estAdresseParDefaut(texte) {
  const propre = (texte || '').trim();
  if (!propre) return true;
  return propre === ADRESSE_COUTANCIERE_DEFAUT || propre === ADRESSE_JEAN_JAHAN_DEFAUT;
}

/**
 * Normalise un texte sans accents ni casse pour les comparaisons métier.
 * @param {string} texte
 * @returns {string}
 */
function normaliserTexte(texte) {
  return (texte || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/**
 * Indique si une rencontre appartient à un tournoi ou une triangulaire à exclure de Frais km
 * (tout en conservant les tours de Coupe Pays de la Loire dont la poule mentionne « tournoi »).
 * @param {string} poule
 * @param {string} competition
 * @returns {boolean}
 */
function estTournoiOuTriangulaireExclu(poule, competition) {
  const pouleNorm = normaliserTexte(poule);
  const compNorm = normaliserTexte(competition);

  if (pouleNorm.includes('triangulaire') || compNorm.includes('triangulaire')) {
    return true;
  }
  if (compNorm.includes('ecole de hand') || compNorm.includes('tournoi')) {
    return true;
  }
  if (pouleNorm.includes('tournoi') && !compNorm.includes('coupe')) {
    return true;
  }
  return false;
}

/**
 * Détermine la saison sportive (septembre à juin) d'une date, ou null en juillet/août.
 * @param {Date} dateObj
 * @returns {string|null}
 */
function determinerSaison(dateObj) {
  if (!(dateObj instanceof Date) || isNaN(dateObj.getTime())) return null;
  const mois = dateObj.getMonth() + 1;
  const annee = dateObj.getFullYear();

  if (mois >= 9) return `${annee}/${annee + 1}`;
  if (mois <= 6) return `${annee - 1}/${annee}`;
  return null;
}

/**
 * Détermine la clé de puce de sélection (regroupement par catégorie pour les jeunes,
 * maintien des collectifs séparés pour les Séniors).
 * @param {string} collectif
 * @param {string} poule
 * @param {string} competition
 * @returns {string}
 */
function determinerCategorieFiltre(collectif, poule, competition) {
  for (const source of [collectif, poule, competition]) {
    const matchJeune = (source || '').toUpperCase().match(/\b(U\d+[FM])(?:PL|[-_\s]|$)/);
    if (matchJeune) return matchJeune[1];
  }

  const colMaj = (collectif || '').trim().toUpperCase();
  if (/^S[FM]-\d+/.test(colMaj)) return colMaj;

  // Repli pour les poules Séniors des saisons antérieures non mappées dans POULES
  const compPoule = `${normaliserTexte(competition)} ${normaliserTexte(poule)}`;
  if (compPoule.includes('honfpl') || compPoule.includes('hfpl')) return 'SF-1';
  if (compPoule.includes('d1fpl')) return 'SF-2';
  if (compPoule.includes('hmpl')) return 'SM-1';
  if (compPoule.includes('1dtm')) return 'SM-2';
  if (compPoule.includes('2dtm')) return 'SM-3';
  if (compPoule.includes('3dtm')) return 'SM-4';

  return collectif || poule || '';
}

/**
 * Extrait un nom court lisible de notre équipe (club + numéro éventuel) depuis le libellé GestHand.
 * @param {string} nomBrut
 * @param {string} numClub
 * @returns {string}
 */
function formaterNomNotreEquipe(nomBrut, numClub = '') {
  const avantEntente = (nomBrut || '').split('*')[0].trim();
  const sansPrefixe = avantEntente
    .replace(/^((?:HAU\w*|PRU\w*|HON[MF]?\w*|\d*DT[MF]\w*|D\d+[MF]\w*|U\d+[MF]\w*|ENT\.?)\s*[-–]?\s*)+/gi, '')
    .replace(/\s*-\s*U\d+[MF]\b/gi, '')
    .replace(/\s+\d[MFmf](\.\d[MFmf])*/g, '')
    .trim();

  const matchNumero = sansPrefixe.match(/\s+(\d+)$/);
  const numero = matchNumero ? ` ${matchNumero[1]}` : '';
  const maj = sansPrefixe.toUpperCase();
  const num = (numClub || '').trim();

  if (maj.includes('CHAPELAIN') || num === '6244038') return `La Chapelaine${numero}`;
  if (maj.includes('PORTERIE') || num === '6244021') return `Porterie${numero}`;
  if (maj.includes('GESVRES') || num === '6244085') return `HBC Gesvres${numero}`;
  if (maj.includes('ALLIANCE ERDRE')) return `Alliance Erdre & Gesvres${numero}`;

  return DataCleaner.cleanNomEquipe(nomBrut) || avantEntente || 'La Chapelaine';
}

/**
 * Retourne un libellé court de coupe pour contextualiser un match de coupe.
 * @param {string} competition
 * @param {string} categorieFiltre
 * @returns {string}
 */
function formaterLibelleCoupe(competition, categorieFiltre) {
  const compNorm = normaliserTexte(competition);
  if (!compNorm.includes('coupe')) return '';
  if (compNorm.includes('coupe de france') && compNorm.includes('regionale')) return 'Coupe de France Rég.';
  if (compNorm.includes('coupe de france') && compNorm.includes('departementale')) return 'Coupe de France Dép.';
  if (compNorm.includes('pays de la loire') && compNorm.includes('regionale')) return 'Coupe PDLL Rég.';
  if (compNorm.includes('pays de la loire') && compNorm.includes('departementale')) return 'Coupe PDLL Dép.';
  return categorieFiltre ? `Coupe ${categorieFiltre}` : 'Coupe';
}

/**
 * Compare deux noms de collectifs par catégorie d'âge croissante (U11F -> U19M -> SF-1..SM-4).
 * @param {string} a
 * @param {string} b
 * @returns {number}
 */
function comparerCollectifs(a, b) {
  const rang = nom => {
    const p = (nom || '').trim().toUpperCase();
    const matchJeune = p.match(/^U(\d+)([FM]?)/);
    if (matchJeune) {
      const genre = matchJeune[2] === 'F' ? 0 : (matchJeune[2] === 'M' ? 0.5 : 0.9);
      return parseInt(matchJeune[1], 10) + genre;
    }
    if (p.startsWith('SF')) return 100;
    if (p.startsWith('SM')) return 110;
    return 200;
  };
  const diff = rang(a) - rang(b);
  if (diff !== 0) return diff;
  return (a || '').localeCompare(b || '', 'fr', { numeric: true });
}

/**
 * Convertit une date "JJ/MM/AAAA" en objet Date à 00:00:00 (ou null si invalide).
 * @param {string} dateStr
 * @returns {Date|null}
 */
function parserDateFr(dateStr) {
  const propre = (dateStr || '').trim();
  if (!propre) return null;
  const morceaux = propre.split('/');
  if (morceaux.length !== 3) return null;
  const [jour, mois, annee] = morceaux.map(Number);
  if (!jour || !mois || !annee) return null;
  const d = new Date(annee, mois - 1, jour);
  d.setHours(0, 0, 0, 0);
  return isNaN(d.getTime()) ? null : d;
}

/**
 * Identifie notre équipe dominante par poule sur un ensemble de lignes CSV.
 * @param {Object[]} lignes
 * @returns {Map<string, { nom: string, num: string }>}
 */
function notreEquipeParPoule(lignes) {
  const compte = new Map();
  lignes.forEach(l => {
    const poule = l['num poule'];
    if (!poule) return;
    if (!compte.has(poule)) compte.set(poule, new Map());
    const c = compte.get(poule);
    [
      { nom: l['club rec'], num: l['Num rec'] || '' },
      { nom: l['club vis'], num: l['Num vis'] || '' },
    ].forEach(({ nom, num }) => {
      if (!nom) return;
      const existant = c.get(nom) || { count: 0, num };
      existant.count += 1;
      if (!existant.num && num) existant.num = num;
      c.set(nom, existant);
    });
  });

  const nous = new Map();
  compte.forEach((c, poule) => {
    const [nom, info] = [...c].sort((a, b) =>
      b[1].count - a[1].count
      || Number(estNotreEquipe(b[0], b[1].num)) - Number(estNotreEquipe(a[0], a[1].num))
    )[0] || [];
    if (nom && estNotreEquipe(nom, info?.num)) {
      nous.set(poule, { nom, num: info.num || '' });
    }
  });
  return nous;
}

/**
 * Extrait et fusionne tous les déplacements passés à l'extérieur depuis une liste de lots de lignes CSV.
 * @param {Object[][]} lotsLignes
 */
function extraireDeplacementsPassesExterieur(lotsLignes) {
  const aujourdhui = new Date();
  aujourdhui.setHours(0, 0, 0, 0);

  // 1. Collecter les salles et communes connues dans les CSV Programme
  const sallesParRenc = new Map();
  const sallesParClub = new Map();

  lotsLignes.forEach(lignes => {
    lignes.forEach(l => {
      const ville = (l['Ville'] || '').trim();
      const cp = (l['CP'] || '').trim();
      const salle = (l['nom salle'] || '').trim();
      const codeRenc = (l['code renc'] || '').trim();
      const numRec = (l['Num rec'] || '').trim();

      if (ville || salle) {
        const info = { ville, cp, salle };
        if (codeRenc) sallesParRenc.set(codeRenc, info);
        if (numRec && !sallesParClub.has(numRec)) sallesParClub.set(numRec, info);
      }
    });
  });

  // 2. Parcourir les lignes pour retenir uniquement les matchs à l'extérieur dans le passé (hors tournois/triangulaires)
  const rencontresVues = new Set();
  const deplacements = [];

  lotsLignes.forEach(lignesBrutes => {
    const lignes = lignesBrutes.filter(l =>
      estNotreEquipe(l['club rec'], l['Num rec'])
      || estNotreEquipe(l['club vis'], l['Num vis'])
      || estNotreClub(l['club hote'])
    );
    const nousParPoule = notreEquipeParPoule(lignes);

    lignes.forEach(l => {
      const dateStr = (l['le'] || '').trim();
      const dateObj = parserDateFr(dateStr);
      if (!dateObj || dateObj >= aujourdhui) return;

      const anneeCivile = dateObj.getFullYear();
      if (anneeCivile < ANNEE_CIVILE_MIN) return;

      const saison = determinerSaison(dateObj);
      if (!saison) return;

      const pouleBrute = (l['poule'] || '').trim();
      const competition = (l['competition'] || '').trim();
      if (estTournoiOuTriangulaireExclu(pouleBrute, competition)) return;

      const rec = (l['club rec'] || '').trim();
      const vis = (l['club vis'] || '').trim();
      const numRec = (l['Num rec'] || '').trim();
      const numVis = (l['Num vis'] || '').trim();
      if (!rec && !vis) return;

      // Identifier si le match est à domicile ou à l'extérieur
      const estDomicile = DataCleaner.isMatchDom(l);
      if (estDomicile) return;
      // En fichier Résultats sans "club hote", vérifier aussi que le recevant n'est pas notre équipe
      if (estNotreEquipe(rec, numRec)) return;

      const codeRenc = (l['code renc'] || '').trim();
      if (codeRenc) {
        if (rencontresVues.has(codeRenc)) return;
        rencontresVues.add(codeRenc);
      }

      // Identifier notre équipe et le collectif
      const recEstNous = estNotreEquipe(rec, numRec);
      const visEstNous = estNotreEquipe(vis, numVis);
      const notreEq = (visEstNous && !recEstNous)
        ? { nom: vis, num: numVis }
        : (recEstNous && !visEstNous)
          ? { nom: rec, num: numRec }
          : (nousParPoule.get(l['num poule']) || { nom: vis, num: numVis });

      const collectifNomme = nomPoule(
        l['num poule'],
        pouleBrute,
        notreEq.nom,
        competition,
        notreEq.num
      );
      if (!collectifNomme) return;

      const categorieFiltre = determinerCategorieFiltre(collectifNomme, pouleBrute, competition);
      const estSenior = /^S[FM]-\d+$/i.test(categorieFiltre);
      const notreEquipe = formaterNomNotreEquipe(notreEq.nom, notreEq.num);
      const libelleCoupe = formaterLibelleCoupe(competition, categorieFiltre);

      let collectif;
      let detailCollectif;
      if (estSenior) {
        if (libelleCoupe) {
          collectif = normaliserTexte(pouleBrute).startsWith('coupe')
            ? pouleBrute
            : (pouleBrute ? `${libelleCoupe} — ${pouleBrute}` : libelleCoupe);
        } else {
          collectif = pouleBrute || collectifNomme;
        }
        detailCollectif = notreEquipe;
      } else {
        collectif = collectifNomme;
        const partiesDetail = [notreEquipe];
        if (libelleCoupe) {
          partiesDetail.push(pouleBrute ? `${libelleCoupe} (${pouleBrute})` : libelleCoupe);
        } else if (pouleBrute && normaliserTexte(pouleBrute) !== normaliserTexte(collectif)) {
          partiesDetail.push(pouleBrute);
        }
        detailCollectif = partiesDetail.filter(Boolean).join(' · ');
      }
      const collectifDocx = detailCollectif ? `${collectif} (${detailCollectif})` : collectif;

      const adversaire = DataCleaner.cleanNomEquipe(rec);

      const infoCsv = sallesParRenc.get(codeRenc) || sallesParClub.get(numRec) || {};
      const dest = resoudreDestinationMatch({
        numRec,
        clubRec: rec,
        adversaire,
        villeCsv: (l['Ville'] || infoCsv.ville || '').trim(),
        cpCsv: (l['CP'] || infoCsv.cp || '').trim(),
        salleCsv: (l['nom salle'] || infoCsv.salle || '').trim(),
      });

      const dateISO = DataCleaner.toISO(dateStr);
      const kmAr = calculerDistanceRoutiereArKm(etat.coordDepart, dest.coord);

      deplacements.push({
        id: codeRenc || `${dateISO}-${collectif}-${numRec}`,
        dateStr,
        dateISO,
        anneeCivile,
        saison,
        horaire: DataCleaner.formatHeure(l['horaire']),
        collectif,
        categorieFiltre,
        notreEquipe,
        detailCollectif,
        collectifDocx,
        adversaire,
        lieu: dest.lieu,
        coord: dest.coord,
        kmAr,
        kmPersonnalise: false,
        coche: false,
      });
    });
  });

  // Trier par date croissante puis par collectif
  deplacements.sort((a, b) =>
    a.dateISO.localeCompare(b.dateISO)
    || comparerCollectifs(a.collectif, b.collectif)
  );

  etat.deplacements = deplacements;

  const setAnnees = new Set(deplacements.map(d => d.anneeCivile));
  etat.anneesDisponibles = [...setAnnees].sort((a, b) => b - a);

  if (etat.anneesDisponibles.length === 1) {
    etat.anneeSelectionnee = etat.anneesDisponibles[0];
  } else if (etat.anneesDisponibles.length > 1) {
    if (!setAnnees.has(etat.anneeSelectionnee)) {
      etat.anneeSelectionnee = null;
    }
  } else {
    etat.anneeSelectionnee = null;
  }

  synchroniserSaisonsEtCollectifsPourAnnee();
}

/**
 * Met à jour les saisons et collectifs disponibles pour l'année civile sélectionnée.
 */
function synchroniserSaisonsEtCollectifsPourAnnee() {
  const deplacementsAnnee = etat.anneeSelectionnee
    ? etat.deplacements.filter(d => d.anneeCivile === etat.anneeSelectionnee)
    : [];

  const setSaisons = new Set(deplacementsAnnee.map(d => d.saison));
  etat.saisonsDisponibles = [...setSaisons].sort((a, b) => b.localeCompare(a, 'fr'));

  // Conserver les saisons valides pour cette année ; sinon activer la plus récente
  etat.saisonsSelectionnees.forEach(s => {
    if (!setSaisons.has(s)) etat.saisonsSelectionnees.delete(s);
  });
  if (etat.saisonsSelectionnees.size === 0 && etat.saisonsDisponibles.length > 0) {
    etat.saisonsSelectionnees.add(etat.saisonsDisponibles[0]);
  }

  // Construire les collectifs disponibles par saison et purger les sélections obsolètes
  const nouveauxDisponiblesParSaison = new Map();
  etat.saisonsDisponibles.forEach(saison => {
    const categoriesSaison = new Set(
      deplacementsAnnee.filter(d => d.saison === saison).map(d => d.categorieFiltre)
    );
    nouveauxDisponiblesParSaison.set(saison, [...categoriesSaison].sort(comparerCollectifs));

    const selectionExistante = etat.collectifsSelectionnesParSaison.get(saison);
    if (selectionExistante) {
      selectionExistante.forEach(cat => {
        if (!categoriesSaison.has(cat)) selectionExistante.delete(cat);
      });
    }
  });
  etat.collectifsDisponiblesParSaison = nouveauxDisponiblesParSaison;

  etat.collectifsSelectionnesParSaison.forEach((_, saison) => {
    if (!setSaisons.has(saison)) etat.collectifsSelectionnesParSaison.delete(saison);
  });
}

/**
 * Retourne (ou initialise) l'ensemble des collectifs sélectionnés pour une saison donnée.
 * @param {string} saison
 * @returns {Set<string>}
 */
function obtenirSelectionSaison(saison) {
  if (!etat.collectifsSelectionnesParSaison.has(saison)) {
    etat.collectifsSelectionnesParSaison.set(saison, new Set());
  }
  return etat.collectifsSelectionnesParSaison.get(saison);
}

/**
 * Indique si au moins un collectif est sélectionné dans au moins une saison active.
 * @returns {boolean}
 */
function aDesCollectifsSelectionnes() {
  for (const saison of etat.saisonsSelectionnees) {
    const sel = etat.collectifsSelectionnesParSaison.get(saison);
    if (sel && sel.size > 0) return true;
  }
  return false;
}

/**
 * Retourne les déplacements correspondant à l'année civile et aux couples (saison, collectif) sélectionnés.
 * @returns {Object[]}
 */
function obtenirDeplacementsFiltres() {
  if (!etat.anneeSelectionnee || etat.saisonsSelectionnees.size === 0 || !aDesCollectifsSelectionnes()) {
    return [];
  }
  return etat.deplacements.filter(d =>
    d.anneeCivile === etat.anneeSelectionnee
    && etat.saisonsSelectionnees.has(d.saison)
    && Boolean(etat.collectifsSelectionnesParSaison.get(d.saison)?.has(d.categorieFiltre))
  );
}

/**
 * Retourne les déplacements cochés parmi ceux des saisons et collectifs sélectionnés.
 * @returns {Object[]}
 */
function obtenirDeplacementsCoches() {
  return obtenirDeplacementsFiltres().filter(d => d.coche);
}

/**
 * Formate un nombre en euros (ex: "127,20 €").
 * @param {number} valeur
 * @returns {string}
 */
function formaterEuros(valeur) {
  return `${(Number(valeur) || 0).toFixed(2).replace('.', ',')} €`;
}

/**
 * Affiche le sélecteur d'année civile lorsque plusieurs années (>= 2026) sont disponibles.
 */
function afficherSelecteurAnneeCivile() {
  const carte = document.getElementById('fkm-annee-card');
  const conteneur = document.getElementById('fkm-annees-pills');
  if (!carte || !conteneur) return;

  if (etat.anneesDisponibles.length <= 1) {
    carte.classList.add('hidden');
    conteneur.innerHTML = '';
    return;
  }

  carte.classList.remove('hidden');

  const compteParAnnee = new Map();
  etat.deplacements.forEach(d => {
    compteParAnnee.set(d.anneeCivile, (compteParAnnee.get(d.anneeCivile) || 0) + 1);
  });

  conteneur.innerHTML = etat.anneesDisponibles.map(annee => {
    const actif = etat.anneeSelectionnee === annee ? 'active' : '';
    const nb = compteParAnnee.get(annee) || 0;
    return `
      <button type="button" class="fkm-pill ${actif}" data-annee="${annee}">
        <span>Année ${annee}</span>
        <span class="fkm-pill-count">${nb}</span>
      </button>
    `;
  }).join('');

  conteneur.querySelectorAll('.fkm-pill').forEach(btn => {
    btn.addEventListener('click', () => {
      etat.anneeSelectionnee = Number(btn.dataset.annee);
      synchroniserSaisonsEtCollectifsPourAnnee();
      afficherSelecteurAnneeCivile();
      afficherPucesSaisons();
      afficherPucesCollectifs();
      afficherTableauDeplacements();
      mettreAJourRecapitulatif();
    });
  });
}

/**
 * Affiche les puces de sélection des saisons (septembre à juin).
 */
function afficherPucesSaisons() {
  const conteneur = document.getElementById('fkm-saisons-pills');
  if (!conteneur) return;

  if (etat.anneesDisponibles.length > 1 && !etat.anneeSelectionnee) {
    conteneur.innerHTML = '<div class="empty-state">Sélectionnez d\'abord l\'année civile de l\'attestation ci-dessus.</div>';
    return;
  }

  if (etat.saisonsDisponibles.length === 0) {
    conteneur.innerHTML = '<div class="empty-state">Aucune saison disponible à partir de 2026 dans les fichiers CSV.</div>';
    return;
  }

  const compteParSaison = new Map();
  etat.deplacements
    .filter(d => d.anneeCivile === etat.anneeSelectionnee)
    .forEach(d => {
      compteParSaison.set(d.saison, (compteParSaison.get(d.saison) || 0) + 1);
    });

  conteneur.innerHTML = etat.saisonsDisponibles.map(saison => {
    const actif = etat.saisonsSelectionnees.has(saison) ? 'active' : '';
    const nb = compteParSaison.get(saison) || 0;
    return `
      <button type="button" class="fkm-pill ${actif}" data-saison="${saison}">
        <span>Saison ${saison}</span>
        <span class="fkm-pill-count">${nb}</span>
      </button>
    `;
  }).join('');

  conteneur.querySelectorAll('.fkm-pill').forEach(btn => {
    btn.addEventListener('click', () => {
      const saison = btn.dataset.saison;
      if (etat.saisonsSelectionnees.has(saison)) {
        etat.saisonsSelectionnees.delete(saison);
      } else {
        etat.saisonsSelectionnees.add(saison);
      }
      afficherPucesSaisons();
      afficherPucesCollectifs();
      afficherTableauDeplacements();
      mettreAJourRecapitulatif();
    });
  });
}

/**
 * Affiche les puces de sélection des catégories / collectifs groupées par saison active.
 */
function afficherPucesCollectifs() {
  const conteneur = document.getElementById('fkm-collectifs-pills');
  if (!conteneur) return;

  if (etat.anneesDisponibles.length > 1 && !etat.anneeSelectionnee) {
    conteneur.innerHTML = '<div class="empty-state">Sélectionnez d\'abord l\'année civile de l\'attestation ci-dessus.</div>';
    return;
  }

  if (etat.saisonsSelectionnees.size === 0) {
    conteneur.innerHTML = '<div class="empty-state">Sélectionnez au moins une saison ci-dessus pour afficher ses collectifs disponibles.</div>';
    return;
  }

  const saisonsActives = etat.saisonsDisponibles.filter(s => etat.saisonsSelectionnees.has(s));
  if (saisonsActives.length === 0) {
    conteneur.innerHTML = '<div class="empty-state">Aucun match passé à l\'extérieur trouvé pour les saisons sélectionnées.</div>';
    return;
  }

  conteneur.innerHTML = saisonsActives.map(saison => {
    const collectifsSaison = etat.collectifsDisponiblesParSaison.get(saison) || [];
    const selectionSaison = etat.collectifsSelectionnesParSaison.get(saison) || new Set();

    const compteParCollectif = new Map();
    etat.deplacements
      .filter(d => d.anneeCivile === etat.anneeSelectionnee && d.saison === saison)
      .forEach(d => {
        compteParCollectif.set(d.categorieFiltre, (compteParCollectif.get(d.categorieFiltre) || 0) + 1);
      });

    const pucesHtml = collectifsSaison.map(col => {
      const actif = selectionSaison.has(col) ? 'active' : '';
      const nb = compteParCollectif.get(col) || 0;
      return `
        <button type="button" class="fkm-pill ${actif}" data-saison="${saison}" data-collectif="${col}">
          <span>${col}</span>
          <span class="fkm-pill-count">${nb}</span>
        </button>
      `;
    }).join('');

    return `
      <div class="fkm-saison-group" data-saison="${saison}">
        <div class="fkm-saison-group-header">
          <span class="fkm-saison-group-title">Saison ${saison}</span>
          <div class="fkm-actions-inline">
            <button type="button" class="fkm-btn-link fkm-btn-saison-tous" data-saison="${saison}">Tous</button>
            <button type="button" class="fkm-btn-link fkm-btn-saison-aucun" data-saison="${saison}">Effacer</button>
          </div>
        </div>
        <div class="fkm-collectifs-pills">
          ${pucesHtml || '<div class="empty-state">Aucun collectif disponible.</div>'}
        </div>
      </div>
    `;
  }).join('');

  conteneur.querySelectorAll('.fkm-pill').forEach(btn => {
    btn.addEventListener('click', () => {
      const { saison, collectif } = btn.dataset;
      const selection = obtenirSelectionSaison(saison);
      if (selection.has(collectif)) {
        selection.delete(collectif);
      } else {
        selection.add(collectif);
      }
      afficherPucesCollectifs();
      afficherTableauDeplacements();
      mettreAJourRecapitulatif();
    });
  });

  conteneur.querySelectorAll('.fkm-btn-saison-tous').forEach(btn => {
    btn.addEventListener('click', () => {
      const saison = btn.dataset.saison;
      const selection = obtenirSelectionSaison(saison);
      (etat.collectifsDisponiblesParSaison.get(saison) || []).forEach(c => selection.add(c));
      afficherPucesCollectifs();
      afficherTableauDeplacements();
      mettreAJourRecapitulatif();
    });
  });

  conteneur.querySelectorAll('.fkm-btn-saison-aucun').forEach(btn => {
    btn.addEventListener('click', () => {
      const saison = btn.dataset.saison;
      obtenirSelectionSaison(saison).clear();
      afficherPucesCollectifs();
      afficherTableauDeplacements();
      mettreAJourRecapitulatif();
    });
  });
}

/**
 * Affiche le tableau des matchs à l'extérieur et dans le passé pour les saisons et collectifs sélectionnés.
 */
function afficherTableauDeplacements() {
  const conteneur = document.getElementById('fkm-matchs-conteneur');
  if (!conteneur) return;

  if (etat.anneesDisponibles.length > 1 && !etat.anneeSelectionnee) {
    conteneur.innerHTML = '<div class="empty-state">Sélectionnez d\'abord l\'année civile de l\'attestation ci-dessus.</div>';
    return;
  }

  if (etat.saisonsSelectionnees.size === 0) {
    conteneur.innerHTML = '<div class="empty-state">Sélectionnez au moins une saison ci-dessus pour afficher les déplacements passés.</div>';
    return;
  }

  const filtres = obtenirDeplacementsFiltres();

  if (!aDesCollectifsSelectionnes()) {
    conteneur.innerHTML = '<div class="empty-state">Sélectionnez un ou plusieurs collectifs dans les saisons ci-dessus pour afficher leurs matchs passés à l\'extérieur.</div>';
    return;
  }

  if (filtres.length === 0) {
    conteneur.innerHTML = '<div class="empty-state">Aucun match à l\'extérieur passé pour cette sélection.</div>';
    return;
  }

  const selectVehicule = document.getElementById('fkm-vehicule-select');
  const checkElec = document.getElementById('fkm-electrique');
  const idVehicule = selectVehicule?.value || 'voiture-5cv';
  const estElectrique = Boolean(checkElec?.checked);
  const { coefUnitaire } = calculerMontantBareme(100, idVehicule, estElectrique);

  const lignesHtml = filtres.map(d => {
    const montantLigne = formaterEuros(d.kmAr * coefUnitaire);
    return `
      <tr class="${d.coche ? 'fkm-row-selected' : ''}" data-id="${d.id}">
        <td>
          <input type="checkbox" class="fkm-check-match" data-id="${d.id}" ${d.coche ? 'checked' : ''}>
        </td>
        <td><strong>${d.dateStr}</strong>${d.horaire ? ` <span class="team-away">(${d.horaire})</span>` : ''}</td>
        <td>
          <div class="fkm-collectif-cell">
            <span class="team-home">${d.collectif}</span>
            ${d.detailCollectif ? `<span class="fkm-collectif-detail">${d.detailCollectif}</span>` : ''}
          </div>
        </td>
        <td>${d.adversaire}</td>
        <td><span class="team-away">${d.lieu}</span></td>
        <td>
          <input type="number" class="fkm-input-km" data-id="${d.id}" value="${d.kmAr}" min="1" max="2000" step="1"> km
        </td>
        <td class="fkm-col-montant" data-id="${d.id}"><strong>${montantLigne}</strong></td>
      </tr>
    `;
  }).join('');

  conteneur.innerHTML = `
    <div class="fkm-table-wrap">
      <table class="fkm-table">
        <thead>
          <tr>
            <th>Part.</th>
            <th>Date</th>
            <th>Collectif</th>
            <th>Adversaire</th>
            <th>Lieu / Gymnase</th>
            <th>Distance A/R</th>
            <th>Évaluation</th>
          </tr>
        </thead>
        <tbody>${lignesHtml}</tbody>
      </table>
    </div>
  `;

  // Écouteurs sur les cases à cocher
  conteneur.querySelectorAll('.fkm-check-match').forEach(chk => {
    chk.addEventListener('change', e => {
      const id = e.target.dataset.id;
      const dep = etat.deplacements.find(x => x.id === id);
      if (dep) {
        dep.coche = e.target.checked;
        const tr = e.target.closest('tr');
        if (tr) tr.classList.toggle('fkm-row-selected', dep.coche);
        mettreAJourRecapitulatif();
      }
    });
  });

  // Clic sur la ligne entière (hors champ numérique et checkbox) pour cocher/décocher
  conteneur.querySelectorAll('tbody tr').forEach(tr => {
    tr.addEventListener('click', e => {
      if (e.target.tagName === 'INPUT') return;
      const chk = tr.querySelector('.fkm-check-match');
      if (chk) {
        chk.checked = !chk.checked;
        chk.dispatchEvent(new Event('change'));
      }
    });
  });

  // Écouteurs sur la modification manuelle des kilomètres A/R
  conteneur.querySelectorAll('.fkm-input-km').forEach(inp => {
    inp.addEventListener('input', e => {
      const id = e.target.dataset.id;
      const val = Math.max(0, parseInt(e.target.value, 10) || 0);
      const dep = etat.deplacements.find(x => x.id === id);
      if (dep) {
        dep.kmAr = val;
        dep.kmPersonnalise = true;
        const cellMontant = conteneur.querySelector(`.fkm-col-montant[data-id="${id}"]`);
        if (cellMontant) {
          const { coefUnitaire: coef } = calculerMontantBareme(
            100,
            document.getElementById('fkm-vehicule-select')?.value || 'voiture-5cv',
            Boolean(document.getElementById('fkm-electrique')?.checked)
          );
          cellMontant.innerHTML = `<strong>${formaterEuros(val * coef)}</strong>`;
        }
        mettreAJourRecapitulatif();
      }
    });
  });
}

/**
 * Met à jour les compteurs, le calcul au barème officiel de l'État et l'état du bouton PDF.
 */
function mettreAJourRecapitulatif() {
  const coches = obtenirDeplacementsCoches();
  const totalKm = coches.reduce((acc, d) => acc + (Number(d.kmAr) || 0), 0);

  const selectVehicule = document.getElementById('fkm-vehicule-select');
  const checkElec = document.getElementById('fkm-electrique');
  const idVehicule = selectVehicule?.value || 'voiture-5cv';
  const estElectrique = Boolean(checkElec?.checked);

  const resultat = calculerMontantBareme(totalKm, idVehicule, estElectrique);

  const elNb = document.getElementById('fkm-recap-nb');
  const elKm = document.getElementById('fkm-recap-km');
  const elFormule = document.getElementById('fkm-recap-formule');
  const elMontant = document.getElementById('fkm-recap-montant');
  const elImpot = document.getElementById('fkm-recap-impot');

  if (elNb) elNb.textContent = String(coches.length);
  if (elKm) elKm.textContent = `${totalKm} km`;
  if (elFormule) elFormule.textContent = resultat.formule;
  if (elMontant) elMontant.textContent = formaterEuros(resultat.montantTotal);
  if (elImpot) elImpot.textContent = formaterEuros(resultat.reductionImpot);

  const nom = (document.getElementById('fkm-nom')?.value || '').trim();
  const prenom = (document.getElementById('fkm-prenom')?.value || '').trim();
  const immat = (document.getElementById('fkm-immatriculation')?.value || '').trim();
  const adresse = (document.getElementById('fkm-adresse')?.value || '').trim();

  const btnGenerer = document.getElementById('fkm-btn-generer-pdf');
  const msgValidation = document.getElementById('fkm-validation-msg');

  const manquants = [];
  if (etat.anneesDisponibles.length > 1 && !etat.anneeSelectionnee) manquants.push('Année civile');
  if (!nom) manquants.push('Nom');
  if (!prenom) manquants.push('Prénom');
  if (!immat) manquants.push('Immatriculation');
  if (!adresse) manquants.push('Adresse');
  if (coches.length === 0) manquants.push('au moins 1 déplacement coché');

  if (btnGenerer) {
    btnGenerer.disabled = manquants.length > 0;
  }

  if (msgValidation) {
    if (manquants.length > 0) {
      msgValidation.textContent = `Pour générer le document PDF, complétez : ${manquants.join(', ')}.`;
    } else {
      msgValidation.textContent = `Prêt à générer la déclaration officielle PDF d'abandon de frais (${coches.length} déplacement(s), ${totalKm} km, ${formaterEuros(resultat.montantTotal)}).`;
    }
  }
}

/**
 * Applique la sélection du club bénéficiaire sur le formulaire, le bandeau d'alerte
 * et l'adresse de départ (si aucune adresse personnalisée n'a été saisie).
 * @param {string} idClub
 */
function appliquerClubSelectionne(idClub) {
  etat.clubSelectionne = CLUBS_FRAIS_KM[idClub] ? idClub : 'chapelaine';
  const club = obtenirClubActif();

  const labelAdresse = document.getElementById('fkm-adresse-label');
  const btnReset = document.getElementById('fkm-btn-reset-adresse');
  const alerteContact = document.getElementById('fkm-alerte-contact');
  const alerteClub = document.getElementById('fkm-alerte-club');

  if (labelAdresse) labelAdresse.textContent = club.libelleAdresseLabel;
  if (btnReset) {
    btnReset.textContent = club.libelleBoutonReset;
    btnReset.title = `Revenir à l'adresse de ${club.libelleBoutonReset}`;
  }
  if (alerteContact) alerteContact.textContent = club.contactEnvoi;
  if (alerteClub) alerteClub.textContent = club.nom;
  document.getElementById('module-frais-km')?.setAttribute('data-fkm-club', club.id);

  if (!etat.adressePersonnalisee) {
    const inputAdresse = document.getElementById('fkm-adresse');
    const statutAdresse = document.getElementById('fkm-adresse-statut');

    if (inputAdresse) inputAdresse.value = club.adresseDefaut;
    etat.adresseDepart = club.adresseDefaut;
    etat.coordDepart = { ...club.coordDefaut };

    if (statutAdresse) {
      statutAdresse.textContent = `Point de départ actif : ${club.adresseDefaut}`;
    }

    etat.deplacements.forEach(d => {
      d.kmAr = calculerDistanceRoutiereArKm(etat.coordDepart, d.coord);
      d.kmPersonnalise = false;
    });

    afficherTableauDeplacements();
  }

  mettreAJourRecapitulatif();
}

/**
 * Recalcule toutes les distances A/R à partir d'une nouvelle adresse de départ.
 */
async function recalculerDistancesDepuisAdresse() {
  const inputAdresse = document.getElementById('fkm-adresse');
  const statutAdresse = document.getElementById('fkm-adresse-statut');
  const btnRecalculer = document.getElementById('fkm-btn-recalculer-adresse');

  const club = obtenirClubActif();
  const texte = (inputAdresse?.value || '').trim() || club.adresseDefaut;
  etat.adressePersonnalisee = !estAdresseParDefaut(texte);

  if (btnRecalculer) {
    btnRecalculer.disabled = true;
    btnRecalculer.textContent = 'Calcul…';
  }

  const geo = await geocoderAdresse(texte);
  etat.coordDepart = { lat: geo.lat, lon: geo.lon };
  etat.adresseDepart = texte;

  etat.deplacements.forEach(d => {
    d.kmAr = calculerDistanceRoutiereArKm(etat.coordDepart, d.coord);
    d.kmPersonnalise = false;
  });

  if (statutAdresse) {
    statutAdresse.textContent = `Point de départ actif : ${geo.label}`;
  }
  if (btnRecalculer) {
    btnRecalculer.disabled = false;
    btnRecalculer.textContent = 'Recalculer les km';
  }

  afficherTableauDeplacements();
  mettreAJourRecapitulatif();
}

/**
 * Charge par défaut les fichiers CSV présents dans assets/csv/.
 */
async function chargerCsvParDefaut() {
  const statutCsv = document.getElementById('fkm-statut-csv');
  try {
    const reponses = await Promise.all(
      FICHIERS_CSV_DEFAUT.map(url =>
        fetch(url).then(r => (r.ok ? r.text() : '')).catch(() => '')
      )
    );
    const lots = reponses
      .filter(Boolean)
      .map(texte => CsvParser.parse(texte))
      .filter(lignes => lignes.length > 0);

    extraireDeplacementsPassesExterieur(lots);
    afficherSelecteurAnneeCivile();
    afficherPucesSaisons();
    afficherPucesCollectifs();
    afficherTableauDeplacements();
    mettreAJourRecapitulatif();

    if (statutCsv) {
      const infoAnnee = etat.anneesDisponibles.length > 1
        ? `${etat.anneesDisponibles.length} années civiles — sélection requise`
        : (etat.anneeSelectionnee ? `année ${etat.anneeSelectionnee}` : 'aucune année ≥ 2026');
      statutCsv.textContent = `✓ ${etat.deplacements.length} matchs passés à l'extérieur chargés (${infoAnnee}, ${etat.saisonsDisponibles.length} saison(s)).`;
    }
  } catch (err) {
    console.warn('Impossible de pré-charger les CSV par défaut :', err);
    if (statutCsv) {
      statutCsv.textContent = 'Importez vos fichiers CSV GestHand ci-dessous.';
    }
  }
}

/**
 * Traite une liste de fichiers CSV importés par l'utilisateur.
 * @param {FileList} files
 */
function traiterFichiersImportes(files) {
  const valides = Array.from(files || []).filter(f =>
    f.type === 'text/csv' || f.name.endsWith('.csv') || f.name.endsWith('.txt')
  );
  if (valides.length === 0) return;

  const lectures = valides.map(file => new Promise(resolve => {
    const reader = new FileReader();
    reader.onload = e => resolve(CsvParser.parse(e.target.result));
    reader.readAsText(file, 'UTF-8');
  }));

  Promise.all(lectures).then(lots => {
    extraireDeplacementsPassesExterieur(lots);
    afficherSelecteurAnneeCivile();
    afficherPucesSaisons();
    afficherPucesCollectifs();
    afficherTableauDeplacements();
    mettreAJourRecapitulatif();

    const statutCsv = document.getElementById('fkm-statut-csv');
    if (statutCsv) {
      const infoAnnee = etat.anneesDisponibles.length > 1
        ? `${etat.anneesDisponibles.length} années civiles — sélection requise`
        : (etat.anneeSelectionnee ? `année ${etat.anneeSelectionnee}` : 'aucune année ≥ 2026');
      statutCsv.textContent = `✓ ${etat.deplacements.length} matchs passés à l'extérieur chargés depuis ${valides.length} fichier(s) (${infoAnnee}).`;
    }
  });
}

/**
 * Initialise le module Frais kilométriques & Abandon de frais.
 */
export function initialiserFraisKm() {
  const selectVehicule = document.getElementById('fkm-vehicule-select');
  if (!selectVehicule) return;

  // 1. Peupler le sélecteur de véhicules avec le barème officiel de l'État
  selectVehicule.innerHTML = TYPES_VEHICULES.map(v => {
    const coefStr = v.tranche1.coef.toFixed(3).replace('.', ',');
    const selected = v.id === 'voiture-5cv' ? 'selected' : '';
    return `<option value="${v.id}" ${selected}>${v.libelle} (${coefStr} €/km)</option>`;
  }).join('');

  // 2. Écouteurs de formulaire
  ['fkm-nom', 'fkm-prenom', 'fkm-immatriculation'].forEach(id => {
    document.getElementById(id)?.addEventListener('input', mettreAJourRecapitulatif);
  });

  document.getElementById('fkm-adresse')?.addEventListener('input', e => {
    etat.adressePersonnalisee = !estAdresseParDefaut(e.target.value);
    mettreAJourRecapitulatif();
  });

  const selectClub = document.getElementById('fkm-club-select');
  if (selectClub) {
    appliquerClubSelectionne(selectClub.value);
    selectClub.addEventListener('change', e => {
      appliquerClubSelectionne(e.target.value);
    });
  }

  selectVehicule.addEventListener('change', () => {
    afficherTableauDeplacements();
    mettreAJourRecapitulatif();
  });

  document.getElementById('fkm-electrique')?.addEventListener('change', () => {
    afficherTableauDeplacements();
    mettreAJourRecapitulatif();
  });

  // 3. Adresse de départ & recalcul des distances
  document.getElementById('fkm-btn-recalculer-adresse')?.addEventListener('click', () => {
    recalculerDistancesDepuisAdresse();
  });

  document.getElementById('fkm-btn-reset-adresse')?.addEventListener('click', () => {
    const inputAdresse = document.getElementById('fkm-adresse');
    const club = obtenirClubActif();
    etat.adressePersonnalisee = false;
    if (inputAdresse) inputAdresse.value = club.adresseDefaut;
    recalculerDistancesDepuisAdresse();
  });

  // 4. Boutons de sélection rapide des saisons et des collectifs
  document.getElementById('fkm-btn-toutes-saisons')?.addEventListener('click', () => {
    etat.saisonsDisponibles.forEach(s => etat.saisonsSelectionnees.add(s));
    afficherPucesSaisons();
    afficherPucesCollectifs();
    afficherTableauDeplacements();
    mettreAJourRecapitulatif();
  });

  document.getElementById('fkm-btn-aucune-saison')?.addEventListener('click', () => {
    etat.saisonsSelectionnees.clear();
    afficherPucesSaisons();
    afficherPucesCollectifs();
    afficherTableauDeplacements();
    mettreAJourRecapitulatif();
  });

  document.getElementById('fkm-btn-tous-collectifs')?.addEventListener('click', () => {
    etat.saisonsSelectionnees.forEach(saison => {
      const selection = obtenirSelectionSaison(saison);
      (etat.collectifsDisponiblesParSaison.get(saison) || []).forEach(c => selection.add(c));
    });
    afficherPucesCollectifs();
    afficherTableauDeplacements();
    mettreAJourRecapitulatif();
  });

  document.getElementById('fkm-btn-aucun-collectif')?.addEventListener('click', () => {
    etat.saisonsSelectionnees.forEach(saison => {
      obtenirSelectionSaison(saison).clear();
    });
    afficherPucesCollectifs();
    afficherTableauDeplacements();
    mettreAJourRecapitulatif();
  });

  // 5. Boutons Tout cocher / Tout décocher sur les matchs affichés
  document.getElementById('fkm-btn-tout-cocher')?.addEventListener('click', () => {
    obtenirDeplacementsFiltres().forEach(d => { d.coche = true; });
    afficherTableauDeplacements();
    mettreAJourRecapitulatif();
  });

  document.getElementById('fkm-btn-tout-decocher')?.addEventListener('click', () => {
    obtenirDeplacementsFiltres().forEach(d => { d.coche = false; });
    afficherTableauDeplacements();
    mettreAJourRecapitulatif();
  });

  // 6. Import CSV dans Frais km (et synchronisation avec l'import de Com Hebdo)
  const dropzone = document.getElementById('fkm-dropzone');
  const fileInput = document.getElementById('fkm-file-input');

  if (dropzone && fileInput) {
    dropzone.addEventListener('dragover', e => {
      e.preventDefault();
      dropzone.classList.add('drag-over');
    });
    dropzone.addEventListener('dragleave', () => {
      dropzone.classList.remove('drag-over');
    });
    dropzone.addEventListener('drop', e => {
      e.preventDefault();
      dropzone.classList.remove('drag-over');
      traiterFichiersImportes(e.dataTransfer.files);
    });
    fileInput.addEventListener('change', e => {
      traiterFichiersImportes(e.target.files);
    });
  }

  document.getElementById('com-hebdo-file-input')?.addEventListener('change', e => {
    traiterFichiersImportes(e.target.files);
  });

  // 7. Bouton de génération du document PDF (.pdf)
  const btnGenerer = document.getElementById('fkm-btn-generer-pdf');
  if (btnGenerer) {
    btnGenerer.addEventListener('click', async () => {
      const coches = obtenirDeplacementsCoches();
      if (coches.length === 0) return;

      const club = obtenirClubActif();
      const nom = (document.getElementById('fkm-nom')?.value || '').trim();
      const prenom = (document.getElementById('fkm-prenom')?.value || '').trim();
      const immatriculation = (document.getElementById('fkm-immatriculation')?.value || '').trim();
      const adresse = (document.getElementById('fkm-adresse')?.value || '').trim() || club.adresseDefaut;
      const idVehicule = selectVehicule.value || 'voiture-5cv';
      const estElectrique = Boolean(document.getElementById('fkm-electrique')?.checked);

      const totalKm = coches.reduce((acc, d) => acc + (Number(d.kmAr) || 0), 0);
      const calcul = calculerMontantBareme(totalKm, idVehicule, estElectrique);
      const saisonPdf = [...new Set(coches.map(d => d.saison).filter(Boolean))]
        .sort((a, b) => a.localeCompare(b, 'fr'))
        .join(' & ');

      const texteInitial = btnGenerer.textContent;
      btnGenerer.disabled = true;
      btnGenerer.textContent = 'Génération du PDF en cours…';

      try {
        await genererDocumentAbandonPdf({
          club,
          saison: saisonPdf,
          anneeCivile: etat.anneeSelectionnee,
          nom,
          prenom,
          immatriculation,
          adresse,
          libelleVehicule: calcul.libelleVehicule,
          formuleBareme: calcul.formule,
          deplacements: coches,
          totalKm,
          montantTotal: calcul.montantTotal,
          reductionImpot: calcul.reductionImpot,
        });
        btnGenerer.textContent = '✓ Document PDF téléchargé !';
        setTimeout(() => {
          btnGenerer.textContent = texteInitial;
          mettreAJourRecapitulatif();
        }, 3000);
      } catch (err) {
        console.error('Erreur lors de la génération du document PDF :', err);
        alert(`Erreur lors de la génération : ${err.message}`);
        btnGenerer.textContent = texteInitial;
        mettreAJourRecapitulatif();
      }
    });
  }

  // 8. Charger automatiquement les CSV par défaut au démarrage
  chargerCsvParDefaut();
}

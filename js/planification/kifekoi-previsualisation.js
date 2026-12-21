/**
 * Prévisualisation du kifekoi d'un week-end à partir de la planification courante
 * (matchs conclus, proposés par le moteur ou forcés manuellement).
 * Réutilise le rendu officiel du module Com Hebdo (KifekoiRenderer) afin que
 * l'aperçu soit strictement identique au kifekoi publié.
 */

import { KifekoiRenderer } from '../com-hebdo/kifekoi-renderer.js';
import { SALLES_PARTENAIRES_DEFAUT } from './config-defaut.js';
import { formaterHoraireCourt } from './modele-calendrier.js';

const SALLES_AFFICHEES = ['coutanciere', 'jahan', 'olympie', 'exterieur', 'non-defini'];

const LIBELLES_SECTIONS = {
  coutanciere: 'La Coutancière',
  jahan: 'Jean Jahan (Porterie)',
  olympie: 'Olympie (Treillières)',
  exterieur: 'Extérieur',
  'non-defini': 'Match non défini',
};

const LIBELLES_STATUT = {
  conclu: 'Conclu',
  propose: 'Proposé',
  force: 'Forcé',
  aPlanifier: 'À planifier',
  exterieur: 'Extérieur',
};

/**
 * Calcule les dates du samedi et du dimanche d'une semaine ISO (ex. '2027-03').
 * @param {string} semaine
 * @returns {{ samedi: Date, dimanche: Date }|null}
 */
export function calculerDatesWeekEnd(semaine) {
  const m = /^(\d{4})-(\d{2})$/.exec(semaine || '');
  if (!m) return null;
  const annee = parseInt(m[1], 10);
  const numero = parseInt(m[2], 10);
  // Le 4 janvier appartient toujours à la semaine ISO 1
  const quatreJanvier = new Date(Date.UTC(annee, 0, 4));
  const jourIso = quatreJanvier.getUTCDay() || 7;
  const lundiSemaine1 = Date.UTC(annee, 0, 4 - (jourIso - 1));
  const lundi = lundiSemaine1 + (numero - 1) * 7 * 86400000;
  return {
    samedi: new Date(lundi + 5 * 86400000),
    dimanche: new Date(lundi + 6 * 86400000),
  };
}

function formaterDateIso(date) {
  return date.toISOString().slice(0, 10);
}

function formaterJourLong(date) {
  return date.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
}

/**
 * Retourne la semaine à présélectionner : le premier week-end non passé, sinon le pivot.
 * @param {Object} config
 * @param {Date} [aujourdhui]
 * @returns {string}
 */
export function choisirSemaineParDefaut(config, aujourdhui = new Date()) {
  const limite = formaterDateIso(aujourdhui);
  const semaines = config?.semaines || [];
  const suivante = semaines.find((s) => {
    const dates = calculerDatesWeekEnd(s.semaine);
    return dates && formaterDateIso(dates.dimanche) >= limite;
  });
  return suivante?.semaine || config?.semainePivot || semaines[0]?.semaine || '';
}

/**
 * Construit les matchs du kifekoi d'une semaine au format attendu par KifekoiRenderer.
 * @param {Object} modele
 * @param {string} semaine
 * @returns {Array<Object>}
 */
export function construireMatchsKifekoi(modele, semaine) {
  const dates = calculerDatesWeekEnd(semaine);
  if (!dates) return [];
  const sallesConfig = SALLES_PARTENAIRES_DEFAUT;

  return (modele?.evenements || [])
    .filter((e) => e.semaine === semaine && e.statut !== 'report')
    .map((e) => {
      const jour = e.jourSemaine === 'dimanche' ? 'dimanche' : e.jourSemaine === 'samedi' ? 'samedi' : '';
      const date = jour ? dates[jour] : null;
      const horaire = e.horaireEffectif ? formaterHoraireCourt(e.horaireEffectif) : '';
      const planifie = Boolean(date && horaire);

      let salle = 'non-defini';
      if (!e.estDomicile) {
        salle = planifie ? 'exterieur' : 'non-defini';
      } else if (planifie && e.salleEffectif) {
        salle = SALLES_AFFICHEES.includes(e.salleEffectif) ? e.salleEffectif : 'non-defini';
      }

      return {
        cle: e.cle,
        salle,
        estDomicile: e.estDomicile,
        statut: e.statut,
        dateISO: date ? formaterDateIso(date) : '',
        jour: date ? formaterJourLong(date) : '',
        horaire,
        poule: e.idColonne,
        adversaire: e.adversaire,
        club_hote: e.estDomicile ? 'Chapelaine' : e.adversaire,
        nom_salle: sallesConfig[e.salleEffectif]?.nom || '',
        arb1: '',
        arb2: '',
        commentaire: e.commentaire || '',
      };
    })
    .filter((m) => m.salle !== 'exterieur' || m.horaire);
}

/**
 * Rend la prévisualisation du kifekoi dans un conteneur DOM.
 * @param {HTMLElement} conteneur
 * @param {Array<Object>} matchs
 */
export function rendreKifekoiPrevisualisation(conteneur, matchs) {
  conteneur.innerHTML = '';
  if (!matchs || matchs.length === 0) {
    conteneur.innerHTML = '<div class="empty-state">Aucun match pour ce week-end.</div>';
    return;
  }

  SALLES_AFFICHEES.forEach((salle) => {
    const liste = matchs.filter((m) => m.salle === salle);
    if (liste.length === 0) return;

    const section = document.createElement('div');
    section.className = 'planif-kifekoi-section';

    const titre = document.createElement('div');
    titre.className = 'section-title';
    titre.textContent = `${LIBELLES_SECTIONS[salle]} (${liste.length})`;
    section.appendChild(titre);

    const zone = document.createElement('div');
    if (salle === 'non-defini') KifekoiRenderer.renderNonDefini(liste, zone);
    else KifekoiRenderer.renderSection(liste, zone, salle);
    section.appendChild(zone);

    conteneur.appendChild(section);
  });
}

/**
 * Résume la répartition des statuts pour l'en-tête de prévisualisation.
 * @param {Array<Object>} matchs
 * @returns {string}
 */
export function resumerStatutsKifekoi(matchs) {
  const compteurs = {};
  (matchs || []).filter((m) => m.estDomicile).forEach((m) => {
    compteurs[m.statut] = (compteurs[m.statut] || 0) + 1;
  });
  const parties = Object.entries(compteurs).map(([s, n]) => `${n} ${(LIBELLES_STATUT[s] || s).toLowerCase()}`);
  return parties.length > 0 ? `Matchs à domicile : ${parties.join(' · ')}` : 'Aucun match à domicile';
}

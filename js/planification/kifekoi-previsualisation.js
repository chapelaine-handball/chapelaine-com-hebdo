/**
 * Prévisualisation du kifekoi d'un week-end à partir de la planification courante
 * (matchs conclus, proposés par le moteur ou forcés manuellement).
 * Réutilise le rendu officiel du module Com Hebdo (KifekoiRenderer) afin que
 * l'aperçu soit strictement identique au kifekoi publié.
 */

import { KifekoiRenderer } from '../com-hebdo/kifekoi-renderer.js';
import { SALLES_PARTENAIRES_DEFAUT } from './config-defaut.js';
import { formaterHoraireCourt, horaireVersMinutes } from './modele-calendrier.js';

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
 * Retourne le commentaire de la journée (note colonne A importée ou saisie),
 * avec repli sur le résumé des indisponibilités de salle si aucun commentaire n'est renseigné.
 * @param {Object} config
 * @param {string} semaine
 * @returns {string}
 */
export function obtenirCommentaireJournee(config, semaine) {
  const sem = (config?.semaines || []).find((s) => s.semaine === semaine);
  if (!sem) return '';
  const comm = (sem.commentaireJournee || '').trim();
  if (comm) return comm;
  const indisp = sem.indisponibilitesSalles || [];
  if (indisp.length === 0) return '';
  return indisp
    .map((i) => `${i.motif || 'Indisponible'} (${i.jourSemaine} ${i.debut}–${i.fin})`)
    .join(' · ');
}

/**
 * Rend la prévisualisation du kifekoi dans un conteneur DOM.
 * @param {HTMLElement} conteneur
 * @param {Array<Object>} matchs
 * @param {{ semaine?: string, libelleSemaine?: string, commentaireJournee?: string }} [options]
 */
export function rendreKifekoiPrevisualisation(conteneur, matchs, options = {}) {
  conteneur.innerHTML = '';

  const semaine = options.semaine || '';
  const libelleSemaine = (options.libelleSemaine || semaine).replace(/\n/g, ' ');
  const commentaireJournee = (options.commentaireJournee || '').trim();
  if (semaine || commentaireJournee) {
    const entete = document.createElement('div');
    entete.className = 'planif-kifekoi-entete';
    const titreEntete = document.createElement('div');
    titreEntete.className = 'planif-kifekoi-entete-titre';
    titreEntete.textContent = `Journée du ${libelleSemaine}${semaine && libelleSemaine !== semaine ? ` (${semaine})` : ''}`;
    entete.appendChild(titreEntete);
    if (commentaireJournee) {
      const noteEl = document.createElement('div');
      noteEl.className = 'planif-kifekoi-note-journee';
      noteEl.textContent = commentaireJournee;
      entete.appendChild(noteEl);
    }
    conteneur.appendChild(entete);
  }

  if (!matchs || matchs.length === 0) {
    const vide = document.createElement('div');
    vide.className = 'empty-state';
    vide.textContent = 'Aucun match pour ce week-end.';
    conteneur.appendChild(vide);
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

// ===== EXPORT PDF DU KIFEKOI =====

const URL_JSPDF = 'https://cdn.jsdelivr.net/npm/jspdf@2/dist/jspdf.umd.min.js';
const URL_JSPDF_AUTOTABLE = 'https://cdn.jsdelivr.net/npm/jspdf-autotable@3/dist/jspdf.plugin.autotable.min.js';

const COULEURS_SECTIONS_PDF = {
  coutanciere: [61, 153, 48],
  jahan: [234, 88, 12],
  olympie: [59, 130, 246],
  exterieur: [100, 116, 139],
  'non-defini': [180, 130, 30],
};

const COLONNES_PDF_DOMICILE = [
  'Horaire',
  'Équipe',
  'Adversaire',
  'Table',
  'Arbitrage',
  'Arb. backup',
  'Suivi',
  'Resp. Salle',
  'Animation',
  'Anim Indispo',
];

const COLONNES_PDF_EXTERIEUR = ['Horaire', 'Club hôte', 'Équipe', 'Gymnase'];

let libsPdfChargees = false;

function chargerScript(url) {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${url}"]`)) {
      resolve();
      return;
    }
    const script = document.createElement('script');
    script.src = url;
    script.onload = resolve;
    script.onerror = () => reject(new Error(`Échec du chargement : ${url}`));
    document.head.appendChild(script);
  });
}

async function chargerBibliothequesPdf() {
  if (libsPdfChargees && window.jspdf?.jsPDF) return;
  await chargerScript(URL_JSPDF);
  await chargerScript(URL_JSPDF_AUTOTABLE);
  libsPdfChargees = true;
}

function nettoyerTextePdf(texte) {
  return String(texte ?? '')
    .replace(/[\u00A0\u202F]/g, ' ')
    .replace(/[’‘]/g, '\'')
    .replace(/[“”]/g, '"')
    .replace(/œ/g, 'oe')
    .replace(/Œ/g, 'OE')
    .replace(/≤/g, '<=')
    .replace(/≥/g, '>=')
    .replace(/→/g, '->')
    .replace(/…/g, '...')
    .replace(/[–—]/g, '-')
    .replace(/·/g, '|');
}

function comparerHoraires(a, b) {
  const ma = horaireVersMinutes(a.horaire) ?? 9999;
  const mb = horaireVersMinutes(b.horaire) ?? 9999;
  if (ma !== mb) return ma - mb;
  return (a.poule || '').localeCompare(b.poule || '');
}

/**
 * Prépare les sections et blocs ordonnés du kifekoi pour l'export PDF (fonction pure).
 * @param {Array<Object>} matchs
 * @returns {Array<{ salle: string, titre: string, blocs: Array<Object> }>}
 */
export function preparerDonneesKifekoiPdf(matchs) {
  if (!matchs || matchs.length === 0) return [];
  const sections = [];

  SALLES_AFFICHEES.forEach((salle) => {
    const liste = matchs.filter((m) => m.salle === salle);
    if (liste.length === 0) return;
    const blocs = [];

    if (salle === 'non-defini') {
      const parPoule = (a, b) => (a.poule || '').localeCompare(b.poule || '');
      const dom = liste.filter((m) => m.estDomicile).map((m) => ({ ...m })).sort(parPoule);
      const ext = liste.filter((m) => !m.estDomicile).map((m) => ({ ...m })).sort(parPoule);
      if (dom.length > 0) {
        KifekoiRenderer.assignerTables(dom);
        blocs.push({ sousTitre: 'Domicile — gymnase à définir', nomSalle: '', estDomicile: true, matchs: dom });
      }
      if (ext.length > 0) {
        blocs.push({ sousTitre: 'Extérieur — à définir', nomSalle: '', estDomicile: false, matchs: ext });
      }
    } else {
      const parJour = new Map();
      liste.forEach((m) => {
        const cleJour = m.dateISO || '';
        if (!parJour.has(cleJour)) parJour.set(cleJour, { label: m.jour || '', matchs: [] });
        parJour.get(cleJour).matchs.push({ ...m });
      });
      const estDomicile = salle !== 'exterieur';
      [...parJour.entries()]
        .sort(([a], [b]) => a.localeCompare(b))
        .forEach(([, { label, matchs: matchsDuJour }]) => {
          const tries = matchsDuJour.sort(comparerHoraires);
          if (estDomicile) KifekoiRenderer.assignerTables(tries);
          blocs.push({
            sousTitre: KifekoiRenderer.capitalise(label || ''),
            nomSalle: estDomicile ? (tries[0]?.nom_salle || '') : '',
            estDomicile,
            matchs: tries,
          });
        });
    }

    sections.push({
      salle,
      titre: `${LIBELLES_SECTIONS[salle]} (${liste.length})`,
      blocs,
    });
  });

  return sections;
}

/**
 * Liste chronologiquement les semaines à venir (dimanche >= aujourd'hui) ayant au moins un match.
 * @param {Object} modele
 * @param {Object} config
 * @param {Date} [aujourdhui]
 * @returns {Array<{ semaine: string, libelleSemaine: string, matchs: Array<Object> }>}
 */
export function listerSemainesFuturesAvecMatchs(modele, config, aujourdhui = new Date()) {
  const limite = formaterDateIso(aujourdhui);
  const resultat = [];
  (config?.semaines || []).forEach((s) => {
    const dates = calculerDatesWeekEnd(s.semaine);
    if (!dates || formaterDateIso(dates.dimanche) < limite) return;
    const matchs = construireMatchsKifekoi(modele, s.semaine);
    if (matchs.length === 0) return;
    resultat.push({
      semaine: s.semaine,
      libelleSemaine: s.libelle || s.semaine,
      commentaireJournee: obtenirCommentaireJournee(config, s.semaine),
      matchs,
    });
  });
  return resultat.sort((a, b) => a.semaine.localeCompare(b.semaine));
}

function dessinerSemaineKifekoiDansPdf(doc, matchs, info, contexte) {
  const { largeurPage, hauteurPage, marge, largeurUtile, dateJour } = contexte;
  const semaine = info.semaine || 'semaine';
  const libelleSemaine = (info.libelleSemaine || semaine).replace(/\n/g, ' ');

  const commentaireJournee = (info.commentaireJournee || '').trim();
  const lignesComm = commentaireJournee
    ? doc.splitTextToSize(nettoyerTextePdf(commentaireJournee), largeurUtile)
    : [];
  const hauteurBandeau = lignesComm.length > 0 ? 23 + lignesComm.length * 4.2 : 22;

  // En-tête de la semaine (inclut le commentaire colonne A s'il existe)
  doc.setFillColor(26, 29, 39);
  doc.rect(0, 0, largeurPage, hauteurBandeau, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text(nettoyerTextePdf(`KIFEKOI - ${libelleSemaine} (${semaine})`), marge, 10.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(nettoyerTextePdf(`${resumerStatutsKifekoi(matchs)} | Genere le ${dateJour}`), marge, 16.5);
  if (lignesComm.length > 0) {
    doc.setTextColor(255, 224, 130);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.text(lignesComm, marge, 22);
  }

  let y = hauteurBandeau + 7;
  const sections = preparerDonneesKifekoiPdf(matchs);

  sections.forEach((section) => {
    const couleur = COULEURS_SECTIONS_PDF[section.salle] || [100, 116, 139];

    if (y > hauteurPage - 36) {
      doc.addPage();
      y = 16;
    }

    doc.setFillColor(...couleur);
    doc.roundedRect(marge, y, largeurUtile, 7.5, 1.2, 1.2, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text(nettoyerTextePdf(section.titre.toUpperCase()), marge + 3, y + 5.1);
    y += 10;

    section.blocs.forEach((bloc) => {
      if (y > hauteurPage - 28) {
        doc.addPage();
        y = 16;
      }

      const libBloc = bloc.nomSalle
        ? `${bloc.sousTitre} - ${bloc.nomSalle}`
        : bloc.sousTitre;
      if (libBloc) {
        doc.setTextColor(40, 44, 52);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9);
        doc.text(nettoyerTextePdf(libBloc), marge, y + 3.5);
        y += 5.5;
      }

      const entetes = bloc.estDomicile ? COLONNES_PDF_DOMICILE : COLONNES_PDF_EXTERIEUR;
      const corps = bloc.matchs.map((m) => {
        if (bloc.estDomicile) {
          const arb = [m.arb1, m.arb2].filter(Boolean).join(' / ');
          return [
            m.horaire || '-',
            m.poule || '-',
            m.adversaire || '-',
            m._table || '-',
            arb ? `(D) ${arb}` : '',
            '',
            '',
            '',
            '',
            '',
          ].map(nettoyerTextePdf);
        }
        return [
          m.horaire || '-',
          m.club_hote || '-',
          m.poule || '-',
          m.nom_salle || '-',
        ].map(nettoyerTextePdf);
      });

      doc.autoTable({
        startY: y,
        margin: { left: marge, right: marge, bottom: 14 },
        head: [entetes.map(nettoyerTextePdf)],
        body: corps,
        theme: 'grid',
        styles: {
          font: 'helvetica',
          fontSize: 8,
          cellPadding: 2,
          textColor: [30, 35, 45],
          lineColor: [200, 206, 214],
          lineWidth: 0.2,
          valign: 'middle',
        },
        headStyles: {
          fillColor: [46, 52, 64],
          textColor: [255, 255, 255],
          fontStyle: 'bold',
          fontSize: 7.5,
        },
        alternateRowStyles: {
          fillColor: [246, 248, 250],
        },
        columnStyles: bloc.estDomicile
          ? { 0: { cellWidth: 16, fontStyle: 'bold' }, 1: { cellWidth: 24, fontStyle: 'bold' }, 2: { cellWidth: 46 } }
          : { 0: { cellWidth: 18, fontStyle: 'bold' }, 1: { cellWidth: 65 }, 2: { cellWidth: 30 } },
      });

      y = doc.lastAutoTable.finalY + 5;
    });

    y += 2;
  });
}

function ajouterPiedDePagePdf(doc, libelleGauche, contexte) {
  const { largeurPage, hauteurPage, marge } = contexte;
  const nbPages = doc.internal.getNumberOfPages();
  for (let p = 1; p <= nbPages; p += 1) {
    doc.setPage(p);
    doc.setTextColor(120, 128, 140);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text(nettoyerTextePdf(libelleGauche), marge, hauteurPage - 6);
    doc.text(`Page ${p} / ${nbPages}`, largeurPage - marge, hauteurPage - 6, { align: 'right' });
  }
}

/**
 * Génère et télécharge un unique PDF A4 paysage regroupant toutes les semaines à venir ayant des matchs.
 * @param {Object} modele
 * @param {Object} config
 * @param {Date} [aujourdhui]
 * @returns {Promise<{ nomFichier: string, nbSemaines: number }>}
 */
export async function exporterKifekoiPdfToutesSemainesFutures(modele, config, aujourdhui = new Date()) {
  const semaines = listerSemainesFuturesAvecMatchs(modele, config, aujourdhui);
  if (semaines.length === 0) {
    throw new Error('Aucun match trouvé sur les semaines à venir.');
  }

  await chargerBibliothequesPdf();
  const JsPdfCtor = window.jspdf?.jsPDF;
  if (!JsPdfCtor) {
    throw new Error('La bibliothèque jsPDF n\'est pas disponible.');
  }

  const doc = new JsPdfCtor({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const marge = 12;
  const largeurPage = doc.internal.pageSize.getWidth();
  const contexte = {
    largeurPage,
    hauteurPage: doc.internal.pageSize.getHeight(),
    marge,
    largeurUtile: largeurPage - marge * 2,
    dateJour: aujourdhui.toLocaleDateString('fr-FR'),
  };

  semaines.forEach((s, index) => {
    if (index > 0) doc.addPage();
    dessinerSemaineKifekoiDansPdf(doc, s.matchs, s, contexte);
  });

  ajouterPiedDePagePdf(doc, `Super Chapelaine - Kifekoi (${semaines.length} semaines a venir)`, contexte);

  const nomFichier = `kifekoi_semaines_futures_${formaterDateIso(aujourdhui)}.pdf`;
  doc.save(nomFichier);
  return { nomFichier, nbSemaines: semaines.length };
}

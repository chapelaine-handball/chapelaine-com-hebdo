/**
 * Contrôleur principal du module Planification (#module-planification).
 * - Charge exclusivement par défaut les 6 exports CSV assets/csv/export-0.csv à export-5.csv.
 * - Orchestre la matrice interactive, l'équité des salles Alliance, les éditeurs
 *   (Ligne 3, week-ends spéciaux / indisponibilités, règles du moteur),
 *   la confirmation utilisateur avant d'ouvrir le dimanche à 09h00,
 *   la modale de forçage avec commentaire obligatoire et la sync bidirectionnelle Google Sheets.
 */

import {
  FICHIERS_CSV_PLANIFICATION_DEFAUT,
  SALLES_PARTENAIRES_DEFAUT,
  creerConfigurationInitiale,
  normaliserConfigurationChargee,
} from './config-defaut.js';
import {
  construireModeleCalendrier,
  horaireVersMinutes,
  minutesVersHoraireHHMM,
} from './modele-calendrier.js';
import {
  choisirSemaineParDefaut,
  construireMatchsKifekoi,
  exporterKifekoiPdfToutesSemainesFutures,
  listerSemainesFuturesAvecMatchs,
  obtenirCommentaireJournee,
  rendreKifekoiPrevisualisation,
  resumerStatutsKifekoi,
} from './kifekoi-previsualisation.js';
import {
  listerInversionsPossibles,
  planifierSaison,
  validerEtCreerForcage,
  validerEtCreerInversion,
} from './moteur-planification.js';
import {
  echapperHtml,
  filtrerMatchsConclusions,
  genererCsvConclusions,
  rendreConclusionsHtml,
  rendreEditeurLigne3Html,
  rendreEditeurReglesHtml,
  rendreEditeurWeekendsHtml,
  rendreEquiteHtml,
  rendreLegendeLigne48Html,
  rendreMatriceHtml,
  rendreStatsHtml,
} from './rendu-calendrier.js';
import {
  chargerDepuisGoogleSheets,
  chargerDepuisLocalStorage,
  chargerGrilleVerificationSheets,
  comparerPlanificationAvecSheets,
  effacerLocalStorage,
  exporterEtatEnJson,
  exporterVersGoogleSheets,
  parserEtatJson,
  sauvegarderDansLocalStorage,
} from './sheets-planification.js';

const etat = {
  fichiersCsv: [],
  config: null,
  modele: null,
  ongletActif: 'calendrier',
  vueConclusionsActive: 'laurent',
  vueParametresActive: 'ligne3',
  colonneEdit: 'SF-1',
  semaineEdit: '2027-12',
  semaineKifekoi: '',
  filtres: {
    phase: 'toutes',
    statut: 'tous',
  },
  filtresConclusions: {
    laurent: { salle: '', clubPorteur: '', semaine: '', collectif: '' },
    christophe: { salle: '', clubPorteur: '', semaine: '', collectif: '' },
    treillieres: { origine: '', salle: '', clubPorteur: '', semaine: '', collectif: '' },
  },
  nonPlaces: [],
  demandesOuverture9h: [],
  cleModale: null,
  grilleVerifSheet: null,
  ecartsSheet: null,
  horodatageVerifSheet: null,
  nomOngletVerifSheet: '',
};

function afficherStatut(message, type = 'info') {
  const el = document.getElementById('planif-statut-sync');
  if (!el) return;
  el.textContent = message;
  el.className = `planif-statut-sync planif-statut-sync--${type}`;
  el.classList.remove('hidden');
}

function persisterConfig() {
  sauvegarderDansLocalStorage(etat.config);
}

function recalculerModele() {
  etat.modele = construireModeleCalendrier(etat.fichiersCsv, etat.config);
}

function rendreAlerte9h() {
  const el = document.getElementById('planif-alerte-9h');
  if (!el) return;
  if (!etat.demandesOuverture9h || etat.demandesOuverture9h.length === 0) {
    el.classList.add('hidden');
    el.innerHTML = '';
    return;
  }

  const cartes = etat.demandesOuverture9h.map((d) => {
    const matchs = d.matchsDebordement.map((m) => `${m.idColonne} (${m.adversaire})`).join(', ');
    return `
      <div class="planif-alerte-9h-item">
        <div>
          <strong>Débordement dimanche sur ${echapperHtml(d.libelleSemaine)} (${echapperHtml(d.semaine)}) :</strong>
          ${d.nbDebloques} rencontre(s) ne rentrent pas dès 10h00 (${echapperHtml(matchs)}).
          Autoriser le début des matchs à <strong>09h00</strong> ce dimanche ?
        </div>
        <div class="planif-alerte-9h-actions">
          <button type="button" class="planif-btn btn-generer" data-autoriser-9h="${echapperHtml(d.semaine)}">Oui, commencer à 09h00</button>
          <button type="button" class="planif-btn planif-btn--secondary" data-refuser-9h="${echapperHtml(d.semaine)}">Non, laisser à arbitrer</button>
        </div>
      </div>
    `;
  }).join('');

  el.innerHTML = cartes;
  el.classList.remove('hidden');

  el.querySelectorAll('[data-autoriser-9h]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const sem = btn.dataset.autoriser9h;
      etat.config.semainesAutorisees9h[sem] = true;
      persisterConfig();
      lancerPlanificationAuto();
      afficherStatut(`Ouverture dimanche 09h00 autorisée pour ${sem} et planning recalculé.`, 'ok');
    });
  });

  el.querySelectorAll('[data-refuser-9h]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const sem = btn.dataset.refuser9h;
      etat.demandesOuverture9h = etat.demandesOuverture9h.filter((d) => d.semaine !== sem);
      rendreAlerte9h();
    });
  });
}

function activerOnglet(nom) {
  etat.ongletActif = nom;
  document.querySelectorAll('#module-planification .planif-tab').forEach((t) => {
    t.classList.toggle('active', t.dataset.planifTab === nom);
  });
  document.querySelectorAll('#module-planification .planif-panel--main').forEach((p) => {
    p.classList.toggle('hidden', p.id !== `planif-panel-${nom}`);
  });
}

function activerSousVueConclusions(vue) {
  etat.vueConclusionsActive = vue;
  document.querySelectorAll('#module-planification [data-concl-vue]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.conclVue === vue);
  });
  ['laurent', 'christophe', 'treillieres'].forEach((id) => {
    document.getElementById(`planif-panel-conclusions-${id}`)?.classList.toggle('hidden', id !== vue);
  });
}

function activerSousVueParametres(vue) {
  etat.vueParametresActive = vue;
  document.querySelectorAll('#module-planification [data-param-vue]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.paramVue === vue);
  });
  ['ligne3', 'weekends', 'regles'].forEach((id) => {
    document.getElementById(`planif-panel-${id}`)?.classList.toggle('hidden', id !== vue);
  });
}

function recalculerEcartsSheet() {
  if (etat.grilleVerifSheet && etat.modele && etat.config) {
    etat.ecartsSheet = comparerPlanificationAvecSheets(etat.modele, etat.config, etat.grilleVerifSheet);
  } else {
    etat.ecartsSheet = null;
  }
}

function rendreBandeauVerification() {
  const bandeau = document.getElementById('planif-verif-bandeau');
  const btnFermer = document.getElementById('planif-btn-fermer-verif');
  if (!bandeau) return;

  if (!etat.grilleVerifSheet || !etat.ecartsSheet) {
    bandeau.classList.add('hidden');
    bandeau.innerHTML = '';
    btnFermer?.classList.add('hidden');
    return;
  }

  btnFermer?.classList.remove('hidden');
  const nbEcarts = etat.ecartsSheet.size;
  const heure = etat.horodatageVerifSheet
    ? new Date(etat.horodatageVerifSheet).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
    : '';
  const nom = etat.nomOngletVerifSheet || 'Calendrier';
  const suffixeHeure = heure ? ` (vérifié à ${heure})` : '';

  if (nbEcarts > 0) {
    bandeau.className = 'planif-verif-bandeau planif-verif-bandeau--alerte';
    bandeau.textContent = `⚠ ${nbEcarts} cellule(s) en écart par rapport au Google Sheet « ${nom} »${suffixeHeure}. Survolez ou cliquez sur une cellule encadrée en rouge pour voir le détail.`;
  } else {
    bandeau.className = 'planif-verif-bandeau planif-verif-bandeau--ok';
    bandeau.textContent = `✅ Aucun écart détecté — la planification concorde avec le Google Sheet « ${nom} »${suffixeHeure}.`;
  }
  bandeau.classList.remove('hidden');
}

function rendreTout() {
  if (!etat.modele) return;

  recalculerEcartsSheet();

  const statsEl = document.getElementById('planif-stats');
  if (statsEl) statsEl.innerHTML = rendreStatsHtml(etat.modele, etat.nonPlaces.length);

  rendreBandeauVerification();

  const matriceWrap = document.getElementById('planif-matrice-wrap');
  if (matriceWrap) {
    matriceWrap.innerHTML = rendreMatriceHtml(etat.modele, etat.config, etat.filtres, etat.ecartsSheet);
    brancherInteractionsMatrice(matriceWrap);
  }

  const legendeEl = document.getElementById('planif-legende');
  if (legendeEl) legendeEl.innerHTML = rendreLegendeLigne48Html();

  rendreAlerte9h();
  rendrePanneauEquite();
  rendrePanneauLigne3();
  rendrePanneauWeekends();
  rendrePanneauRegles();
  rendrePanneauKifekoi();
  rendrePanneauConclusions('laurent');
  rendrePanneauConclusions('christophe');
  rendrePanneauConclusions('treillieres');
}

function exporterConclusionsCsv(typeVue) {
  if (!etat.modele || !etat.config) return;
  const filtres = etat.filtresConclusions[typeVue] || {};
  const { contenuCsv, nbMatchs } = genererCsvConclusions(etat.modele, etat.config, typeVue, filtres);
  if (nbMatchs === 0) return;

  const maintenant = new Date();
  const dateJour = [
    maintenant.getFullYear(),
    String(maintenant.getMonth() + 1).padStart(2, '0'),
    String(maintenant.getDate()).padStart(2, '0'),
  ].join('-');
  const nomFichier = `conclusions_${typeVue}_${dateJour}.csv`;

  const blob = new Blob([contenuCsv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const lien = document.createElement('a');
  lien.href = url;
  lien.download = nomFichier;
  lien.click();
  URL.revokeObjectURL(url);
  afficherStatut(`Export CSV généré : ${nbMatchs} match(s) (${nomFichier}).`, 'ok');
}

function rendrePanneauConclusions(typeVue) {
  const el = document.getElementById(`planif-conclusions-${typeVue}-contenu`);
  if (!el || !etat.modele || !etat.config) return;
  const compteurEl = document.getElementById(`planif-count-${typeVue}`);
  if (compteurEl) {
    compteurEl.textContent = String(filtrerMatchsConclusions(etat.modele, typeVue).length);
  }
  const filtres = etat.filtresConclusions[typeVue];
  el.innerHTML = rendreConclusionsHtml(etat.modele, etat.config, typeVue, filtres);

  el.querySelectorAll('select[data-concl-filtre]').forEach((sel) => {
    sel.addEventListener('change', () => {
      filtres[sel.dataset.conclFiltre] = sel.value;
      rendrePanneauConclusions(typeVue);
    });
  });

  el.querySelector('[data-concl-export-csv]')?.addEventListener('click', () => {
    exporterConclusionsCsv(typeVue);
  });

  el.querySelectorAll('[data-action-cell]').forEach((ligne) => {
    ligne.addEventListener('click', () => {
      ouvrirModaleCellule(ligne.dataset.actionCell);
    });
  });
}

function rendrePanneauKifekoi() {
  const select = document.getElementById('planif-kifekoi-semaine');
  const contenu = document.getElementById('planif-kifekoi-contenu');
  if (!select || !contenu || !etat.config || !etat.modele) return;

  if (!etat.semaineKifekoi) etat.semaineKifekoi = choisirSemaineParDefaut(etat.config);
  select.innerHTML = etat.config.semaines
    .map((s) => {
      const libelle = (s.libelle || s.semaine).replace(/\n/g, ' ');
      const choisie = s.semaine === etat.semaineKifekoi ? ' selected' : '';
      const aNote = obtenirCommentaireJournee(etat.config, s.semaine) ? ' 💬' : '';
      return `<option value="${echapperHtml(s.semaine)}"${choisie}>${echapperHtml(libelle)} (${echapperHtml(s.semaine)})${aNote}</option>`;
    })
    .join('');

  const infoSemaine = etat.config.semaines.find((s) => s.semaine === etat.semaineKifekoi);
  const matchs = construireMatchsKifekoi(etat.modele, etat.semaineKifekoi);
  rendreKifekoiPrevisualisation(contenu, matchs, {
    semaine: etat.semaineKifekoi,
    libelleSemaine: infoSemaine?.libelle || etat.semaineKifekoi,
    commentaireJournee: obtenirCommentaireJournee(etat.config, etat.semaineKifekoi),
  });
  const resume = document.getElementById('planif-kifekoi-resume');
  if (resume) resume.textContent = resumerStatutsKifekoi(matchs);
  const btnPdfFutur = document.getElementById('planif-kifekoi-export-pdf-futur');
  if (btnPdfFutur) {
    btnPdfFutur.disabled = listerSemainesFuturesAvecMatchs(etat.modele, etat.config).length === 0;
  }
}

function changerSemaineKifekoi(decalage) {
  const semaines = etat.config.semaines.map((s) => s.semaine);
  const index = semaines.indexOf(etat.semaineKifekoi) + decalage;
  if (index < 0 || index >= semaines.length) return;
  etat.semaineKifekoi = semaines[index];
  rendrePanneauKifekoi();
}

function brancherInteractionsMatrice(conteneur) {
  conteneur.querySelectorAll('[data-action-col]').forEach((el) => {
    el.addEventListener('click', () => {
      etat.colonneEdit = el.dataset.actionCol;
      rendrePanneauLigne3();
      activerOnglet('parametres');
      activerSousVueParametres('ligne3');
    });
  });
  conteneur.querySelectorAll('[data-action-sem]').forEach((el) => {
    el.addEventListener('click', () => {
      etat.semaineEdit = el.dataset.actionSem;
      rendrePanneauWeekends();
      activerOnglet('parametres');
      activerSousVueParametres('weekends');
    });
  });
  conteneur.querySelectorAll('[data-action-cell]').forEach((el) => {
    el.addEventListener('click', () => {
      ouvrirModaleCellule(el.dataset.actionCell);
    });
  });
}

function rendrePanneauEquite() {
  const el = document.getElementById('planif-equite-contenu');
  if (!el) return;
  el.innerHTML = rendreEquiteHtml(etat.modele, etat.config);
  el.querySelectorAll('input[data-aj-col]').forEach((inp) => {
    inp.addEventListener('change', () => {
      const col = inp.dataset.ajCol;
      const salle = inp.dataset.ajSalle;
      if (!etat.config.ajustementsEquite[col]) etat.config.ajustementsEquite[col] = {};
      etat.config.ajustementsEquite[col][salle] = parseInt(inp.value) || 0;
      persisterConfig();
      recalculerModele();
      rendreTout();
    });
  });
}

function rendrePanneauLigne3() {
  const el = document.getElementById('planif-ligne3-contenu');
  if (!el) return;
  el.innerHTML = rendreEditeurLigne3Html(etat.config, etat.colonneEdit);

  const select = document.getElementById('planif-l3-select');
  select?.addEventListener('change', () => {
    etat.colonneEdit = select.value;
    rendrePanneauLigne3();
  });

  const obtenirColonne = () => etat.config.colonnes.find((c) => c.id === etat.colonneEdit);

  document.getElementById('planif-km-ajouter')?.addEventListener('click', () => {
    const col = obtenirColonne();
    if (!col) return;
    if (!Array.isArray(col.ligne3.tranchesKm)) col.ligne3.tranchesKm = [];
    col.ligne3.tranchesKm.push({
      maxKm: 100,
      samedi: { debut: '14:30', fin: '19:00' },
      dimanche: { debut: '10:00', fin: '16:00' },
    });
    rendrePanneauLigne3();
  });

  el.querySelectorAll('[data-km-suppr]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const col = obtenirColonne();
      if (!col) return;
      col.ligne3.tranchesKm.splice(parseInt(btn.dataset.kmSuppr), 1);
      rendrePanneauLigne3();
    });
  });

  document.getElementById('planif-l3-enregistrer')?.addEventListener('click', () => {
    const col = obtenirColonne();
    if (!col) return;
    col.division = document.getElementById('planif-l3-division').value.trim().replace(/\s*\/\s*/g, '\n');
    col.ligne3.ballon = document.getElementById('planif-l3-ballon').value.trim();
    col.ligne3.formatJeu = document.getElementById('planif-l3-format').value.trim();
    col.ligne3.dureeCreneauMin = Math.max(45, parseInt(document.getElementById('planif-l3-duree').value) || 90);
    col.ligne3.samedi.debut = document.getElementById('planif-l3-sam-debut').value;
    col.ligne3.samedi.fin = document.getElementById('planif-l3-sam-fin').value;
    col.ligne3.dimanche.matinDebut = document.getElementById('planif-l3-dim-m-debut').value;
    col.ligne3.dimanche.matinFin = document.getElementById('planif-l3-dim-m-fin').value;
    col.ligne3.dimanche.apresMidiDebut = document.getElementById('planif-l3-dim-a-debut').value;
    col.ligne3.dimanche.apresMidiFin = document.getElementById('planif-l3-dim-a-fin').value;

    const sallesCochees = col.clubPur === 'porterie'
      ? ['jahan']
      : [...el.querySelectorAll('input[data-l3-salle]:checked')].map((i) => i.dataset.l3Salle);
    if (sallesCochees.length > 0) col.sallesAutorisees = sallesCochees;

    const tranchesMaj = [];
    const nb = col.ligne3.tranchesKm?.length || 0;
    for (let i = 0; i < nb; i++) {
      const champ = (nom) => el.querySelector(`[data-km-idx="${i}"][data-km-champ="${nom}"]`)?.value ?? '';
      const maxBrut = champ('maxKm').trim();
      tranchesMaj.push({
        maxKm: maxBrut === '' ? null : parseInt(maxBrut),
        samedi: { debut: champ('samDebut'), fin: champ('samFin') },
        dimanche: { debut: champ('dimDebut'), fin: champ('dimFin') },
      });
    }
    col.ligne3.tranchesKm = tranchesMaj;

    persisterConfig();
    recalculerModele();
    rendreTout();
    afficherStatut(`Contraintes Ligne 3 enregistrées pour ${col.id}.`, 'ok');
  });
}

function rendrePanneauWeekends() {
  const el = document.getElementById('planif-weekends-contenu');
  if (!el) return;
  el.innerHTML = rendreEditeurWeekendsHtml(etat.config, etat.semaineEdit);

  const select = document.getElementById('planif-we-select');
  select?.addEventListener('change', () => {
    etat.semaineEdit = select.value;
    rendrePanneauWeekends();
  });

  const obtenirSemaine = () => etat.config.semaines.find((s) => s.semaine === etat.semaineEdit);

  document.getElementById('planif-indisp-ajouter')?.addEventListener('click', () => {
    const sem = obtenirSemaine();
    if (!sem) return;
    if (!Array.isArray(sem.indisponibilitesSalles)) sem.indisponibilitesSalles = [];
    sem.indisponibilitesSalles.push({
      id: `indisp-${Date.now()}`,
      salle: document.getElementById('planif-indisp-salle').value,
      jourSemaine: document.getElementById('planif-indisp-jour').value,
      debut: document.getElementById('planif-indisp-debut').value,
      fin: document.getElementById('planif-indisp-fin').value,
      motif: document.getElementById('planif-indisp-motif').value.trim() || 'Indisponible',
    });
    persisterConfig();
    rendrePanneauWeekends();
    rendreTout();
  });

  el.querySelectorAll('[data-indisp-suppr]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const sem = obtenirSemaine();
      if (!sem) return;
      sem.indisponibilitesSalles.splice(parseInt(btn.dataset.indispSuppr), 1);
      persisterConfig();
      rendreTout();
    });
  });

  document.getElementById('planif-we-enregistrer')?.addEventListener('click', () => {
    const sem = obtenirSemaine();
    if (!sem) return;
    sem.codeJournee = document.getElementById('planif-we-code').value.trim();
    sem.commentaireJournee = document.getElementById('planif-we-commentaire')?.value.trim() || '';
    sem.vacances = document.getElementById('planif-we-vacances').checked;
    etat.config.semainesAutorisees9h[sem.semaine] = document.getElementById('planif-we-9h').checked;

    const nouvellesSurcharges = {};
    etat.config.colonnes.forEach((col) => {
      const type = el.querySelector(`select[data-sur-col="${col.id}"]`)?.value || '';
      const lib = el.querySelector(`input[data-sur-col="${col.id}"]`)?.value?.trim() || '';
      if (type) {
        const libDefaut = type === 'coupe' ? 'Coupe' : type === 'finale' ? 'FINALE 44' : 'R';
        nouvellesSurcharges[col.id] = { type, libelle: lib || libDefaut };
      }
    });
    sem.surchargesCategories = nouvellesSurcharges;

    persisterConfig();
    recalculerModele();
    rendreTout();
    afficherStatut(`Configuration du week-end ${sem.semaine} enregistrée.`, 'ok');
  });
}

function rendrePanneauRegles() {
  const el = document.getElementById('planif-regles-contenu');
  if (!el) return;
  el.innerHTML = rendreEditeurReglesHtml(etat.config);

  el.querySelectorAll('input[data-regle-active]').forEach((chk) => {
    chk.addEventListener('change', () => {
      const id = chk.dataset.regleActive;
      if (!etat.config.reglesConfig[id]) etat.config.reglesConfig[id] = {};
      etat.config.reglesConfig[id].active = chk.checked;
      persisterConfig();
    });
  });
  el.querySelectorAll('input[data-regle-poids]').forEach((inp) => {
    inp.addEventListener('change', () => {
      const id = inp.dataset.reglePoids;
      if (!etat.config.reglesConfig[id]) etat.config.reglesConfig[id] = {};
      etat.config.reglesConfig[id].poids = Math.max(0, parseInt(inp.value) || 0);
      persisterConfig();
    });
  });
}

function ouvrirModaleCellule(cle) {
  const evt = etat.modele?.evenementsParCle?.get(cle);
  const modale = document.getElementById('planif-modale');
  const titre = document.getElementById('planif-modale-titre');
  const body = document.getElementById('planif-modale-body');
  if (!modale || !body || !titre) return;

  const ecartSheet = etat.ecartsSheet?.get(cle) || null;
  const blocEcartHtml = ecartSheet
    ? `
      <div class="planif-modale-ecart">
        <div class="planif-modale-ecart-titre">⚠ Écart détecté avec le Google Sheet</div>
        <ul>${ecartSheet.details.map((d) => `<li>${echapperHtml(d)}</li>`).join('')}</ul>
      </div>
    `
    : '';

  if (!evt) {
    if (!ecartSheet) return;
    const [semaine, idColonne] = cle.split(':');
    etat.cleModale = cle;
    titre.textContent = `${idColonne} — Écart Google Sheet (${semaine})`;
    body.innerHTML = `
      ${blocEcartHtml}
      <p class="planif-modale-lock">
        Aucun match actif n'est présent dans l'application pour cette cellule, mais le Google Sheet contient une rencontre planifiée.
      </p>
      <div class="planif-modale-recap">
        <div><strong>Texte Google Sheet :</strong> ${echapperHtml(ecartSheet.sheet.texte.replace(/\n/g, ' ')) || '—'}</div>
      </div>
    `;
    modale.classList.remove('hidden');
    return;
  }

  etat.cleModale = cle;
  const col = etat.config.colonnes.find((c) => c.id === evt.idColonne);
  titre.textContent = `${evt.idColonne} — ${evt.adversaire} (${evt.semaine})`;

  const blocAlerteOlympieHtml = evt.estDomicile && evt.statut !== 'conclu' && evt.salleEffectif === 'olympie'
    ? '<div class="planif-modale-alerte-olympie">⚠ Match prévu à Olympie : ce créneau doit être validé avant d\'être conclu.</div>'
    : '';

  const infos = `
    ${blocEcartHtml}
    ${blocAlerteOlympieHtml}
    <div class="planif-modale-infos">
      <div><strong>Statut :</strong> ${echapperHtml(evt.statut)}${evt.verrouille ? ' 🔒' : ''}</div>
      <div><strong>Lieu :</strong> ${evt.estDomicile ? 'Domicile' : 'Extérieur'}</div>
      <div><strong>Durée créneau :</strong> ${evt.dureeMin} min</div>
      <div><strong>Distance estimée :</strong> ${evt.distanceKm !== null ? `${evt.distanceKm} km (simple)` : 'Non référencée'}</div>
      ${evt.maillotVert ? '<div><strong>Maillot visiteur :</strong> Vert ([V])</div>' : ''}
      ${evt.detailsTriangulaire ? `<div><strong>Triangulaire :</strong><br>${echapperHtml(evt.detailsTriangulaire).replace(/\n/g, '<br>')}</div>` : ''}
    </div>
  `;

  if (evt.statut === 'conclu' || !evt.estDomicile) {
    body.innerHTML = `
      ${infos}
      <p class="planif-modale-lock">
        ${evt.statut === 'conclu'
          ? 'Ce match est déjà conclu et verrouillé : sa salle, son jour et son horaire ne peuvent plus être modifiés.'
          : 'Rencontre à l\'extérieur (lecture seule).'}
      </p>
      <div class="planif-modale-recap">
        ${evt.salleEffectif ? `<div><strong>Salle :</strong> ${echapperHtml(SALLES_PARTENAIRES_DEFAUT[evt.salleEffectif]?.nom || evt.salleEffectif)}</div>` : ''}
        ${evt.jourSemaine ? `<div><strong>Jour :</strong> ${echapperHtml(evt.jourSemaine)}</div>` : ''}
        ${evt.horaireEffectif ? `<div><strong>Horaire :</strong> ${echapperHtml(evt.horaireEffectif)}</div>` : ''}
        ${evt.commentaire ? `<div><strong>Note :</strong> ${echapperHtml(evt.commentaire)}</div>` : ''}
      </div>
    `;
    modale.classList.remove('hidden');
    return;
  }

  const sallesModale = evt.estEquipePorterie
    ? [SALLES_PARTENAIRES_DEFAUT.jahan]
    : Object.values(SALLES_PARTENAIRES_DEFAUT);
  const salleParDefaut = evt.estEquipePorterie
    ? 'jahan'
    : (evt.salleEffectif || col?.sallesAutorisees?.[0] || 'coutanciere');

  const optionsSalles = sallesModale.map((s) => {
    let suffixe = '';
    if (evt.estEquipePorterie) {
      suffixe = ' (exclusif Porterie)';
    } else if (!s.auto) {
      suffixe = ' (manuel uniquement)';
    } else if (!col?.sallesAutorisees.includes(s.id)) {
      suffixe = ' (hors défaut)';
    }
    return `
      <option value="${s.id}" ${salleParDefaut === s.id ? 'selected' : ''}>
        ${echapperHtml(s.nom)}${suffixe}
      </option>
    `;
  }).join('');

  body.innerHTML = `
    ${infos}
    <form id="planif-modale-form" class="planif-modale-form">
      <div class="planif-form-grid">
        <label class="fkm-field">Salle
          <select id="planif-modale-salle" ${evt.estEquipePorterie ? 'disabled' : ''}>${optionsSalles}</select>
        </label>
        <label class="fkm-field">Jour
          <select id="planif-modale-jour">
            <option value="samedi" ${evt.jourSemaine !== 'dimanche' ? 'selected' : ''}>Samedi</option>
            <option value="dimanche" ${evt.jourSemaine === 'dimanche' ? 'selected' : ''}>Dimanche</option>
          </select>
        </label>
        <label class="fkm-field">Horaire (coup d'envoi)
          <input type="time" id="planif-modale-horaire" value="${echapperHtml(evt.horaireEffectif || '15:00')}" required>
        </label>
      </div>
      <div id="planif-modale-occupes" class="planif-modale-occupes"></div>
      <label class="planif-check planif-check--block">
        <input type="checkbox" id="planif-modale-forcer" ${evt.statut === 'force' ? 'checked' : ''}>
        <span>Forcer / verrouiller ce créneau (un créneau déjà pris doit d'abord être libéré). Décochez pour supprimer le forçage.</span>
      </label>
      <label class="fkm-field">Commentaire justificatif (obligatoire si forçage ou contrainte violée)
        <textarea id="planif-modale-commentaire" rows="3" placeholder="Ex. Accord de l'adversaire pour jouer à 14h le dimanche…">${echapperHtml(evt.commentaire || '')}</textarea>
      </label>
      <div id="planif-modale-erreur" class="planif-modale-erreur hidden"></div>
      <div class="planif-modale-actions">
        ${evt.statut === 'propose' || evt.statut === 'force'
          ? '<button type="button" class="planif-btn planif-btn--danger" id="planif-modale-liberer">🔓 Libérer ce créneau</button>'
          : ''}
        <button type="submit" class="btn-generer planif-btn" id="planif-modale-valider">Enregistrer le créneau</button>
      </div>
    </form>
  `;

  const majCreneauxOccupes = () => {
    const occEl = document.getElementById('planif-modale-occupes');
    const salleSel = evt.estEquipePorterie ? 'jahan' : document.getElementById('planif-modale-salle').value;
    const jourSel = document.getElementById('planif-modale-jour').value;
    if (!occEl) return;

    const semInfo = etat.config.semaines.find((s) => s.semaine === evt.semaine);
    const items = [];

    (semInfo?.indisponibilitesSalles || [])
      .filter((i) => i.salle === salleSel && i.jourSemaine === jourSel)
      .forEach((i) => {
        items.push(`<li>⚠ Indisponible ${echapperHtml(i.debut)}–${echapperHtml(i.fin)} (${echapperHtml(i.motif || 'Bloqué')})</li>`);
      });

    etat.modele.evenements
      .filter((x) => x.semaine === evt.semaine
        && x.cle !== evt.cle
        && x.estDomicile
        && x.salleEffectif === salleSel
        && x.jourSemaine === jourSel
        && x.horaireEffectif)
      .sort((a, b) => (horaireVersMinutes(a.horaireEffectif) ?? 0) - (horaireVersMinutes(b.horaireEffectif) ?? 0))
      .forEach((x) => {
        const d = horaireVersMinutes(x.horaireEffectif);
        const f = d !== null ? minutesVersHoraireHHMM(d + (x.dureeMin || 90)) : '';
        items.push(`<li><strong>${echapperHtml(x.horaireEffectif)}${f ? `–${echapperHtml(f)}` : ''}</strong> : ${echapperHtml(x.idColonne)} (${echapperHtml(x.statut)})</li>`);
      });

    if (items.length === 0) {
      occEl.innerHTML = `<div class="planif-occ-vide">Aucun autre créneau occupé à ${echapperHtml(SALLES_PARTENAIRES_DEFAUT[salleSel]?.nom || salleSel)} le ${echapperHtml(jourSel)}.</div>`;
    } else {
      occEl.innerHTML = `<div class="planif-occ-titre">Créneaux déjà pris (${echapperHtml(SALLES_PARTENAIRES_DEFAUT[salleSel]?.nom || salleSel)}, ${echapperHtml(jourSel)}) :</div><ul>${items.join('')}</ul>`;
    }
  };

  document.getElementById('planif-modale-salle')?.addEventListener('change', majCreneauxOccupes);
  document.getElementById('planif-modale-jour')?.addEventListener('change', majCreneauxOccupes);
  majCreneauxOccupes();

  document.getElementById('planif-modale-liberer')?.addEventListener('click', () => {
    delete etat.config.decisions[cle];
    delete etat.config.propositions[cle];
    if (!etat.config.liberesManuellement) etat.config.liberesManuellement = {};
    etat.config.liberesManuellement[cle] = true;
    persisterConfig();
    recalculerModele();
    rendreTout();
    modale.classList.add('hidden');
    afficherStatut(`Créneau libéré pour ${evt.idColonne} (${evt.semaine}).`, 'info');
  });

  document.getElementById('planif-modale-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const errEl = document.getElementById('planif-modale-erreur');

    // Case décochée sur un match forcé : suppression du forçage, retour à la planification automatique
    if (evt.statut === 'force' && !document.getElementById('planif-modale-forcer').checked) {
      delete etat.config.decisions[cle];
      delete etat.config.propositions[cle];
      if (etat.config.liberesManuellement) delete etat.config.liberesManuellement[cle];
      modale.classList.add('hidden');
      lancerPlanificationAuto({ conserverLiberes: true, respecterLiberes: true });
      afficherStatut(`Forçage supprimé pour ${evt.idColonne} (${evt.semaine}) : match replanifié automatiquement.`, 'info');
      return;
    }

    const evtsSemaine = etat.modele.evenements.filter((x) => x.semaine === evt.semaine);
    const res = validerEtCreerForcage(
      evt,
      {
        salle: evt.estEquipePorterie ? 'jahan' : document.getElementById('planif-modale-salle').value,
        jourSemaine: document.getElementById('planif-modale-jour').value,
        horaire: document.getElementById('planif-modale-horaire').value,
        commentaire: document.getElementById('planif-modale-commentaire').value,
        forcerContraintes: document.getElementById('planif-modale-forcer').checked,
      },
      etat.config,
      evtsSemaine
    );

    if (!res.ok) {
      const details = (res.violations || []).map((v) => `• ${v.message}`).join('\n');
      errEl.textContent = details ? `${res.erreur}\n${details}` : res.erreur;
      errEl.classList.remove('hidden');
      return;
    }

    etat.config.decisions[cle] = res.decision;
    delete etat.config.propositions[cle];
    if (etat.config.liberesManuellement) delete etat.config.liberesManuellement[cle];
    persisterConfig();
    recalculerModele();
    rendreTout();
    modale.classList.add('hidden');
    afficherStatut(`Décision enregistrée et commentée pour ${evt.idColonne} (${evt.semaine}).`, 'ok');
  });

  ajouterSectionInversion(evt, body, modale);
  modale.classList.remove('hidden');
}

/**
 * Ajoute à la modale la section d'inversion (salle, jour et horaire) avec un autre match du week-end.
 */
function ajouterSectionInversion(evt, body, modale) {
  const evtsSemaine = etat.modele.evenements.filter((x) => x.semaine === evt.semaine);
  const candidats = listerInversionsPossibles(evt, evtsSemaine);
  if (candidats.length === 0) return;

  const libelleCreneau = (x) => `${SALLES_PARTENAIRES_DEFAUT[x.salleEffectif]?.nom || x.salleEffectif}, ${x.jourSemaine} ${x.horaireEffectif}`;
  const options = [...candidats]
    .sort((a, b) => (horaireVersMinutes(a.horaireEffectif) ?? 0) - (horaireVersMinutes(b.horaireEffectif) ?? 0))
    .map((x) => `<option value="${echapperHtml(x.cle)}">${echapperHtml(x.idColonne)} — ${echapperHtml(x.adversaire)} (${echapperHtml(libelleCreneau(x))})</option>`)
    .join('');

  body.insertAdjacentHTML('beforeend', `
    <form id="planif-inversion-form" class="planif-modale-form planif-inversion">
      <div class="planif-occ-titre">🔁 Inverser salle et horaire avec un autre match du week-end</div>
      <label class="fkm-field">Match à inverser
        <select id="planif-inversion-cible">${options}</select>
      </label>
      <label class="fkm-field">Commentaire (obligatoire si une contrainte forçable est violée)
        <textarea id="planif-inversion-commentaire" rows="2"></textarea>
      </label>
      <div id="planif-inversion-erreur" class="planif-modale-erreur hidden"></div>
      <div class="planif-modale-actions">
        <button type="submit" class="btn-generer planif-btn">Inverser les deux matchs</button>
      </div>
    </form>
  `);

  document.getElementById('planif-inversion-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const errEl = document.getElementById('planif-inversion-erreur');
    const cible = etat.modele.evenementsParCle.get(document.getElementById('planif-inversion-cible').value);
    const res = validerEtCreerInversion(
      evt,
      cible,
      { commentaire: document.getElementById('planif-inversion-commentaire').value },
      etat.config,
      evtsSemaine
    );

    if (!res.ok) {
      const details = (res.violations || []).map((v) => `• ${v.message}`).join('\n');
      errEl.textContent = details ? `${res.erreur}\n${details}` : res.erreur;
      errEl.classList.remove('hidden');
      return;
    }

    Object.entries(res.decisions).forEach(([cle, decision]) => {
      etat.config.decisions[cle] = decision;
      delete etat.config.propositions[cle];
      if (etat.config.liberesManuellement) delete etat.config.liberesManuellement[cle];
    });
    persisterConfig();
    recalculerModele();
    rendreTout();
    modale.classList.add('hidden');
    afficherStatut(`Matchs inversés : ${evt.idColonne} ⇄ ${cible.idColonne} (${evt.semaine}).`, 'ok');
  });
}

function lancerPlanificationAuto(options = {}) {
  if (!options.conserverLiberes) {
    etat.config.liberesManuellement = {};
  }
  recalculerModele();
  const res = planifierSaison(etat.modele, etat.config, {
    respecterLiberes: Boolean(options.respecterLiberes),
  });
  etat.config.propositions = res.propositions;
  etat.config.planificationInitialeAutoFaite = true;
  etat.nonPlaces = res.nonPlaces;
  etat.demandesOuverture9h = res.demandesOuverture9h;
  persisterConfig();
  recalculerModele();
  rendreTout();

  const nbProps = Object.keys(res.propositions).length;
  if (res.nonPlaces.length > 0) {
    afficherStatut(
      `${nbProps} proposition(s) générée(s) (La Coutancière / Jean Jahan), ${res.nonPlaces.length} match(s) à arbitrer.`,
      'warn'
    );
  } else {
    afficherStatut(`${nbProps} proposition(s) par défaut générée(s) sans conflit (La Coutancière prioritaire, Jean Jahan en complément / équipes Porterie).`, 'ok');
  }
}

async function chargerCsvParDefaut() {
  const resultats = await Promise.all(
    FICHIERS_CSV_PLANIFICATION_DEFAUT.map(async (url) => {
      const resp = await fetch(url);
      if (!resp.ok) throw new Error(`Échec de chargement : ${url}`);
      return { nom: url, contenu: await resp.text() };
    })
  );
  etat.fichiersCsv = resultats;
}

export function initialiserPlanification() {
  const conteneur = document.getElementById('module-planification');
  if (!conteneur) return;

  etat.config = normaliserConfigurationChargee(chargerDepuisLocalStorage()) || creerConfigurationInitiale();

  // Prévisualisation kifekoi
  document.getElementById('planif-kifekoi-semaine')?.addEventListener('change', (ev) => {
    etat.semaineKifekoi = ev.target.value;
    rendrePanneauKifekoi();
  });
  // Clic sur une ligne du kifekoi : même modale que la matrice (modifier / inverser)
  document.getElementById('planif-kifekoi-contenu')?.addEventListener('click', (ev) => {
    const ligne = ev.target.closest('tr[data-cle]');
    if (ligne) ouvrirModaleCellule(ligne.dataset.cle);
  });
  document.getElementById('planif-kifekoi-prec')?.addEventListener('click', () => changerSemaineKifekoi(-1));
  document.getElementById('planif-kifekoi-suiv')?.addEventListener('click', () => changerSemaineKifekoi(1));
  document.getElementById('planif-kifekoi-export-pdf-futur')?.addEventListener('click', async () => {
    const btn = document.getElementById('planif-kifekoi-export-pdf-futur');
    if (!etat.modele || !etat.config) return;
    if (btn) btn.disabled = true;
    try {
      afficherStatut('Génération du PDF des semaines futures en cours…', 'info');
      const { nomFichier, nbSemaines } = await exporterKifekoiPdfToutesSemainesFutures(etat.modele, etat.config);
      afficherStatut(`PDF généré : ${nbSemaines} semaine(s) à venir (${nomFichier}).`, 'ok');
    } catch (err) {
      console.error('[Planification] Export PDF semaines futures :', err);
      afficherStatut(`Échec export PDF semaines futures (${err.message || err}).`, 'warn');
    } finally {
      if (btn) btn.disabled = listerSemainesFuturesAvecMatchs(etat.modele, etat.config).length === 0;
    }
  });

  // Navigation sous-onglets (5 vues principales + sous-vues Conclusions / Paramètres)
  conteneur.querySelectorAll('.planif-tab').forEach((tab) => {
    tab.addEventListener('click', () => activerOnglet(tab.dataset.planifTab));
  });
  conteneur.querySelectorAll('[data-concl-vue]').forEach((btn) => {
    btn.addEventListener('click', () => activerSousVueConclusions(btn.dataset.conclVue));
  });
  conteneur.querySelectorAll('[data-param-vue]').forEach((btn) => {
    btn.addEventListener('click', () => activerSousVueParametres(btn.dataset.paramVue));
  });

  // Refermer le menu Outils & données après une action
  const menuOutils = document.getElementById('planif-outils-menu');
  menuOutils?.querySelectorAll('button, input').forEach((ctrl) => {
    ctrl.addEventListener(ctrl.tagName === 'INPUT' ? 'change' : 'click', () => {
      menuOutils.removeAttribute('open');
    });
  });
  document.addEventListener('click', (e) => {
    if (menuOutils?.hasAttribute('open') && !menuOutils.contains(e.target)) {
      menuOutils.removeAttribute('open');
    }
  });

  // Filtres
  document.getElementById('planif-filtre-phase')?.addEventListener('change', (e) => {
    etat.filtres.phase = e.target.value;
    rendreTout();
  });
  document.getElementById('planif-filtre-statut')?.addEventListener('change', (e) => {
    etat.filtres.statut = e.target.value;
    rendreTout();
  });

  // Vérification visuelle de bon export par rapport au Google Sheet d'import
  document.getElementById('planif-btn-verifier-export')?.addEventListener('click', async () => {
    const btn = document.getElementById('planif-btn-verifier-export');
    if (btn) btn.disabled = true;
    try {
      afficherStatut('Vérification de la grille par rapport au Google Sheet d\'import…', 'info');
      const grille = await chargerGrilleVerificationSheets(etat.config);
      etat.grilleVerifSheet = grille;
      etat.horodatageVerifSheet = grille.horodatage;
      etat.nomOngletVerifSheet = grille.nomOnglet;
      rendreTout();
      const nb = etat.ecartsSheet?.size || 0;
      afficherStatut(
        nb > 0
          ? `Vérification terminée : ${nb} cellule(s) en écart avec « ${grille.nomOnglet} ».`
          : `Vérification terminée : aucun écart avec « ${grille.nomOnglet} ».`,
        nb > 0 ? 'warn' : 'ok'
      );
    } catch (err) {
      console.error('[Planification] Vérification Google Sheets :', err);
      afficherStatut(`Échec vérification Google Sheets (${err.message || err}). Données locales inchangées.`, 'warn');
    } finally {
      if (btn) btn.disabled = false;
    }
  });

  document.getElementById('planif-btn-fermer-verif')?.addEventListener('click', () => {
    etat.grilleVerifSheet = null;
    etat.ecartsSheet = null;
    etat.horodatageVerifSheet = null;
    etat.nomOngletVerifSheet = '';
    if (etat.filtres.statut === 'ecarts') {
      etat.filtres.statut = 'tous';
      const selStatut = document.getElementById('planif-filtre-statut');
      if (selStatut) selStatut.value = 'tous';
    }
    rendreTout();
    afficherStatut('Mode vérification Google Sheet fermé.', 'info');
  });

  // Actions principales
  document.getElementById('planif-btn-proposer')?.addEventListener('click', () => lancerPlanificationAuto());
  document.getElementById('planif-btn-effacer-props')?.addEventListener('click', () => {
    etat.config.propositions = {};
    etat.config.planificationInitialeAutoFaite = true;
    etat.nonPlaces = [];
    etat.demandesOuverture9h = [];
    persisterConfig();
    recalculerModele();
    rendreTout();
    afficherStatut('Propositions automatiques effacées (matchs conclus et forçages conservés).', 'info');
  });

  // Synchronisation Google Sheets (bidirectionnelle)
  document.getElementById('planif-btn-export-sheets')?.addEventListener('click', async () => {
    const btn = document.getElementById('planif-btn-export-sheets');
    btn.disabled = true;
    try {
      afficherStatut('Export vers Google Sheets en cours…', 'info');
      const { horodatage } = await exporterVersGoogleSheets(etat.modele, etat.config);
      etat.config.derniereSync = horodatage;
      persisterConfig();
      afficherStatut('Calendrier 26-27 et configuration exportés vers Google Sheets.', 'ok');
    } catch (err) {
      console.error('[Planification] Export Google Sheets :', err);
      afficherStatut(`Échec export Google Sheets (${err.message || err}). Données sauvegardées en local.`, 'warn');
    } finally {
      btn.disabled = false;
    }
  });

  document.getElementById('planif-btn-charger-sheets')?.addEventListener('click', async () => {
    const btn = document.getElementById('planif-btn-charger-sheets');
    btn.disabled = true;
    try {
      afficherStatut('Chargement depuis Google Sheets en cours…', 'info');
      const { config, nbNotesImportees, sourceConfigSheets } = await chargerDepuisGoogleSheets(etat.config);
      const chargee = normaliserConfigurationChargee(config);
      if (!chargee) throw new Error('Configuration Google Sheets invalide.');
      etat.config = chargee;
      persisterConfig();
      recalculerModele();
      if (!etat.config.planificationInitialeAutoFaite) {
        lancerPlanificationAuto();
      } else {
        rendreTout();
      }
      const detailSource = sourceConfigSheets ? 'Configuration et décisions rechargées' : 'Configuration locale conservée';
      afficherStatut(
        `${detailSource} depuis Google Sheets (${nbNotesImportees} commentaire(s) colonne A importé(s)).`,
        'ok'
      );
    } catch (err) {
      console.error('[Planification] Lecture Google Sheets :', err);
      afficherStatut(`Échec lecture Google Sheets (${err.message || err}).`, 'warn');
    } finally {
      btn.disabled = false;
    }
  });

  // Import CSV manuel complémentaire
  document.getElementById('planif-csv-input')?.addEventListener('change', async (e) => {
    const fichiers = Array.from(e.target.files || []);
    if (fichiers.length === 0) return;
    const lus = await Promise.all(
      fichiers.map(async (f) => ({ nom: f.name, contenu: await f.text() }))
    );
    etat.fichiersCsv = lus;
    lancerPlanificationAuto();
    afficherStatut(`${lus.length} fichier(s) CSV importé(s) manuellement et planifiés par défaut.`, 'ok');
  });

  // Export / Import JSON (repli hors-ligne)
  document.getElementById('planif-btn-export-json')?.addEventListener('click', () => {
    const blob = new Blob([exporterEtatEnJson(etat.config)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const lien = document.createElement('a');
    lien.href = url;
    lien.download = 'planification-2026-2027.json';
    lien.click();
    URL.revokeObjectURL(url);
    afficherStatut('Configuration exportée en JSON.', 'ok');
  });

  document.getElementById('planif-json-input')?.addEventListener('change', async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      etat.config = normaliserConfigurationChargee(parserEtatJson(await f.text()));
      persisterConfig();
      recalculerModele();
      if (!etat.config.planificationInitialeAutoFaite) {
        lancerPlanificationAuto();
      } else {
        rendreTout();
      }
      afficherStatut('Configuration importée depuis le fichier JSON.', 'ok');
    } catch (err) {
      afficherStatut(`JSON invalide : ${err.message}`, 'warn');
    }
  });

  document.getElementById('planif-btn-reset')?.addEventListener('click', () => {
    effacerLocalStorage();
    etat.config = creerConfigurationInitiale();
    etat.nonPlaces = [];
    etat.demandesOuverture9h = [];
    lancerPlanificationAuto();
    afficherStatut('Configuration réinitialisée et planification par défaut recalculée.', 'info');
  });

  // Fermeture modale
  const modale = document.getElementById('planif-modale');
  document.getElementById('planif-modale-fermer')?.addEventListener('click', () => {
    modale?.classList.add('hidden');
  });
  modale?.addEventListener('click', (e) => {
    if (e.target === modale) modale.classList.add('hidden');
  });

  // Chargement initial des 6 fichiers par défaut export-0.csv à export-5.csv
  // et génération automatique d'une proposition par défaut dès l'ouverture
  chargerCsvParDefaut()
    .then(() => {
      recalculerModele();
      const hasProps = Object.keys(etat.config.propositions || {}).length > 0;
      if (!etat.config.planificationInitialeAutoFaite || (!hasProps && etat.modele.stats.nbAPlanifier > 0)) {
        lancerPlanificationAuto({ respecterLiberes: true, conserverLiberes: true });
      } else {
        rendreTout();
      }
    })
    .catch((err) => {
      console.error('[Planification] Erreur chargement CSV par défaut :', err);
      const wrap = document.getElementById('planif-matrice-wrap');
      if (wrap) {
        wrap.innerHTML = `<div class="empty-state">Impossible de charger les CSV par défaut : ${echapperHtml(err.message)}</div>`;
      }
    });
}

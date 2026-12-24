/**
 * Rendu DOM de la matrice calendrier saisonnière (fidèle aux lignes 1–3 et 47–48),
 * du tableau d'équité des salles Alliance et des éditeurs de configuration.
 */

import {
  COULEURS_LIGNE_48,
  SALLES_PARTENAIRES_DEFAUT,
  formaterTexteLigne3,
} from './config-defaut.js';
import { calculerDatesWeekEnd } from './kifekoi-previsualisation.js';
import {
  formaterHoraireCourt,
  formaterTexteCellule,
  horaireVersMinutes,
  resoudreStyleCellule,
} from './modele-calendrier.js';
import { creerRegistreContraintesDefaut } from './regles-contraintes.js';

/**
 * Échappe les caractères spéciaux HTML pour éviter toute injection.
 * @param {string} valeur
 * @returns {string}
 */
export function echapperHtml(valeur) {
  return String(valeur ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function libelleSalle(idSalle) {
  return SALLES_PARTENAIRES_DEFAUT[idSalle]?.nom || idSalle || 'Non définie';
}

/**
 * Génère le bandeau de métriques synthèse.
 * @param {Object} modele
 * @param {number} nbNonPlaces
 * @returns {string}
 */
export function rendreStatsHtml(modele, nbNonPlaces = 0) {
  const s = modele.stats;
  return `
    <div class="planif-stat-pill"><span>Rencontres uniques</span><strong>${s.nbRencontresUniques}</strong></div>
    <div class="planif-stat-pill planif-stat-pill--conclu"><span>Conclus (verrouillés)</span><strong>${s.nbConclus}</strong></div>
    <div class="planif-stat-pill planif-stat-pill--propose"><span>Proposés</span><strong>${s.nbProposes}</strong></div>
    <div class="planif-stat-pill planif-stat-pill--force"><span>Forcés (commentés)</span><strong>${s.nbForces}</strong></div>
    <div class="planif-stat-pill planif-stat-pill--planifier"><span>À conclure</span><strong>${s.nbAPlanifier}</strong></div>
    ${nbNonPlaces > 0 ? `<div class="planif-stat-pill planif-stat-pill--alerte"><span>Non placés</span><strong>${nbNonPlaces}</strong></div>` : ''}
  `;
}

/**
 * Génère le HTML complet de la matrice saisonnière interactive.
 * @param {Object} modele
 * @param {Object} config
 * @param {{ phase: string, statut: string }} filtres
 * @param {Map<string, Object>|null} [ecartsSheet]
 * @returns {string}
 */
export function rendreMatriceHtml(modele, config, filtres, ecartsSheet = null) {
  const colonnes = config.colonnes || [];
  const semaines = (config.semaines || []).filter((s) => {
    if (filtres.phase === '1') return s.phase === 1;
    if (filtres.phase === '2') return s.phase === 2;
    return true;
  });

  const ligne1Cells = colonnes.map((col) => `
    <th class="planif-th-div" style="background:${col.division ? COULEURS_LIGNE_48.enteteDivision : '#FFFFFF'};color:${col.division ? '#FFFFFF' : '#000000'}">
      ${echapperHtml(col.division || '').replace(/\n/g, '<br>')}
    </th>
  `).join('');

  const dateJour = new Date().toLocaleDateString('fr-FR');
  const ligne2Cells = colonnes.map((col) => `
    <th class="planif-th-col" style="background:${col.couleurEntete};color:${col.texteEnteteNoir ? '#000000' : '#FFFFFF'}" data-action-col="${echapperHtml(col.id)}" title="Cliquer pour configurer les contraintes de ${echapperHtml(col.id)}">
      ${echapperHtml(col.libelle).replace(/\n/g, '<br>')}
    </th>
  `).join('');

  const ligne3Cells = colonnes.map((col) => {
    const texte = formaterTexteLigne3(col.ligne3);
    const aKm = (col.ligne3?.tranchesKm || []).length > 0;
    return `
      <th class="planif-th-l3" data-action-col="${echapperHtml(col.id)}" title="Cliquer pour configurer les contraintes de ${echapperHtml(col.id)}">
        <div class="planif-l3-texte">${echapperHtml(texte).replace(/\n/g, '<br>')}</div>
        ${aKm ? '<span class="planif-badge-note" title="Tranches kilométriques configurées">km</span>' : ''}
      </th>
    `;
  }).join('');

  const corps = semaines.map((sem) => {
    const indisp = sem.indisponibilitesSalles || [];
    const commentaireJour = (sem.commentaireJournee || '').trim();
    const titreIndisp = indisp
      .map((i) => `${i.motif || 'Indisponible'} (${libelleSalle(i.salle)} ${i.jourSemaine} ${i.debut}–${i.fin})`)
      .join(' | ');
    const titreSem = [commentaireJour, titreIndisp].filter(Boolean).join(' | ');
    const styleA = sem.vacances
      ? `background:${COULEURS_LIGNE_48.vacances};color:#000000;`
      : 'background:#FFFFFF;color:#000000;';
    const flag9h = config.semainesAutorisees9h?.[sem.semaine]
      ? '<span class="planif-badge-9h" title="Ouverture dimanche 9h autorisée">9h</span>'
      : '';

    const cells = colonnes.map((col) => {
      const cle = `${sem.semaine}:${col.id}`;
      const evt = modele.evenementsParCle?.get(cle);
      const surcharge = sem.surchargesCategories?.[col.id];
      const ecart = ecartsSheet?.get(cle) || null;

      if (filtres.statut === 'ecarts' && !ecart) {
        return '<td class="planif-td planif-td--masque"></td>';
      }

      if (evt) {
        const masquer = (filtres.statut === 'domicile' && !evt.estDomicile)
          || (filtres.statut === 'aPlanifier' && !['aPlanifier', 'propose', 'force'].includes(evt.statut))
          || (filtres.statut === 'conclu' && evt.statut !== 'conclu');
        if (masquer) {
          return '<td class="planif-td planif-td--masque"></td>';
        }

        const style = resoudreStyleCellule(evt, col);
        const texte = formaterTexteCellule(evt);
        const classes = ['planif-td', 'planif-td--match'];
        if (style.bordureEpaisse) classes.push('planif-td--conclu');
        if (evt.statut === 'propose') classes.push('planif-td--propose');
        if (evt.statut === 'force') classes.push('planif-td--force');
        if (evt.statut === 'aPlanifier') classes.push('planif-td--a-planifier');
        if (style.barre) classes.push('planif-td--barre');
        if (ecart) classes.push('planif-td--ecart-sheet');

        const badges = [];
        if (ecart) {
          badges.push('<span class="planif-pastille planif-pastille--alerte-sheet" title="Écart Google Sheet">⚠</span>');
        }
        if (evt.statut === 'propose') badges.push('<span class="planif-pastille planif-pastille--prop">P</span>');
        if (evt.statut === 'force') badges.push('<span class="planif-pastille planif-pastille--force">F</span>');
        if (evt.statut === 'aPlanifier') badges.push('<span class="planif-pastille planif-pastille--todo">?</span>');
        if (evt.commentaire) badges.push('<span class="planif-badge-note" title="Commentaire / note">💬</span>');

        const lignesBulle = [
          `${col.id} — ${evt.adversaire}`,
          `Statut : ${evt.statut}`,
          evt.salleEffectif ? `Salle : ${libelleSalle(evt.salleEffectif)}` : '',
          evt.distanceKm !== null ? `Distance estimée : ${evt.distanceKm} km` : '',
          evt.commentaire ? `Note : ${evt.commentaire}` : '',
        ].filter(Boolean);
        if (ecart) {
          lignesBulle.push('⚠ Écart Google Sheet :');
          ecart.details.forEach((d) => lignesBulle.push(`• ${d}`));
        }
        const infoBulle = lignesBulle.join('\n');

        return `
          <td class="${classes.join(' ')}" style="background:${style.fond};color:${style.texte};" data-action-cell="${echapperHtml(cle)}" title="${echapperHtml(infoBulle)}">
            <div class="planif-cell-txt">${echapperHtml(texte).replace(/\n/g, '<br>')}</div>
            ${badges.length ? `<div class="planif-cell-badges">${badges.join('')}</div>` : ''}
          </td>
        `;
      }

      if (surcharge && (filtres.statut === 'tous' || (filtres.statut === 'ecarts' && ecart))) {
        let styleS = 'background:#FFFFFF;color:#000000;';
        if (surcharge.type === 'coupe') {
          styleS = `background:#FFFFFF;color:${COULEURS_LIGNE_48.texteCoupe};`;
        } else if (surcharge.type === 'relache') {
          styleS = `background:${sem.vacances ? COULEURS_LIGNE_48.relache : '#FFFFFF'};color:${COULEURS_LIGNE_48.texteRelache};font-style:italic;`;
        } else if (surcharge.type === 'finale') {
          styleS = `background:${COULEURS_LIGNE_48.coupeReport};color:${COULEURS_LIGNE_48.texteFinale};`;
        }
        if (ecart) {
          const titreEcart = ['⚠ Écart Google Sheet :', ...ecart.details.map((d) => `• ${d}`)].join('\n');
          return `
            <td class="planif-td planif-td--surcharge planif-td--ecart-sheet" style="${styleS}" data-action-cell="${echapperHtml(cle)}" title="${echapperHtml(titreEcart)}">
              ${echapperHtml(surcharge.libelle || '')}
              <div class="planif-cell-badges"><span class="planif-pastille planif-pastille--alerte-sheet" title="Écart Google Sheet">⚠</span></div>
            </td>
          `;
        }
        return `
          <td class="planif-td planif-td--surcharge" style="${styleS}" data-action-sem="${echapperHtml(sem.semaine)}" title="Surcharge week-end (${echapperHtml(surcharge.type)})">
            ${echapperHtml(surcharge.libelle || '')}
          </td>
        `;
      }

      if (ecart) {
        const titreEcart = ['⚠ Écart Google Sheet :', ...ecart.details.map((d) => `• ${d}`)].join('\n');
        return `
          <td class="planif-td planif-td--vide planif-td--ecart-sheet" data-action-cell="${echapperHtml(cle)}" title="${echapperHtml(titreEcart)}">
            <div class="planif-cell-badges"><span class="planif-pastille planif-pastille--alerte-sheet" title="Écart Google Sheet">⚠</span></div>
          </td>
        `;
      }

      return '<td class="planif-td planif-td--vide"></td>';
    }).join('');

    return `
      <tr>
        <th class="planif-th-sem" style="${styleA}" data-action-sem="${echapperHtml(sem.semaine)}" title="${echapperHtml(titreSem || 'Cliquer pour configurer ce week-end')}">
          <div class="planif-sem-label">${echapperHtml(sem.libelle).replace(/\n/g, '<br>')}</div>
          ${sem.codeJournee ? `<div class="planif-sem-code">${echapperHtml(sem.codeJournee)}</div>` : ''}
          <div class="planif-sem-badges">
            ${commentaireJour ? `<span class="planif-badge-note" title="${echapperHtml(commentaireJour)}">💬</span>` : ''}
            ${indisp.length ? `<span class="planif-badge-indisp" title="${echapperHtml(titreIndisp)}">⚠</span>` : ''}
            ${flag9h}
          </div>
        </th>
        ${cells}
      </tr>
    `;
  }).join('');

  return `
    <table class="planif-table">
      <thead>
        <tr class="planif-row-1"><th class="planif-th-corner planif-th-div" style="background:#000000;color:#FFFFFF;">DIVISION</th>${ligne1Cells}</tr>
        <tr class="planif-row-2"><th class="planif-th-corner planif-th-col" style="background:#00B050;color:#FFFFFF;">${echapperHtml(dateJour)}</th>${ligne2Cells}</tr>
        <tr class="planif-row-3"><th class="planif-th-corner planif-th-l3">Contraintes<br>(Ligne 3)</th>${ligne3Cells}</tr>
      </thead>
      <tbody>${corps}</tbody>
    </table>
  `;
}

/**
 * Rendu de la légende complète des lignes 47–48.
 * @returns {string}
 */
export function rendreLegendeLigne48Html() {
  return `
    <div class="planif-legende-grid">
      <div class="planif-leg-item" style="background:${COULEURS_LIGNE_48.exterieur};color:#000;">Match extérieur</div>
      <div class="planif-leg-item" style="background:${COULEURS_LIGNE_48.vacances};color:#000;">Vacances scolaires</div>
      <div class="planif-leg-item" style="background:#FFFFFF;color:#000;">Domicile équipe propre Chapelaine</div>
      <div class="planif-leg-item" style="background:${COULEURS_LIGNE_48.domAllianceChapelle};color:#000;">Alliance à La Chapelle</div>
      <div class="planif-leg-item" style="background:${COULEURS_LIGNE_48.domAlliancePorterie};color:#000;">Alliance à Porterie</div>
      <div class="planif-leg-item" style="background:${COULEURS_LIGNE_48.domAllianceTreillieres};color:#000;">Alliance à Treillières</div>
      <div class="planif-leg-item" style="background:${COULEURS_LIGNE_48.domPorteriePur};color:#FFF;">U11 Mixte Porterie</div>
      <div class="planif-leg-item planif-leg-item--thick" style="background:#FFFFFF;color:#000;">Bordure épaisse : conclusion envoyée (verrouillée)</div>
      <div class="planif-leg-item" style="background:#FFFFFF;color:#000;"><strong>[V]</strong> Adversaire en maillot vert</div>
      <div class="planif-leg-item" style="background:#FFFFFF;color:${COULEURS_LIGNE_48.texteDimanche};font-style:italic;">d = dimanche</div>
      <div class="planif-leg-item" style="background:#FFFFFF;color:${COULEURS_LIGNE_48.texteCoupe};">Coupe</div>
      <div class="planif-leg-item" style="background:#FFFFFF;color:#000;">
        <span class="planif-pastille planif-pastille--prop">P</span> Proposé &nbsp;
        <span class="planif-pastille planif-pastille--force">F</span> Forcé &nbsp;
        <span class="planif-pastille planif-pastille--todo">?</span> À planifier
      </div>
    </div>
    <div class="planif-legende-alliances">
      <span class="planif-leg-chip" style="background:${COULEURS_LIGNE_48.allianceChap};color:#FFF;">Alliance Chap / Porterie</span>
      <span class="planif-leg-chip" style="background:${COULEURS_LIGNE_48.alliancePortChap};color:#000;">Alliance Porterie / Chap</span>
      <span class="planif-leg-chip" style="background:${COULEURS_LIGNE_48.alliancePorterieChapTreil};color:#000;">Alliance Porterie / Chap / Treillières</span>
      <span class="planif-leg-chip" style="background:${COULEURS_LIGNE_48.allianceChapTreilPort};color:#000;">Alliance Chap / Treillières / Porterie</span>
      <span class="planif-leg-chip" style="background:${COULEURS_LIGNE_48.allianceTreilChapPort};color:#000;">Alliance Treillières / Chap / Porterie</span>
      <span class="planif-leg-chip" style="background:#1a1d27;color:#e8eaf0;">COUTANCIERE : 240720570 · MAZAIRE : 240720289</span>
    </div>
  `;
}

/**
 * Rendu du tableau d'équité des salles Alliance (réalisé / proposé / total + ajustement manuel).
 * @param {Object} modele
 * @param {Object} config
 * @returns {string}
 */
export function rendreEquiteHtml(modele, config) {
  const lignes = (modele.bilanEquite || []).map((b) => {
    const aj = config.ajustementsEquite?.[b.idColonne] || {};
    const vals = b.sallesAutorisees.map((s) => b.total[s] || 0);
    const ecart = vals.length > 1 ? Math.max(...vals) - Math.min(...vals) : 0;
    const classeEcart = ecart >= 2 ? 'planif-ecart--warn' : 'planif-ecart--ok';

    const celluleSalle = (idSalle) => {
      // Une salle non automatique (ex. Olympie) reste affichée dès qu'elle a un historique à compter
      const aDeLHistorique = (b.total[idSalle] || 0) > 0 || (parseInt(aj[idSalle]) || 0) !== 0;
      if (!b.sallesAutorisees.includes(idSalle) && !aDeLHistorique) {
        return '<td class="planif-eq-na">—</td>';
      }
      return `
        <td>
          <strong>${b.total[idSalle]}</strong>
          <span class="planif-eq-detail">(${b.realise[idSalle]} réel + ${b.propose[idSalle]} prop.)</span>
          <label class="planif-eq-aj">
            Aj.
            <input type="number" step="1" value="${parseInt(aj[idSalle]) || 0}" data-aj-col="${echapperHtml(b.idColonne)}" data-aj-salle="${idSalle}">
          </label>
        </td>
      `;
    };

    const d = b.dimanche || {
      domicileRealise: 0,
      domicilePropose: 0,
      domicile: 0,
      exterieur: 0,
      total: 0,
    };
    const celluleEcart = b.estAlliance && b.sallesAutorisees.length > 1
      ? `<td><span class="planif-ecart ${classeEcart}">Δ ${ecart}</span></td>`
      : '<td class="planif-eq-na">—</td>';

    return `
      <tr>
        <td><strong>${echapperHtml(b.idColonne)}</strong><br><small>${echapperHtml(b.libelle)}</small></td>
        ${celluleSalle('coutanciere')}
        ${celluleSalle('jahan')}
        ${celluleSalle('olympie')}
        ${celluleEcart}
        <td>
          <strong>${d.domicile}</strong>
          <span class="planif-eq-detail">(${d.domicileRealise} réel + ${d.domicilePropose} prop.)</span>
        </td>
        <td><strong>${d.exterieur}</strong></td>
      </tr>
    `;
  }).join('');

  return `
    <div class="fkm-card">
      <div class="section-title">Équilibrage des salles et des matchs du dimanche par équipe</div>
      <p class="planif-desc">
        Répartition des réceptions par salle (Phase 1 réalisée + conclusions Phase 2 + propositions, ajustable via « Aj. ») et nombre de matchs le dimanche pour chaque équipe.
      </p>
      <div class="planif-table-scroll">
        <table class="planif-data-table">
          <thead>
            <tr>
              <th>Collectif</th>
              <th>La Coutancière</th>
              <th>Jean Jahan</th>
              <th>Olympie</th>
              <th>Écart salles</th>
              <th>Dimanche à domicile</th>
              <th>Dimanche à l'extérieur</th>
            </tr>
          </thead>
          <tbody>${lignes}</tbody>
        </table>
      </div>
    </div>
  `;
}

/**
 * Rendu de l'éditeur de la Ligne 3 (contraintes par catégorie/collectif).
 * @param {Object} config
 * @param {string} idSelectionne
 * @returns {string}
 */
export function rendreEditeurLigne3Html(config, idSelectionne) {
  const colonnes = config.colonnes || [];
  const col = colonnes.find((c) => c.id === idSelectionne) || colonnes[0];
  if (!col) return '<div class="empty-state">Aucune colonne configurée.</div>';
  const l3 = col.ligne3;

  const optionsCols = colonnes.map((c) => `
    <option value="${echapperHtml(c.id)}" ${c.id === col.id ? 'selected' : ''}>
      ${echapperHtml(c.lettre)} — ${echapperHtml(c.id)} (${echapperHtml(c.libelle.replace(/\n/g, ' '))})
    </option>
  `).join('');

  const estPorteriePur = col.clubPur === 'porterie';
  const sallesEdition = estPorteriePur ? ['jahan'] : ['coutanciere', 'jahan'];
  const casesSalles = sallesEdition.map((idS) => `
    <label class="planif-check">
      <input type="checkbox" data-l3-salle="${idS}" ${estPorteriePur || col.sallesAutorisees.includes(idS) ? 'checked' : ''} ${estPorteriePur ? 'disabled' : ''}>
      <span>${echapperHtml(SALLES_PARTENAIRES_DEFAUT[idS].nom)}${estPorteriePur ? ' (exclusif équipes Porterie)' : ''}</span>
    </label>
  `).join('');

  const tranches = l3.tranchesKm || [];
  const lignesKm = tranches.map((t, idx) => `
    <tr>
      <td><input type="number" min="0" placeholder="∞" value="${t.maxKm === null || t.maxKm === Infinity ? '' : t.maxKm}" data-km-idx="${idx}" data-km-champ="maxKm"></td>
      <td><input type="time" value="${echapperHtml(t.samedi.debut)}" data-km-idx="${idx}" data-km-champ="samDebut"></td>
      <td><input type="time" value="${echapperHtml(t.samedi.fin)}" data-km-idx="${idx}" data-km-champ="samFin"></td>
      <td><input type="time" value="${echapperHtml(t.dimanche.debut)}" data-km-idx="${idx}" data-km-champ="dimDebut"></td>
      <td><input type="time" value="${echapperHtml(t.dimanche.fin)}" data-km-idx="${idx}" data-km-champ="dimFin"></td>
      <td><button type="button" class="planif-btn planif-btn--danger" data-km-suppr="${idx}">✕</button></td>
    </tr>
  `).join('');

  return `
    <div class="fkm-card">
      <div class="planif-editeur-header">
        <div class="section-title">Contraintes par catégorie / collectif (Ligne 3)</div>
        <select id="planif-l3-select">${optionsCols}</select>
      </div>
      <div class="planif-form-grid">
        <label class="fkm-field">Division (Ligne 1)<input type="text" id="planif-l3-division" value="${echapperHtml(col.division.replace(/\n/g, ' / '))}"></label>
        <label class="fkm-field">Ballon<input type="text" id="planif-l3-ballon" value="${echapperHtml(l3.ballon)}"></label>
        <label class="fkm-field">Format de match<input type="text" id="planif-l3-format" value="${echapperHtml(l3.formatJeu)}"></label>
        <label class="fkm-field">Durée d'occupation salle (min)<input type="number" min="45" step="15" id="planif-l3-duree" value="${l3.dureeCreneauMin}"></label>
        <label class="fkm-field">Samedi — début<input type="time" id="planif-l3-sam-debut" value="${echapperHtml(l3.samedi.debut)}"></label>
        <label class="fkm-field">Samedi — fin (dernier coup d'envoi)<input type="time" id="planif-l3-sam-fin" value="${echapperHtml(l3.samedi.fin)}"></label>
        <label class="fkm-field">Dimanche matin — début<input type="time" id="planif-l3-dim-m-debut" value="${echapperHtml(l3.dimanche.matinDebut)}"></label>
        <label class="fkm-field">Dimanche matin — fin<input type="time" id="planif-l3-dim-m-fin" value="${echapperHtml(l3.dimanche.matinFin)}"></label>
        <label class="fkm-field">Dimanche après-midi — début<input type="time" id="planif-l3-dim-a-debut" value="${echapperHtml(l3.dimanche.apresMidiDebut)}"></label>
        <label class="fkm-field">Dimanche après-midi — fin<input type="time" id="planif-l3-dim-a-fin" value="${echapperHtml(l3.dimanche.apresMidiFin)}"></label>
      </div>
      <div class="planif-salles-row">
        <span class="planif-salles-label">Salles autorisées (auto) :</span>
        ${casesSalles}
        <small class="planif-desc" style="margin:0;">Olympie et Mazaire ne sont jamais utilisées automatiquement.</small>
      </div>
      <div class="planif-km-section">
        <div class="planif-editeur-header">
          <strong>Contraintes horaires par distance simple de l'adversaire (km)</strong>
          <button type="button" class="planif-btn planif-btn--secondary" id="planif-km-ajouter">+ Ajouter une tranche</button>
        </div>
        ${tranches.length ? `
          <div class="planif-table-scroll">
            <table class="planif-data-table">
              <thead><tr><th>Max km (vide = ∞)</th><th>Sam. début</th><th>Sam. fin</th><th>Dim. début</th><th>Dim. fin</th><th></th></tr></thead>
              <tbody>${lignesKm}</tbody>
            </table>
          </div>
        ` : '<p class="planif-desc">Aucune restriction kilométrique spécifique définie pour cette catégorie.</p>'}
      </div>
      <div class="planif-actions-footer">
        <button type="button" class="btn-generer planif-btn" id="planif-l3-enregistrer">Enregistrer la catégorie ${echapperHtml(col.id)}</button>
      </div>
    </div>
  `;
}

/**
 * Rendu de l'éditeur des week-ends spéciaux (Coupe, Report, Vacances, surcharges par catégorie)
 * et des indisponibilités de salle (Volley, BAD…).
 * @param {Object} config
 * @param {string} semaineSelectionnee
 * @returns {string}
 */
export function rendreEditeurWeekendsHtml(config, semaineSelectionnee) {
  const semaines = config.semaines || [];
  const sem = semaines.find((s) => s.semaine === semaineSelectionnee) || semaines[0];
  if (!sem) return '<div class="empty-state">Aucune semaine configurée.</div>';

  const optionsSem = semaines.map((s) => `
    <option value="${echapperHtml(s.semaine)}" ${s.semaine === sem.semaine ? 'selected' : ''}>
      ${echapperHtml(s.semaine)} — ${echapperHtml(s.libelle.replace(/\n/g, ' '))}${s.codeJournee ? ` [${echapperHtml(s.codeJournee)}]` : ''}${s.vacances ? ' (Vacances)' : ''}
    </option>
  `).join('');

  const optionsSurcharges = (config.colonnes || []).map((col) => {
    const sur = sem.surchargesCategories?.[col.id];
    const typeActuel = sur?.type || '';
    const libActuel = sur?.libelle || '';
    return `
      <tr>
        <td><strong>${echapperHtml(col.id)}</strong> <small>(${echapperHtml(col.lettre)})</small></td>
        <td>
          <select data-sur-col="${echapperHtml(col.id)}" data-sur-champ="type">
            <option value="" ${typeActuel === '' ? 'selected' : ''}>— Normal (CSV) —</option>
            <option value="coupe" ${typeActuel === 'coupe' ? 'selected' : ''}>Coupe</option>
            <option value="relache" ${typeActuel === 'relache' ? 'selected' : ''}>Report / Relâche (R)</option>
            <option value="finale" ${typeActuel === 'finale' ? 'selected' : ''}>Finale</option>
          </select>
        </td>
        <td><input type="text" placeholder="Ex. Coupe Pays de Loire / R" value="${echapperHtml(libActuel)}" data-sur-col="${echapperHtml(col.id)}" data-sur-champ="libelle"></td>
      </tr>
    `;
  }).join('');

  const indispRows = (sem.indisponibilitesSalles || []).map((i, idx) => `
    <tr>
      <td>${echapperHtml(libelleSalle(i.salle))}</td>
      <td>${echapperHtml(i.jourSemaine)}</td>
      <td>${echapperHtml(i.debut)} – ${echapperHtml(i.fin)}</td>
      <td>${echapperHtml(i.motif || '')}</td>
      <td><button type="button" class="planif-btn planif-btn--danger" data-indisp-suppr="${idx}">Supprimer</button></td>
    </tr>
  `).join('');

  return `
    <div class="fkm-card">
      <div class="planif-editeur-header">
        <div class="section-title">Week-ends spéciaux (Coupe, Report, Vacances) &amp; indisponibilités salles</div>
        <select id="planif-we-select">${optionsSem}</select>
      </div>
      <div class="planif-form-grid">
        <label class="fkm-field">Code journée (ex. J5, C/R, C*/R, R, FINALE 44)
          <input type="text" id="planif-we-code" value="${echapperHtml(sem.codeJournee || '')}">
        </label>
        <label class="fkm-field">Commentaire de la journée (colonne A)
          <input type="text" id="planif-we-commentaire" value="${echapperHtml(sem.commentaireJournee || '')}" placeholder="Ex. Volley 15/11 9h-13h">
        </label>
        <label class="planif-check planif-check--block">
          <input type="checkbox" id="planif-we-vacances" ${sem.vacances ? 'checked' : ''}>
          <span>Semaine de vacances scolaires (fond #FBD4B4)</span>
        </label>
        <label class="planif-check planif-check--block">
          <input type="checkbox" id="planif-we-9h" ${config.semainesAutorisees9h?.[sem.semaine] ? 'checked' : ''}>
          <span>Autoriser le début des matchs le dimanche à 09h00</span>
        </label>
      </div>

      <div class="planif-km-section">
        <strong>Indisponibilités ponctuelles de salle (Volley, BAD…)</strong>
        ${indispRows ? `
          <div class="planif-table-scroll">
            <table class="planif-data-table">
              <thead><tr><th>Salle</th><th>Jour</th><th>Créneau bloqué</th><th>Motif</th><th></th></tr></thead>
              <tbody>${indispRows}</tbody>
            </table>
          </div>
        ` : '<p class="planif-desc">Aucune indisponibilité enregistrée sur ce week-end.</p>'}
        <div class="planif-indisp-add">
          <select id="planif-indisp-salle">
            <option value="coutanciere">La Coutancière</option>
            <option value="jahan">Jean Jahan</option>
            <option value="olympie">Olympie</option>
            <option value="mazaire">Mazaire</option>
          </select>
          <select id="planif-indisp-jour">
            <option value="dimanche">Dimanche</option>
            <option value="samedi">Samedi</option>
          </select>
          <input type="time" id="planif-indisp-debut" value="09:00">
          <input type="time" id="planif-indisp-fin" value="13:00">
          <input type="text" id="planif-indisp-motif" placeholder="Ex. Volley / BAD">
          <button type="button" class="planif-btn planif-btn--secondary" id="planif-indisp-ajouter">+ Bloquer</button>
        </div>
      </div>

      <div class="planif-km-section">
        <strong>Surcharges par catégorie / collectif (cas des week-ends mixtes type lignes 33, 37, 38)</strong>
        <div class="planif-table-scroll planif-table-scroll--compact">
          <table class="planif-data-table">
            <thead><tr><th>Collectif</th><th>Statut spécial</th><th>Libellé affiché</th></tr></thead>
            <tbody>${optionsSurcharges}</tbody>
          </table>
        </div>
      </div>

      <div class="planif-actions-footer">
        <button type="button" class="btn-generer planif-btn" id="planif-we-enregistrer">Enregistrer ce week-end</button>
      </div>
    </div>
  `;
}

/**
 * Rendu du panneau de gestion du registre évolutif des contraintes.
 * @param {Object} config
 * @returns {string}
 */
export function rendreEditeurReglesHtml(config) {
  const regles = creerRegistreContraintesDefaut();
  const lignes = regles.map((r) => {
    const ov = config.reglesConfig?.[r.id] || {};
    const active = r.modifiable === false ? true : (ov.active ?? r.active);
    const poids = ov.poids ?? r.poids ?? 0;
    return `
      <tr>
        <td>
          <input type="checkbox" data-regle-active="${echapperHtml(r.id)}" ${active ? 'checked' : ''} ${r.modifiable === false ? 'disabled' : ''}>
        </td>
        <td>
          <strong>${echapperHtml(r.libelle)}</strong><br>
          <small>${echapperHtml(r.description)}</small>
        </td>
        <td><span class="planif-type-badge planif-type-badge--${r.type}">${r.type === 'dure' ? 'Dure' : 'Souple'}</span></td>
        <td>
          ${r.type === 'souple'
            ? `<input type="number" min="0" max="2000" step="20" value="${poids}" data-regle-poids="${echapperHtml(r.id)}">`
            : '—'}
        </td>
      </tr>
    `;
  }).join('');

  return `
    <div class="fkm-card">
      <div class="section-title">Registre évolutif des contraintes du moteur</div>
      <p class="planif-desc">
        Activez, désactivez ou ajustez le poids de chaque règle souple sans modifier le solveur. Les modifications sont prises en compte dès le prochain clic sur « Proposer les conclusions ».
      </p>
      <div class="planif-table-scroll">
        <table class="planif-data-table">
          <thead><tr><th>Active</th><th>Règle</th><th>Type</th><th>Poids</th></tr></thead>
          <tbody>${lignes}</tbody>
        </table>
      </div>
    </div>
  `;
}

const LIBELLES_CLUB_PORTEUR = {
  chapelaine: 'La Chapelaine',
  porterie: 'Porterie',
  treillieres: 'Treillières',
};

const LIBELLES_ORIGINE_TREILLIERES = {
  treillieres: 'Porté par Treillières',
  'alliance-olympie': 'Alliance · Olympie',
};

/**
 * Détermine la catégorie d'affichage d'un match dans Conclusions Treillières.
 * @param {Object} evt
 * @returns {'treillieres'|'alliance-olympie'|null}
 */
export function determinerOrigineTreillieres(evt) {
  if (!evt) return null;
  if (evt.estPorteParTreillieres) return 'treillieres';
  if (evt.estAllianceTreillieres && evt.salleEffectif === 'olympie') return 'alliance-olympie';
  return null;
}

/**
 * Échappe une valeur de cellule selon la RFC 4180 pour un CSV à séparateur ';'.
 * @param {string} valeur
 * @returns {string}
 */
function echapperCelluleCsv(valeur) {
  const texte = String(valeur ?? '');
  if (/[;"\r\n]/.test(texte)) {
    return `"${texte.replace(/"/g, '""')}"`;
  }
  return texte;
}

/**
 * Filtre et trie chronologiquement les matchs à domicile pour une vue de conclusions.
 * - 'laurent' : matchs portés par La Chapelaine (toutes salles confondues).
 * - 'christophe' : matchs portés par Porterie (toutes salles confondues).
 * - 'treillieres' : matchs portés par Treillières (toutes salles) ou Alliance avec Treillières joués à Olympie.
 * @param {Object} modele
 * @param {'laurent'|'christophe'|'treillieres'} typeVue
 * @param {{ origine?: string, salle?: string, clubPorteur?: string, semaine?: string, collectif?: string }} [filtres]
 * @returns {Array<Object>}
 */
export function filtrerMatchsConclusions(modele, typeVue, filtres = {}) {
  const ordreJour = (j) => (j === 'samedi' ? 0 : j === 'dimanche' ? 1 : 2);
  return (modele?.evenements || [])
    .filter((e) => {
      if (!e.estDomicile || e.statut === 'report' || e.statut === 'conclu') return false;
      if (typeVue === 'laurent') {
        if (e.clubPorteur !== 'chapelaine') return false;
      } else if (typeVue === 'christophe') {
        if (e.clubPorteur !== 'porterie') return false;
      } else if (typeVue === 'treillieres') {
        const origine = determinerOrigineTreillieres(e);
        if (!origine) return false;
        if (filtres.origine && origine !== filtres.origine) return false;
      } else {
        return false;
      }
      if (filtres.salle && (e.salleEffectif || '') !== filtres.salle) return false;
      if (filtres.clubPorteur && e.clubPorteur !== filtres.clubPorteur) return false;
      if (filtres.semaine && e.semaine !== filtres.semaine) return false;
      if (filtres.collectif && e.idColonne !== filtres.collectif) return false;
      return true;
    })
    .sort((a, b) => {
      if (a.semaine !== b.semaine) return a.semaine.localeCompare(b.semaine);
      const dj = ordreJour(a.jourSemaine) - ordreJour(b.jourSemaine);
      if (dj !== 0) return dj;
      const dh = (horaireVersMinutes(a.horaireEffectif) ?? 9999) - (horaireVersMinutes(b.horaireEffectif) ?? 9999);
      if (dh !== 0) return dh;
      return a.idColonne.localeCompare(b.idColonne);
    });
}

function formaterDateMatchConclusion(evt) {
  if (evt.dateExistante) return evt.dateExistante;
  const dates = calculerDatesWeekEnd(evt.semaine);
  const date = evt.jourSemaine === 'samedi'
    ? dates?.samedi
    : evt.jourSemaine === 'dimanche'
      ? dates?.dimanche
      : null;
  if (!date) return evt.jourSemaine || '—';
  const jour = evt.jourSemaine === 'dimanche' ? 'Dim.' : 'Sam.';
  const jj = String(date.getUTCDate()).padStart(2, '0');
  const mm = String(date.getUTCMonth() + 1).padStart(2, '0');
  return `${jour} ${jj}/${mm}`;
}

function formaterJourCsvConclusion(evt) {
  if (evt.jourSemaine === 'samedi') return 'Samedi';
  if (evt.jourSemaine === 'dimanche') return 'Dimanche';
  return '';
}

function formaterDateCsvConclusion(evt) {
  if (evt.dateExistante) return evt.dateExistante;
  const dates = calculerDatesWeekEnd(evt.semaine);
  const date = evt.jourSemaine === 'samedi'
    ? dates?.samedi
    : evt.jourSemaine === 'dimanche'
      ? dates?.dimanche
      : null;
  if (!date) return '';
  const jj = String(date.getUTCDate()).padStart(2, '0');
  const mm = String(date.getUTCMonth() + 1).padStart(2, '0');
  const aaaa = date.getUTCFullYear();
  return `${jj}/${mm}/${aaaa}`;
}

/**
 * Génère le contenu CSV UTF-8 avec BOM (séparateur ';') des rencontres filtrées d'un onglet de conclusions.
 * @param {Object} modele
 * @param {Object} config
 * @param {'laurent'|'christophe'|'treillieres'} typeVue
 * @param {{ origine?: string, clubPorteur?: string, semaine?: string, collectif?: string }} [filtres]
 * @returns {{ contenuCsv: string, nbMatchs: number }}
 */
export function genererCsvConclusions(modele, config, typeVue, filtres = {}) {
  const estTreillieres = typeVue === 'treillieres';
  const affiches = filtrerMatchsConclusions(modele, typeVue, filtres);
  const semainesMap = new Map((config?.semaines || []).map((s) => [s.semaine, s]));

  const enTete = estTreillieres
    ? [
      'Semaine',
      'Libellé semaine',
      'Jour',
      'Date',
      'Horaire',
      'Salle',
      'Origine',
      'Collectif',
      'Club porteur',
      'Code renc.',
      'Adversaire',
      'Statut',
    ]
    : [
      'Semaine',
      'Libellé semaine',
      'Jour',
      'Date',
      'Horaire',
      'Salle',
      'Collectif',
      'Club porteur',
      'Code renc.',
      'Adversaire',
      'Statut',
    ];

  const lignes = [enTete.map(echapperCelluleCsv).join(';')];
  affiches.forEach((evt) => {
    const infoSem = semainesMap.get(evt.semaine);
    const libSem = infoSem ? infoSem.libelle.replace(/\n/g, ' ') : evt.semaine;
    const jourTxt = formaterJourCsvConclusion(evt);
    const dateTxt = formaterDateCsvConclusion(evt);
    const horaire = evt.horaireEffectif ? formaterHoraireCourt(evt.horaireEffectif) : '';
    const salle = evt.salleEffectif ? libelleSalle(evt.salleEffectif) : '';
    const porteur = LIBELLES_CLUB_PORTEUR[evt.clubPorteur] || evt.clubPorteur || '';
    const codes = (evt.codesRenc || []).join(', ');
    const adversaire = `${evt.maillotVert ? '[V] ' : ''}${evt.adversaire}`;
    const statutCsv = evt.salleEffectif === 'olympie' ? 'Non conclu (À valider — Olympie)' : 'Non conclu';

    const valeurs = estTreillieres
      ? [
        evt.semaine,
        libSem,
        jourTxt,
        dateTxt,
        horaire,
        salle,
        LIBELLES_ORIGINE_TREILLIERES[determinerOrigineTreillieres(evt)] || '',
        evt.idColonne,
        porteur,
        codes,
        adversaire,
        statutCsv,
      ]
      : [
        evt.semaine,
        libSem,
        jourTxt,
        dateTxt,
        horaire,
        salle,
        evt.idColonne,
        porteur,
        codes,
        adversaire,
        statutCsv,
      ];
    lignes.push(valeurs.map(echapperCelluleCsv).join(';'));
  });

  return {
    contenuCsv: `\uFEFF${lignes.join('\r\n')}`,
    nbMatchs: affiches.length,
  };
}

/**
 * Rendu d'une vue de suivi des conclusions (Laurent, Christophe ou Treillières).
 * @param {Object} modele
 * @param {Object} config
 * @param {'laurent'|'christophe'|'treillieres'} typeVue
 * @param {{ origine?: string, salle?: string, clubPorteur?: string, semaine?: string, collectif?: string }} [filtres]
 * @returns {string}
 */
export function rendreConclusionsHtml(modele, config, typeVue, filtres = {}) {
  const estTreillieres = typeVue === 'treillieres';
  const titre = typeVue === 'laurent'
    ? 'Conclusions Laurent — Équipes portées par La Chapelaine'
    : typeVue === 'christophe'
      ? 'Conclusions Christophe — Équipes portées par Porterie'
      : 'Conclusions Treillières — Matchs portés par Treillières & Alliance à Olympie';
  const description = typeVue === 'laurent'
    ? 'Rencontres à domicile non conclues des collectifs portés par La Chapelaine (toutes salles confondues). Tout match prévu à Olympie doit être validé avant conclusion. Cliquez sur une ligne pour modifier ou forcer le créneau.'
    : typeVue === 'christophe'
      ? 'Rencontres à domicile non conclues des collectifs portés par Porterie (toutes salles confondues). Tout match prévu à Olympie doit être validé avant conclusion. Cliquez sur une ligne pour modifier ou forcer le créneau.'
      : 'Rencontres à domicile non conclues portées par Treillières (SM-2, U19M-2 / club 6244085, toutes salles confondues) ou en Alliance Erdre et Gesvres jouées à Olympie. Tout match prévu à Olympie doit être validé avant conclusion. Cliquez sur une ligne pour modifier ou forcer le créneau.';

  const tous = filtrerMatchsConclusions(modele, typeVue);
  const filtresActifs = {
    origine: estTreillieres ? (filtres.origine || '') : '',
    salle: filtres.salle || '',
    clubPorteur: filtres.clubPorteur || '',
    semaine: filtres.semaine || '',
    collectif: filtres.collectif || '',
  };
  const affiches = filtrerMatchsConclusions(modele, typeVue, filtresActifs);
  const nbOlympie = affiches.filter((e) => e.salleEffectif === 'olympie').length;

  const sallesDispos = [...new Set(tous.map((e) => e.salleEffectif).filter(Boolean))].sort();
  const optionsSalles = sallesDispos.map((id) => `
    <option value="${echapperHtml(id)}" ${filtresActifs.salle === id ? 'selected' : ''}>${echapperHtml(libelleSalle(id))}</option>
  `).join('');

  const porteursDispos = [...new Set(tous.map((e) => e.clubPorteur).filter(Boolean))].sort();
  const optionsPorteurs = porteursDispos.map((id) => `
    <option value="${echapperHtml(id)}" ${filtresActifs.clubPorteur === id ? 'selected' : ''}>${echapperHtml(LIBELLES_CLUB_PORTEUR[id] || id)}</option>
  `).join('');

  const semainesMap = new Map((config?.semaines || []).map((s) => [s.semaine, s]));
  const semainesDispos = [...new Set(tous.map((e) => e.semaine))].sort();
  const optionsSemaines = semainesDispos.map((sem) => {
    const info = semainesMap.get(sem);
    const lib = info ? `${info.libelle.replace(/\n/g, ' ')} (${sem})` : sem;
    return `<option value="${echapperHtml(sem)}" ${filtresActifs.semaine === sem ? 'selected' : ''}>${echapperHtml(lib)}</option>`;
  }).join('');

  const collectifsDispos = [...new Set(tous.map((e) => e.idColonne))].sort();
  const optionsCollectifs = collectifsDispos.map((id) => `
    <option value="${echapperHtml(id)}" ${filtresActifs.collectif === id ? 'selected' : ''}>${echapperHtml(id)}</option>
  `).join('');

  const alerteOlympieHtml = nbOlympie > 0
    ? `<div class="planif-concl-alerte-olympie" role="alert">⚠ ${nbOlympie} match(s) prévu(s) à Olympie : validation préalable requise avant de conclure.</div>`
    : '';

  const legendeHtml = estTreillieres
    ? `
      <div class="planif-concl-legende">
        <span class="planif-concl-legende-item">
          <span class="planif-origine-badge planif-origine-badge--treillieres">Porté par Treillières</span>
          Matchs portés par HBC Gesvres (SM-2, U19M-2), quelle que soit la salle
        </span>
        <span class="planif-concl-legende-item">
          <span class="planif-origine-badge planif-origine-badge--alliance-olympie">Alliance · Olympie</span>
          Matchs en Alliance Erdre et Gesvres (portés par La Chapelaine ou Porterie) joués à Olympie
        </span>
      </div>
    `
    : '';

  const filtreOrigineHtml = estTreillieres
    ? `
      <label class="planif-filtre-item">
        Origine
        <select data-concl-filtre="origine">
          <option value="">Toutes</option>
          <option value="treillieres" ${filtresActifs.origine === 'treillieres' ? 'selected' : ''}>Porté par Treillières</option>
          <option value="alliance-olympie" ${filtresActifs.origine === 'alliance-olympie' ? 'selected' : ''}>Alliance · Olympie</option>
        </select>
      </label>
    `
    : '';

  const filtreClubPorteurHtml = estTreillieres || porteursDispos.length > 1
    ? `
      <label class="planif-filtre-item">
        Club porteur
        <select data-concl-filtre="clubPorteur">
          <option value="">Tous</option>
          ${optionsPorteurs}
        </select>
      </label>
    `
    : '';

  const lignes = affiches.map((evt) => {
    const infoSem = semainesMap.get(evt.semaine);
    const libSem = infoSem ? infoSem.libelle.replace(/\n/g, ' ') : evt.semaine;
    const dateTxt = formaterDateMatchConclusion(evt);
    const classeDate = evt.jourSemaine === 'dimanche' ? ' class="planif-dimanche-txt"' : '';
    const horaire = evt.horaireEffectif ? formaterHoraireCourt(evt.horaireEffectif) : '—';
    const salle = evt.salleEffectif ? libelleSalle(evt.salleEffectif) : '—';
    const porteur = LIBELLES_CLUB_PORTEUR[evt.clubPorteur] || evt.clubPorteur || '—';
    const codes = (evt.codesRenc || []).join(', ') || '—';
    const adversaire = `${evt.maillotVert ? '[V] ' : ''}${evt.adversaire}`;
    const estOlympie = evt.salleEffectif === 'olympie';
    const badgeOlympie = estOlympie
      ? ' <span class="planif-statut-badge planif-statut-badge--olympie-alerte" title="Match prévu à Olympie : validation préalable requise avant conclusion">⚠ À valider (Olympie)</span>'
      : '';
    const note = evt.commentaire ? ' <span title="Commentaire / note">💬</span>' : '';

    if (estTreillieres) {
      const origine = determinerOrigineTreillieres(evt);
      const classesLigne = [];
      if (origine) classesLigne.push(`planif-concl-ligne--${origine}`);
      if (estOlympie) classesLigne.push('planif-concl-ligne--alerte-olympie');
      const attrClasse = classesLigne.length > 0 ? ` class="${classesLigne.join(' ')}"` : '';
      const libOrigine = LIBELLES_ORIGINE_TREILLIERES[origine] || '—';
      return `
        <tr data-action-cell="${echapperHtml(evt.cle)}"${attrClasse}>
          <td><strong>${echapperHtml(libSem)}</strong><br><small>${echapperHtml(evt.semaine)}</small></td>
          <td${classeDate}>${echapperHtml(dateTxt)}</td>
          <td><strong>${echapperHtml(horaire)}</strong></td>
          <td>${echapperHtml(salle)}</td>
          <td><span class="planif-origine-badge planif-origine-badge--${echapperHtml(origine || '')}">${echapperHtml(libOrigine)}</span></td>
          <td><strong>${echapperHtml(evt.idColonne)}</strong></td>
          <td>${echapperHtml(porteur)}</td>
          <td><small>${echapperHtml(codes)}</small></td>
          <td>${echapperHtml(adversaire)}</td>
          <td><span class="planif-statut-badge planif-statut-badge--non-conclu">Non conclu</span>${badgeOlympie}${note}</td>
        </tr>
      `;
    }

    const attrClasse = estOlympie ? ' class="planif-concl-ligne--alerte-olympie"' : '';
    return `
      <tr data-action-cell="${echapperHtml(evt.cle)}"${attrClasse}>
        <td><strong>${echapperHtml(libSem)}</strong><br><small>${echapperHtml(evt.semaine)}</small></td>
        <td${classeDate}>${echapperHtml(dateTxt)}</td>
        <td><strong>${echapperHtml(horaire)}</strong></td>
        <td>${echapperHtml(salle)}</td>
        <td><strong>${echapperHtml(evt.idColonne)}</strong></td>
        <td>${echapperHtml(porteur)}</td>
        <td><small>${echapperHtml(codes)}</small></td>
        <td>${echapperHtml(adversaire)}</td>
        <td><span class="planif-statut-badge planif-statut-badge--non-conclu">Non conclu</span>${badgeOlympie}${note}</td>
      </tr>
    `;
  }).join('');

  const enTeteTableau = estTreillieres
    ? `
      <tr>
        <th>Semaine</th>
        <th>Date</th>
        <th>Horaire</th>
        <th>Salle</th>
        <th>Origine</th>
        <th>Collectif</th>
        <th>Club porteur</th>
        <th>Code renc.</th>
        <th>Adversaire</th>
        <th>Statut</th>
      </tr>
    `
    : `
      <tr>
        <th>Semaine</th>
        <th>Date</th>
        <th>Horaire</th>
        <th>Salle</th>
        <th>Collectif</th>
        <th>Club porteur</th>
        <th>Code renc.</th>
        <th>Adversaire</th>
        <th>Statut</th>
      </tr>
    `;

  const contenuTable = affiches.length > 0
    ? `
      <div class="planif-table-scroll">
        <table class="planif-data-table planif-conclusions-table">
          <thead>${enTeteTableau}</thead>
          <tbody>${lignes}</tbody>
        </table>
      </div>
    `
    : '<div class="empty-state">Aucun match non conclu ne correspond aux filtres sélectionnés.</div>';

  return `
    <div class="fkm-card">
      <div class="section-title">${echapperHtml(titre)}</div>
      <p class="planif-desc">${echapperHtml(description)}</p>
      ${legendeHtml}
      ${alerteOlympieHtml}
      <div class="planif-filtres">
        ${filtreOrigineHtml}
        ${filtreClubPorteurHtml}
        <label class="planif-filtre-item">
          Salle
          <select data-concl-filtre="salle">
            <option value="">Toutes</option>
            ${optionsSalles}
          </select>
        </label>
        <label class="planif-filtre-item">
          Semaine
          <select data-concl-filtre="semaine">
            <option value="">Toutes</option>
            ${optionsSemaines}
          </select>
        </label>
        <label class="planif-filtre-item">
          Collectif
          <select data-concl-filtre="collectif">
            <option value="">Tous</option>
            ${optionsCollectifs}
          </select>
        </label>
        <button type="button" class="planif-btn planif-btn--secondary" data-concl-export-csv="${echapperHtml(typeVue)}"${affiches.length === 0 ? ' disabled' : ''}>
          📥 Exporter CSV
        </button>
        <span class="planif-filtre-aide">
          ${affiches.length} / ${tous.length} match(s) non conclu(s)
        </span>
      </div>
      ${contenuTable}
    </div>
  `;
}

# Tâches

## 1. Lecture et comparaison Google Sheets

- [x] 1.1 Ajouter dans `js/planification/sheets-planification.js` les fonctions d'analyse de cellule Google Sheets (`extraireCelluleGrilleSheets`, `chargerGrilleVerificationSheets`) sur `SPREADSHEET_ID_IMPORT_PLANIFICATION` (plus proche voisin RGB palette ligne `48`, extraction jour/horaire/barré, association semaines par colonne `A` puis repli par index), puis vérifier par tests Node sur des données simulées chaque couleur de salle, le format `d 15h` / texte rouge, `15h30` / `15:30` et les cellules barrées.
- [x] 1.2 Ajouter `comparerPlanificationAvecSheets(modele, config, grilleSheet)` dans `js/planification/sheets-planification.js` retournant une `Map` d'écarts `{ cle, motifs, details, appli, sheet }` (domicile, extérieur, absent/barré, équivalence `coutanciere`/`mazaire`), puis vérifier par tests Node les cas concordants, écart de journée, écart d'horaire, écart de lieu, match absent d'un côté et surcharge `R`/`Coupe` ignorée.

## 2. Rendu matrice et alertes visuelles

- [x] 2.1 Mettre à jour `rendreMatriceHtml` dans `js/planification/rendu-calendrier.js` pour accepter `ecartsSheet` (optionnel), afficher la classe `.planif-td--ecart-sheet`, la pastille d'alerte `.planif-pastille--alerte-sheet` et l'infobulle comparative (`Appli` vs `Sheet`) sur toute cellule en écart (y compris vide/surcharge rendue cliquable), et supporter `filtres.statut === 'ecarts'`, puis vérifier le HTML généré pour chaque cas.
- [x] 2.2 Ajouter les styles CSS natifs dans `css/style.css` pour `.planif-td--ecart-sheet`, `.planif-pastille--alerte-sheet` et le bandeau de synthèse `.planif-verif-bandeau` (variantes alerte et conforme) adaptés au thème sombre, puis vérifier la lisibilité des contrastes.

## 3. Intégration UI et contrôleur

- [x] 3.1 Ajouter dans `#planif-panel-calendrier` (`index.html`) le bouton **`Vérifier l'export`** (`#planif-btn-verifier-export`), le bouton **`Fermer vérification`** (`#planif-btn-fermer-verif`, masqué par défaut), le bandeau `#planif-verif-bandeau` et l'option **`Écarts uniquement`** (`value="ecarts"`) dans `#planif-filtre-statut`.
- [x] 3.2 Mettre à jour `js/planification/planification-app.js` pour gérer l'état mémoire du mode vérification (`grilleVerifSheet`, `ecartsSheet`, `horodatageVerifSheet`), recalculer automatiquement les écarts dans `rendreTout()` sans nouvel appel réseau, gérer la fermeture du mode et les erreurs réseau, et afficher le bloc comparatif `Appli` vs `Sheet` dans `ouvrirModaleCellule` (y compris pour une cellule vide/surcharge en écart).

## 4. Documentation et session

- [x] 4.1 Mettre à jour `docs/planification.md` pour documenter le bouton **Vérifier l'export**, les critères comparés (journée, horaire, lieu), la source `SPREADSHEET_ID_IMPORT_PLANIFICATION` et le mode vérification temps réel.
- [x] 4.2 Créer ou compléter le journal de session dans `.sessions/` pour tracer la proposition, l'implémentation et les vérifications.

## 5. Vérifications finales

- [x] 5.1 Exécuter les tests Node unitaires/fonctionnels de lecture et comparaison Google Sheets sur les 6 CSV génériques `assets/csv/export-*.csv` et vérifier `0` faux positif sur une grille identique à l'export.
- [x] 5.2 Exécuter `make verifier`, `make openspec-verifier` et `openspec validate --all --strict` et vérifier `0` erreur.

## 6. Conclusions par club porteur et alerte Olympie

- [x] 6.1 Mettre à jour `filtrerMatchsConclusions`, `genererCsvConclusions` et `rendreConclusionsHtml` dans `js/planification/rendu-calendrier.js` (`laurent` → portés par `chapelaine`, `christophe` → portés par `porterie`, colonne et filtre `Salle` sur les 3 onglets, bandeau/badge/ligne d'alerte sur les matchs prévus à `olympie`, statut CSV `Non conclu (À valider — Olympie)`).
- [x] 6.2 Mettre à jour `js/planification/planification-app.js` (filtre `salle` dans `etat.filtresConclusions` et encadré d'alerte Olympie dans `ouvrirModaleCellule`) et `css/style.css` (styles `.planif-concl-alerte-olympie`, `.planif-statut-badge--olympie-alerte`, `.planif-concl-ligne--alerte-olympie`, `.planif-modale-alerte-olympie`).
- [x] 6.3 Mettre à jour `docs/planification.md` et `.sessions/2026-12-24_16h03_gemini.md`.
- [x] 6.4 Vérifier par script Node les comptages `laurent`/`christophe`/`treillieres`, le filtre `salle`, l'alerte Olympie simulée sur chaque onglet, le statut CSV et revalider via `make verifier`, `make openspec-verifier` et `openspec validate --all --strict`.

## Workflow follow-up

- Ouvrir une Pull Request depuis la branche `feature/verification-export-calendrier-sheets` vers `main` après validation visuelle.
- Archiver le changement OpenSpec `verifier-export-calendrier-sheets` et synchroniser les spécifications principales une fois validé.

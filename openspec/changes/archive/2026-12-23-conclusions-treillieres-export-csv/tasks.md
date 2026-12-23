# Tâches

## 1. Configuration et modèle de données

- [x] 1.1 Ajouter `allianceTreillieres: true` sur les 6 colonnes de l'Alliance Erdre et Gesvres (`SM-2`, `SM-3`, `SM-4`, `U19M-2`, `U19M-1`, `U17F-1`) dans `js/planification/config-defaut.js` et rétro-remplir ce champ dans `normaliserConfigurationChargee`, puis vérifier par un import Node que les 6 colonnes exposent bien `allianceTreillieres: true` y compris après normalisation d'une ancienne configuration sans ce champ.
- [x] 1.2 Exposer `estAllianceTreillieres` sur chaque événement dans `construireModeleCalendrier` (`js/planification/modele-calendrier.js`) via `Boolean(colonne.allianceTreillieres)` ou détection CSV `/ALLIANCE\s+ERDRE\s+ET\s+GESVRES/i`, puis vérifier par script Node sur les 6 CSV par défaut que les événements attendus portent le bon booléen sans régression sur `clubPorteur` ni `estPorteParTreillieres`.

## 2. Rendu, filtrage et export CSV

- [x] 2.1 Étendre `filtrerMatchsConclusions` dans `js/planification/rendu-calendrier.js` pour supporter `typeVue === 'treillieres'` (matchs non conclus hors reports : portés par Treillières quelle que soit la salle, ou Alliance avec Treillières joués à `Olympie`), gérer le filtre `origine` (`treillieres` | `alliance-olympie`) et exposer une fonction d'origine partagée, puis vérifier par script Node les cas `porté par Treillières`, `Alliance à Olympie`, `Alliance hors Olympie` et `conclu`.
- [x] 2.2 Mettre à jour `rendreConclusionsHtml` dans `js/planification/rendu-calendrier.js` pour afficher dans `Conclusions Treillières` la légende visuelle, les colonnes `Salle` et `Origine` avec badges et classes de lignes distincts, le filtre `Origine`, ainsi que le bouton **`Exporter CSV`** (désactivé si `affiches.length === 0`) sur les trois onglets, puis vérifier le HTML généré pour chaque vue.
- [x] 2.3 Ajouter le générateur CSV natif `genererCsvConclusions` (UTF-8 avec BOM `\uFEFF`, séparateur `;`, échappement RFC 4180, colonne `Origine` incluse uniquement pour `treillieres`) dans `js/planification/rendu-calendrier.js`, puis vérifier par script Node la présence du BOM, le séparateur `;`, les accents et l'échappement d'une cellule contenant `;` ou `"`.

## 3. Intégration HTML, contrôleur et styles

- [x] 3.1 Ajouter le sous-onglet `Conclusions Treillières` (`data-planif-tab="conclusions-treillieres"`) et le panneau `#planif-panel-conclusions-treillieres` / `#planif-conclusions-treillieres-contenu` juste après `Conclusions Christophe` dans `index.html`, puis vérifier la cohérence des identifiants et attributs `data-*`.
- [x] 3.2 Mettre à jour `js/planification/planification-app.js` pour gérer `etat.filtresConclusions.treillieres`, appeler `rendrePanneauConclusions('treillieres')` dans `rendreTout()` et brancher le téléchargement CSV (`conclusions_<typeVue>_<YYYY-MM-DD>.csv` via `Blob` + `URL.createObjectURL`), puis vérifier dans le navigateur que les filtres, le clic modale et l'export CSV fonctionnent sur les trois onglets.
- [x] 3.3 Ajouter les styles CSS natifs dans `css/style.css` pour la légende et la différenciation visuelle des lignes/badges (`#B2A1C7` pour `Porté par Treillières`, `#38bdf8` pour `Alliance · Olympie`), puis vérifier visuellement le contraste sur thème sombre.

## 4. Documentation et session

- [x] 4.1 Mettre à jour `docs/planification.md` pour documenter l'onglet `Conclusions Treillières` (périmètre, différenciation visuelle, filtre `Origine`) et l'export CSV des trois onglets de conclusions, puis vérifier que la description correspond fidèlement au comportement implémenté.
- [x] 4.2 Créer ou compléter le journal de session dans `.sessions/` pour tracer la modification et les vérifications réalisées.

## 5. Vérifications finales

- [x] 5.1 Exécuter `make verifier` et `make openspec-verifier` et vérifier qu'ils se terminent avec `0` erreur.
- [x] 5.2 Effectuer un contrôle fonctionnel Node sur les 6 CSV par défaut (`2026-12-21_export-*.csv`) et une vérification visuelle dans le navigateur (desktop) des trois onglets de conclusions, de la différenciation visuelle Treillières / Alliance Olympie et d'un fichier CSV exporté.

## Workflow follow-up

- Ouvrir une Pull Request depuis la branche `feature/conclusions-treillieres-export-csv` vers `main` après revue.
- Archiver le changement OpenSpec `conclusions-treillieres-export-csv` et synchroniser les spécifications principales une fois la PR prête ou fusionnée.

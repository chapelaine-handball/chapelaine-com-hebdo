# Design

## Context

Voir `proposal.md` pour la motivation. La SPA Super Chapelaine regroupe 4 modules opérationnels (`Com Hebdo`, `Planification`, `Attestations`, `Frais km`) et un écran d'attente `Assistance` dans `index.html` + `css/style.css` (actuellement thème sombre à bordures `solid`, `2446` lignes CSS).

La charte officielle `identite-portes-erdre` v2.2 (`~/.gemini/config/skills/identite-portes-erdre/assets/brand-tokens.json`) définit une déclinaison claire fondée sur des aplats de surfaces contrastés sans bordure `solid` décorative ni barre épaisse colorée, des arrondis réduits (`4px`–`12px`) et un jeu de polices strictement verrouillé (`Barlow`, `Bebas Neue`, `Permanent Marker`, `Contrail One`).

## Goals / Non-Goals

**Goals:**
- Aligner l'intégralité de l'UI sur la charte claire `identite-portes-erdre` v2.2 avec un gain net de densité verticale et de lisibilité.
- Fusionner l'en-tête et le menu principal en une barre sticky unique (`52px`) et retirer `Assistance`.
- Regrouper les `9` onglets de `Planification` en `5` vues claires (`Calendrier`, `Équilibrage`, `Conclusions`, `Kifekoi`, `Paramètres`) sans modifier la logique métier existante.
- Préserver intégralement les 2 exceptions métier (visuels Instagram `#000000` et code couleur ligne `48` / bordures épaisses conclus de la matrice `Calendrier 26-27`).

**Non-Goals:**
- Ne pas modifier les moteurs métier (`moteur-planification.js`, `modele-calendrier.js`, `sheets-planification.js`, `kifekoi-previsualisation.js`, `generateur-abandon-pdf.js`, `generateur-docx.js`).
- Ne pas modifier la structure des CSV ni des exports Google Sheets / PDF / DOCX.
- Ne pas introduire de bundler, de framework CSS ni de dépendance `npm`.

## Decisions

### 1. Tokens CSS mode clair v2.2 (`css/style.css`)
- Définir dans `:root` les tokens officiels :
  - Surfaces : `--surface-page: #f8fafc`, `--surface-card: #ffffff`, `--surface-sub: #f1f5f9`, `--surface-hover: #e2e8f0`.
  - Textes : `--text: #111827`, `--muted: #5e5e5e`.
  - Identités : `--chap-primary: #36a611`, `--chap-tint: #f1f9ee`, `--phb-primary: #f69200`, `--phb-tint: #fff8eb`, `--phb-gold: #fec306`, `--gesvres-primary: #7c3aed`, `--gesvres-tint: #f5f3ff`, `--away-blue: #418ab3`, `--away-tint: #eff6fa`, `--danger: #ef4444`, `--danger-tint: #fef2f2`.
  - Rayons : `--radius: 8px`, `--radius-sm: 5px`, `--radius-pill: 12px`.
  - Ombre subtile : `--shadow-card: 0 1px 2px rgba(17, 24, 39, 0.06), 0 0 0 1px rgba(17, 24, 39, 0.03)`.
- Règle v2.2 : sur l'UI (hors matrice `Calendrier 26-27` et visuels Instagram), remplacer les `border: ... solid` et les barres épaisses (`border-top`, `border-left`) par des changements d'aplat (`#FFFFFF` sur `#F8FAFC`, `#F1F5F9` sur `#FFFFFF`), des `box-shadow` subtils et des espacements fins.
- Les dropzones d'import conservent un léger `dashed` (autorisé) ou un aplat `#F1F5F9` passant à `#F1F9EE` au survol/drag.

### 2. Typographies & repli hors-ligne
- Charger depuis Google Fonts dans `index.html` : `Barlow:wght@400;600;700`, `Bebas+Neue`, `Contrail+One` et `Permanent+Marker`.
- Corps/tableaux/inputs : `'Barlow', sans-serif`.
- Marque / titres principaux / grands KPIs : `'Bebas Neue', 'Contrail One', sans-serif` (ou `'Contrail One', 'Barlow', sans-serif` pour les accents courts).
- Repli hors-ligne : si Google Fonts est inaccessible, le navigateur bascule proprement sur `sans-serif` sans bloquer le rendu.

### 3. En-tête unique sticky (`52px`) & retrait d'`Assistance`
- `<header class="topbar">` (remplace `<nav>` + `.menu-modules`) : grille `auto 1fr auto` en `position: sticky; top: 0; z-index: 40; background: #ffffff; height: 52px; box-shadow: 0 1px 3px rgba(17,24,39,.08);`.
- Gauche : `assets/img/logo-alliance-light-bg.png` (`34px`) + titre `Super Chapelaine`.
- Centre : 4 onglets `.menu-module` (`Com Hebdo`, `Planification`, `Attestations`, `Frais km`).
- Droite : blasons compacts (`26px`) `logo-chapelaine-handball.png` et `logo-porterie-handball.png`.
- Suppression de l'onglet `Assistance` et du bloc `#module-assistance`.

### 4. Navigation `Planification` en 5 vues principales
- **Barre de 5 vues** (`.planif-sub-tabs`) :
  1. `calendrier` → `Calendrier`
  2. `equite` → `Équilibrage`
  3. `conclusions` → `Conclusions` (avec sous-barre segmentée interne `laurent` / `christophe` / `treillieres` + compteurs mis à jour dynamiquement dans `rendreTout()`)
  4. `kifekoi` → `Kifekoi`
  5. `parametres` → `Paramètres` (avec sous-barre interne `ligne3` `Contraintes` / `weekends` `Week-ends & Salles` / `regles` `Règles du moteur`)
- Les fonctions `activerOnglet(nom)` et les raccourcis de la matrice (`data-action-col` → `parametres` + `ligne3`, `data-action-sem` → `parametres` + `weekends`) restent fluides et sans régression.
- La barre d'actions principale garde en accès direct `⚡ Proposer` (primaire `#36A611`), `Exporter Sheets`, `Charger Sheets` ; les 5 actions secondaires (`Effacer propositions auto`, `Importer CSV`, `Export JSON`, `Import JSON`, `Réinitialiser`) sont regroupées dans un menu natif `<details class="planif-outils-menu">`.
- La légende ligne `48` est placée dans un `<details class="planif-legende-details">` fermé par défaut.

### 5. Accent dynamique `Frais km` et barres d'import compactes
- `Frais km` : pose l'attribut `data-fkm-club="chapelaine|porterie"` sur `#module-frais-km` lors de l'init et à chaque changement de `#fkm-club-select` ; CSS pilote `--fkm-accent` (`#36A611` vs `#F69200`) et `--fkm-tint` (`#F1F9EE` vs `#FFF8EB`).
- `Com Hebdo` et `Attestations` : zone `.upload-row` compactée en barre horizontale (`min-height: 52px`, padding `8px 14px`) alignant import CSV, sélecteur et action principale.

### 6. Exceptions métier explicitement préservées
- Visuels Instagram (`#main-annonce`, `#main-resultats`, `.visuel-wrapper` et classes associées) : conservent leur fond `#000000`, texte `#FFFFFF`, scores `#36A611` / `#EF4444` / `#FFFFFF`.
- Matrice `Calendrier 26-27` (`.planif-table` et `.planif-td`) : conserve les couleurs exactes de la ligne `48`, la bordure épaisse `3px` sur les matchs conclus (`.planif-td--conclu`) et l'alerte rouge `.planif-td--ecart-sheet`.

## Risks / Trade-offs

- **Règle v2.2 « zéro bordure solid » vs lisibilité des inputs et cartes sur fond clair** → Compensée par un contraste net de surfaces (`#FFFFFF` sur `#F8FAFC`, `#F1F5F9` pour les contrôles/inputs/en-têtes de tableau) et une ombre ambiante très fine (`rgba(17, 24, 39, 0.06)`).
- **Largeur de la barre sticky sur écran étroit** → `overflow-x: auto` sur les onglets centraux et masquage des blasons droits sous `900px`.
- **Compatibilité des tests / sélecteurs existants** → Conservation des identifiants DOM critiques (`#planif-panel-calendrier`, `#planif-panel-equite`, `#planif-panel-kifekoi`, `#planif-panel-conclusions-*`, `#planif-panel-ligne3`, `#planif-panel-weekends`, `#planif-panel-regles`).

# Design

## Context

L'application utilise une feuille de style unique `css/style.css` (2 427 lignes) construite autour de variables CSS `:root` et déjà conforme aux règles strictes `identite-portes-erdre` v2.2 (zéro bordure `solid` décorative hors exceptions métier, zéro barre épaisse colorée, arrondis réduits `4px`–`12px`, polices verrouillées). Seules des encres et teintes claires codées en dur (environ 40 occurrences telles que `#166534`, `#9a3412`, `#5b21b6`, `#0c4a6e`, `#1e40af`, `#7f1d1d`, `#7c2d12`, `#92400e`, `#78350f`, `#b45309`, `#fee2e2`, `#fef3c7`, `#fde68a`, `#ede9fe`, `#e0f2fe`, `#f8fafc`, `rgba(241, 245, 249, ...)`) restent à remplacer, ainsi que le style inline de `.att-input-tarif` dans `js/attestation/attestation-app.js`. Voir [proposal.md](proposal.md) pour la motivation.

## Goals / Non-Goals

**Goals:**
- Fournir un thème sombre haute lisibilité (WCAG AA+) sans changer l'architecture HTML/JS ni les 5 vues `Planification`.
- Centraliser toutes les teintes et encres sémantiques sombres dans `:root` afin de supprimer les couleurs claires codées en dur.
- Utiliser le logo officiel `logo-alliance-dark-bg.png` du skill `identite-portes-erdre`.
- Préserver intégralement les deux exceptions métier : `.insta-card` (`#000000`) et la matrice `Calendrier 26-27` (palette ligne `48` et bordure noire épaisse sur `.planif-td--conclu`).

**Non-Goals:**
- Ajouter un sélecteur de thème clair/sombre (`prefers-color-scheme` ou bouton en en-tête).
- Modifier la palette officielle des exports Google Sheets ou de la matrice `Calendrier 26-27`.
- Introduire un préprocesseur CSS ou une dépendance externe.

## Decisions

### 1. Palette de tokens CSS sombres (`:root`)

| Rôle | Variable CSS | Valeur |
|---|---|---|
| Déclaration navigateur | `color-scheme` | `dark` |
| Fond de page | `--surface-page` (alias `--dark`) | `#0b0e14` |
| Cartes & en-tête | `--surface-card` (alias `--dark2`) | `#141923` |
| Sous-surfaces / champs / en-têtes tableaux | `--surface-sub` (alias `--dark3`) | `#1c2331` |
| Survol | `--surface-hover` | `#252f42` |
| Séparateur discret | `--border` | `rgba(255, 255, 255, .08)` |
| Texte principal | `--text` | `#f8fafc` |
| Texte secondaire | `--muted` | `#94a3b8` |
| Vert La Chapelaine | `--green` / `--green-ink` / `--green-tint` | `#36a611` / `#a4d233` / `rgba(54, 166, 17, .18)` |
| Orange Porterie | `--orange` / `--orange-ink` / `--orange-tint` | `#f69200` / `#fec306` / `rgba(246, 146, 0, .18)` |
| Violet Olympie | `--purple` / `--purple-ink` / `--purple-tint` | `#7c3aed` / `#c4b5fd` / `rgba(124, 58, 237, .20)` |
| Bleu Extérieur | `--blue` / `--blue-ink` / `--blue-tint` | `#418ab3` / `#7dd3fc` / `rgba(65, 138, 179, .20)` |
| Alerte / Erreur | `--danger` / `--danger-dark` / `--danger-ink` / `--danger-tint` | `#ef4444` / `#dc2626` / `#fca5a5` / `rgba(239, 68, 68, .18)` |
| Avertissement | `--warn-text` / `--warn-tint` | `#fde68a` / `rgba(254, 195, 6, .16)` |
| Ombres de séparation | `--shadow-card` / `--shadow-bar` / `--shadow-pop` | `0 1px 3px rgba(0,0,0,.45), 0 0 0 1px rgba(255,255,255,.05)` / `0 2px 8px rgba(0,0,0,.5)` / `0 12px 28px rgba(0,0,0,.6), 0 0 0 1px rgba(255,255,255,.08)` |

_Justification_ : les teintes translucides (`rgba(..., .16–.20)`) couplées à des encres lumineuses garantissent une hiérarchie visuelle nette par aplats sans aucune bordure `solid`.

### 2. Éléments contrastés et états actifs

- **En-tête unique `.topbar`** : fond `var(--surface-card)`, ombre `var(--shadow-bar)`, logo `assets/img/logo-alliance-dark-bg.png`.
- **Onglet module actif `.menu-module.active`** : `background: var(--green-tint); color: var(--green-ink);`.
- **Sous-onglets `.sub-tab.active` & `.annonce-day.active`** : fond `#f8fafc` avec texte `#0b0e14` pour un contraste net sur fond sombre ; déclinaisons de salles (`coutanciere`, `jahan`, `olympie`, `exterieur`) en `var(--*-tint)` + `var(--*-ink)` au survol et couleur pleine (`#fff` ou `#111827` pour `gold`) à l'état actif.
- **Tableaux zébrés** : `rgba(255, 255, 255, .03)` à la place de `rgba(241, 245, 249, .5)`.
- **Badges `Conclusions` et alertes `Olympie`** : `planif-origine-badge--treillieres` (`var(--purple-tint)` / `var(--purple-ink)`), `planif-origine-badge--alliance-olympie` (`var(--blue-tint)` / `var(--blue-ink)`), `planif-concl-alerte-olympie` et `planif-statut-badge--olympie-alerte` (`var(--warn-tint)` / `var(--warn-text)`).
- **Accent dynamique `Frais km`** : conservation du mécanisme `data-fkm-club` avec `--fkm-ink: var(--green-ink)` (Chapelaine) et `--fkm-ink: var(--orange-ink)` (Porterie).
- **Champs natifs (`<select>`, `<input type="date">`, scrollbars)** : `color-scheme: dark` sur `:root` pour adapter automatiquement les contrôles natifs du navigateur.
- **Champ `.att-input-tarif`** : retrait du style inline `border: 1px solid var(--border)` dans `js/attestation/attestation-app.js` et définition CSS dédiée dans `css/style.css` en aplat sans bordure `solid`.

### 3. Exceptions métier préservées & repli hors-ligne

- **Visuels Instagram (`.insta-card`)** : restent strictement sur fond `#000000` avec leurs halos radiaux et grille de scores (`#36a611` / `#ef4444` / `#ffffff`).
- **Matrice `Calendrier 26-27` (`.planif-table`)** : conserve intégralement la palette officielle ligne `48`, le fond `#FFFFFF` / couleurs d'alliance des cellules et la bordure noire épaisse `3px solid #000000` des matchs conclus.
- **Stratégie hors-ligne** : le logo `assets/img/logo-alliance-dark-bg.png` est embarqué localement dans le dépôt (aucune dépendance réseau). Les polices Google Fonts conservent des replis `sans-serif` propres si le CDN est indisponible.

## Risks / Trade-offs

- **[Contraste insuffisant sur une règle héritée]** → Un audit `grep` systématique des codes hexadécimaux et `rgba(...)` dans `css/style.css` vérifiera l'absence de toute encre sombre résiduelle sur fond sombre, complété par des captures Chromium headless.
- **[Lisibilité de la matrice `Calendrier 26-27` sur page sombre]** → La matrice reste dans un conteneur `.planif-table-scroll` avec ses fonds ligne `48` et ses textes noirs/blancs explicites afin que le contraste interne des cellules reste identique à Google Sheets.
- **[Repli de la charte claire]** → L'ancien état reste immédiatement accessible via l'historique Git (PR #39).

# Tasks

## 1. Ressource identitaire et en-tête HTML

- [x] 1.1 Copier `/home/pad/.gemini/config/skills/identite-portes-erdre/assets/logos/logo-alliance-dark-bg.png` vers `assets/img/logo-alliance-dark-bg.png` et vérifier la présence et la taille du fichier avec `ls -lh assets/img/logo-alliance-dark-bg.png`.
- [x] 1.2 Mettre à jour `index.html` pour référencer `assets/img/logo-alliance-dark-bg.png` dans `.topbar-logo` et adapter le commentaire d'en-tête au thème sombre ; vérifier via `grep -n "logo-alliance" index.html`.

## 2. Déclinaison sombre de la charte CSS v2.2

- [x] 2.1 Mettre à jour le bloc `:root` de `css/style.css` avec `color-scheme: dark`, les surfaces `#0b0e14` / `#141923` / `#1c2331` / `#252f42`, les textes `#f8fafc` / `#94a3b8`, les encres lumineuses (`--green-ink`, `--orange-ink`, `--purple-ink`, `--blue-ink`, `--danger-ink`, `--warn-text`), les teintes translucides et les ombres sombres ; vérifier par lecture du début de `css/style.css`.
- [x] 2.2 Remplacer toutes les encres et teintes claires codées en dur dans `css/style.css` (`#166534`, `#9a3412`, `#5b21b6`, `#0c4a6e`, `#1e40af`, `#7f1d1d`, `#7c2d12`, `#92400e`, `#78350f`, `#b45309`, `#fee2e2`, `#fef3c7`, `#fde68a`, `#ede9fe`, `#e0f2fe`, `#f8fafc`, `rgba(241, 245, 249, ...)`) par les variables sémantiques sombres, adapter `.sub-tab.active`, `.annonce-day.active`, les tableaux zébrés (`rgba(255, 255, 255, .03)`), les badges `Conclusions`/alertes `Olympie` et les accents `Frais km` (`data-fkm-club`), tout en préservant `.insta-card` (`#000000`) et `.planif-table` (ligne `48`). Vérifier via un `grep` dédié qu'aucune encre sombre résiduelle ne reste hors exceptions métier.
- [x] 2.3 Retirer le style inline `border: 1px solid var(--border)` de `.att-input-tarif` dans `js/attestation/attestation-app.js` et définir `.att-input-tarif` dans `css/style.css` sans bordure `solid` ; vérifier via `grep -n "att-input-tarif" js/attestation/attestation-app.js css/style.css`.

## 3. Documentation et journal de session

- [x] 3.1 Mettre à jour `docs/architecture.md` et `docs/planification.md` pour refléter le thème sombre `identite-portes-erdre` v2.2 et créer le journal de session `.sessions/` de la branche ; vérifier via `git diff docs/ .sessions/`.

## 4. Audit CSS, vérification visuelle et validation

- [x] 4.1 Auditer `css/style.css` pour confirmer `0` police interdite (`Arial`, `Segoe UI`, `Roboto`, `monospace`, `cursive`) et `0` bordure `solid` décorative hors exceptions métier (`.planif-table`, `.planif-td--conclu`, `.planif-leg-item--thick`, outlines `:focus`).
- [x] 4.2 Effectuer une vérification visuelle via Chromium headless (`1440x900`) sur `Com Hebdo`, `Planification` et `Frais km`, puis inspecter les captures pour confirmer la lisibilité et le contraste du thème sombre.
- [x] 4.3 Exécuter `make verifier && make openspec-verifier && openspec validate charte-sombre-identite-portes-erdre --strict` et vérifier `0` erreur et `0` avertissement.

## Workflow follow-up

- Synchroniser `openspec/changes/charte-sombre-identite-portes-erdre/specs/plateforme/navigation-spa/spec.md` dans `openspec/specs/plateforme/navigation-spa/spec.md` après validation utilisateur.
- Archiver le changement dans `openspec/changes/archive/` puis ouvrir une Pull Request vers `main` depuis `feature/charte-sombre-identite-portes-erdre`.

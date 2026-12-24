# Proposal

## Why

L'application Super Chapelaine applique désormais la charte graphique `identite-portes-erdre` v2.2 en déclinaison claire. L'utilisateur souhaite conserver exactement la même identité visuelle, la même structure compacte et le même regroupement de menus, mais dans un **thème sombre** cohérent et confortable à l'usage.

## What Changes

- Ajout du logo officiel fond sombre `assets/img/logo-alliance-dark-bg.png` (issu du skill `identite-portes-erdre`) et mise à jour de l'en-tête unique `sticky` (`52px`) dans `index.html`.
- Déclinaison sombre de l'ensemble de `css/style.css` (`color-scheme: dark`, surfaces étagées `#0B0E14` / `#141923` / `#1C2331` / `#252F42`, textes `#F8FAFC` / `#94A3B8`, accents officiels `#36A611` + `#A4D233`, `#F69200` + `#FEC306`, `#7C3AED` + `#C4B5FD`, `#418AB3` + `#7DD3FC`, `#EF4444` + `#FCA5A5`, ombres adaptées, zéro bordure `solid` décorative ni barre épaisse colorée, arrondis `4px`–`12px`, polices verrouillées `Barlow` / `Bebas Neue` / `Contrail One` / `Permanent Marker`).
- Remplacement de toutes les encres et teintes claires codées en dur dans `css/style.css` par des variables sémantiques sombres à contraste élevé (WCAG AA+).
- Nettoyage du style inline `border: 1px solid var(--border)` sur `.att-input-tarif` dans `js/attestation/attestation-app.js` (déplacé dans `css/style.css` sans bordure `solid`).
- Préservation stricte des deux exceptions métier : les visuels Instagram (`.insta-card` sur fond `#000000`) et la matrice `Calendrier 26-27` (couleurs ligne `48` et bordure noire épaisse sur les matchs conclus).
- Mise à jour de la documentation (`docs/architecture.md`, `docs/planification.md`) et enregistrement du journal de session `.sessions/`.
- **Hors périmètre** : aucun basculeur clair/sombre (thème sombre unique par défaut pour garder l'en-tête épuré ; ajoutable ultérieurement sur demande) et aucune modification des règles métier ou des moteurs JavaScript.

## Capabilities

### New Capabilities

_(Aucune nouvelle capacité.)_

### Modified Capabilities

- `plateforme/navigation-spa`: Bascule de l'en-tête identitaire (`logo-alliance-dark-bg.png`) et de la charte graphique `identite-portes-erdre` v2.2 du mode clair vers le thème sombre compact.

## Impact

- **Fichiers concernés** : `assets/img/logo-alliance-dark-bg.png` (ajout), `index.html`, `css/style.css`, `js/attestation/attestation-app.js` (retrait du style inline `.att-input-tarif`), `docs/architecture.md`, `docs/planification.md`, `.sessions/`.
- **Architecture** : 100 % côté client (HTML/CSS natifs et ES Modules vanilla), sans backend, sans bundler, sans nouvelle dépendance.
- **Compatibilité** : conservation intégrale des 4 modules opérationnels, des 5 vues `Planification`, des visuels Instagram (`#000000`) et de la matrice `Calendrier 26-27` (ligne `48`).

# Tâches

## 1. Ressources graphiques et polices

- [x] 1.1 Copier `~/.gemini/config/skills/identite-portes-erdre/assets/logos/logo-alliance-light-bg.png` dans `assets/img/logo-alliance-light-bg.png` et vérifier la présence et la taille du fichier.
- [x] 1.2 Charger dans `index.html` les polices Google Fonts verrouillées v2.2 (`Barlow:wght@400;600;700`, `Bebas Neue`, `Contrail One`, `Permanent Marker`) et vérifier qu'aucune police `Arial` / `Segoe UI` / `Roboto` / `monospace` n'est utilisée sur l'UI (hors exceptions métier).

## 2. Structure HTML et regroupement des menus

- [x] 2.1 Remplacer dans `index.html` la double barre `<nav>` + `.menu-modules` par un en-tête unique sticky compact (`52px`) affichant `logo-alliance-light-bg.png`, `Super Chapelaine`, les 4 onglets (`Com Hebdo`, `Planification`, `Attestations`, `Frais km`) et les blasons partenaires compacts, puis retirer l'onglet et le conteneur `#module-assistance`.
- [x] 2.2 Restructurer `#module-planification` dans `index.html` en **5 vues principales** (`Calendrier`, `Équilibrage`, `Conclusions`, `Kifekoi`, `Paramètres`) avec sous-barre segmentée dans `Conclusions` (`Laurent · Chapelaine`, `Christophe · Porterie`, `Treillières · Olympie` + badges compteurs), sous-barre dans `Paramètres` (`Contraintes`, `Week-ends & Salles`, `Règles du moteur`), menu natif `<details>` `⋯ Outils & données` regroupant les actions secondaires, et légende ligne `48` dans un `<details>` repliable par défaut.
- [x] 2.3 Compacter les barres d'import de `Com Hebdo` et `Attestations` en une ligne horizontale épurée et vérifier que tous les identifiants DOM attendus par les modules JS restent présents.

## 3. Contrôleurs JS

- [x] 3.1 Mettre à jour `js/planification/planification-app.js` pour gérer la navigation à 5 vues + sous-onglets `Conclusions` (avec mise à jour dynamique des compteurs) et `Paramètres`, et adapter les clics de la matrice (`data-action-col` → `Paramètres > Contraintes`, `data-action-sem` → `Paramètres > Week-ends & Salles`).
- [x] 3.2 Mettre à jour `js/frais-km/frais-km-app.js` pour poser `data-fkm-club="chapelaine|porterie"` sur `#module-frais-km` à l'initialisation et à chaque changement de `#fkm-club-select`, afin de piloter l'accent dynamique (`#36A611` / `#F69200`).

## 4. Refonte CSS claire v2.2 et compacte

- [x] 4.1 Refondre `css/style.css` en déclinaison claire `identite-portes-erdre` v2.2 (`#F8FAFC` / `#FFFFFF` / `#F1F5F9`, couleurs officielles, **zéro bordure `solid` décorative** et **zéro barre épaisse colorée** sur l'UI, arrondis `8px` / `5px` / `12px`, typographie `Barlow` + `Bebas Neue` + `Contrail One`, conteneur `max-width: 1440px`, tableaux denses), tout en préservant explicitement les visuels Instagram (`#000000`) et la matrice `Calendrier 26-27` (ligne `48` et bordure épaisse conclus).
- [x] 4.2 Vérifier par recherche CSS qu'aucun `border: ... solid` décoratif, barre épaisse colorée ou police système non autorisée ne subsiste sur les composants UI (hors exceptions Instagram et matrice `Calendrier 26-27`).

## 5. Documentation et session

- [x] 5.1 Mettre à jour `docs/planification.md` et `docs/architecture.md` pour refléter la charte claire `identite-portes-erdre` v2.2, l'en-tête unique sans `Assistance` et les 5 vues `Planification`.
- [x] 5.2 Créer le journal de session `.sessions/` traçant la proposition, l'implémentation et les vérifications.

## 6. Vérifications finales

- [x] 6.1 Exécuter `make verifier`, `make openspec-verifier` et `openspec validate --all --strict` (`0` erreur, `0` warning Biome).
- [x] 6.2 Réaliser une vérification fonctionnelle Node sur les modules JS impactés et une vérification visuelle Chromium headless (captures des vues principales en mode clair compact inspectées visuellement).

## Workflow follow-up

- Ouvrir une Pull Request depuis `feature/charte-claire-identite-portes-erdre` vers `main` après validation visuelle.
- Archiver le changement OpenSpec `charte-claire-identite-portes-erdre` et synchroniser les spécifications principales une fois validé.

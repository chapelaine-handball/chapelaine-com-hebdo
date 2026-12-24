# Proposition

## Pourquoi

L'application utilise actuellement un thème sombre générique à bordures `solid`, une barre d'en-tête double (`122px` de haut), un onglet placeholder `Assistance` inutilisé et `9` sous-onglets à plat dans `Planification`, ce qui consomme beaucoup d'espace vertical et s'écarte de la charte officielle **`identite-portes-erdre` v2.2 (déclinaison claire)**.

## Modifications

- Appliquer la **charte `identite-portes-erdre` v2.2 (déclinaison claire)** sur l'ensemble de l'interface (fond `#F8FAFC`, cartes `#FFFFFF`, sous-surfaces `#F1F5F9`, couleurs officielles `#36A611`, `#F69200`, `#7C3AED`, `#418AB3`, `#111827`, `#5E5E5E`), en appliquant strictement :
  - zéro bordure `solid` décorative et zéro barre épaisse colorée (`border-top`, `border-left`) sur l'UI ;
  - arrondis réduits (`8px` cartes/modales, `5px` boutons/inputs/badges, `12px` max pilules) ;
  - typographies verrouillées v2.2 (`Barlow`, `Bebas Neue`, `Contrail One`, `Permanent Marker`) ;
  - logo officiel fond clair (`assets/img/logo-alliance-light-bg.png`).
- Préserver les **2 exceptions métier** : visuels Instagram (`#main-annonce`, `#main-resultats`) sur fond noir `#000000` et code couleur ligne `48` / bordures épaisses conclus de la matrice `Calendrier 26-27`.
- Fusionner `<nav>` et `.menu-modules` en une **barre sticky unique compacte (`52px`)** et **retirer le module `Assistance`** (écran d'attente vide).
- Regrouper les `9` onglets du module **`Planification`** en **5 vues principales** : `Calendrier` (légende ligne `48` repliable), `Équilibrage`, `Conclusions` (sélecteur segmenté `Laurent · Chapelaine` | `Christophe · Porterie` | `Treillières · Olympie` avec compteurs), `Kifekoi` et `Paramètres` (sous-onglets `Contraintes`, `Week-ends & Salles`, `Règles du moteur`).
- Épurer et compacter toutes les pages : conteneur élargi (`max-width: 1440px`), barres d'outils condensées (menu `<details>` `Outils & données` dans `Planification`), barres d'import horizontales compactes (`Com Hebdo`, `Attestations`), tableaux denses et accent dynamique selon le club choisi dans `Frais km`.

## Capabilities

### New Capabilities

_Aucune._

### Modified Capabilities

- `plateforme/navigation-spa` : en-tête unique sticky compact en mode clair, retrait de `Assistance`, initialisation des 4 modules opérationnels et exigence de charte claire `identite-portes-erdre` v2.2.
- `planification/calendrier-annuel-sheets` : navigation regroupée en 5 vues principales, barre d'actions épurée (`Outils & données`) et légende ligne `48` repliable.

## Impact

- `assets/img/logo-alliance-light-bg.png` : nouvel asset logo fond clair issu du skill `identite-portes-erdre`.
- `index.html` : Google Fonts (`Barlow`, `Bebas Neue`, `Contrail One`, `Permanent Marker`), en-tête unique sticky, retrait `#module-assistance`, regroupement 5 vues `Planification`, menu `Outils & données`, légende `<details>`, barres d'import compactes.
- `css/style.css` : refonte complète vers le thème clair compact `identite-portes-erdre` v2.2 (exceptions Instagram et matrice préservées).
- `js/app.js` : routage sur les 4 modules opérationnels.
- `js/planification/planification-app.js` et `js/planification/rendu-calendrier.js` : navigation 5 vues + sous-onglets `Conclusions` (avec compteurs) et `Paramètres`, routage clic ligne 3 / semaine vers `Paramètres`.
- `js/frais-km/frais-km-app.js` : attribut `data-fkm-club` pour l'accent dynamique Chapelaine (`#36A611`) / Porterie (`#F69200`).
- `docs/planification.md` et `docs/architecture.md` : mise à jour documentaire de la charte et de la navigation.
- Architecture 100 % côté client conservée, zéro backend, zéro étape de build.

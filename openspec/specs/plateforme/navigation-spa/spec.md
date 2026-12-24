# plateforme/navigation-spa Specification

## Purpose

Cette capacité définit l'architecture globale d'application web mono-page (SPA) côté client de Super Chapelaine, incluant l'en-tête identitaire de l'alliance de clubs, le routage par onglets entre les modules fonctionnels avec conservation de l'état en session, et le cycle d'initialisation découplé de chaque module.

## Requirements

### Requirement: Affichage de l'en-tête identitaire de l'alliance de clubs
L'application SHALL afficher en permanence un en-tête unique compact (`sticky`) en thème sombre présentant le logo Alliance fond sombre (`logo-alliance-dark-bg.png`), le titre `Super Chapelaine`, la navigation vers les 4 modules opérationnels et les blasons partenaires (`La Chapelaine Handball`, `Porterie Handball`).

#### Scenario: Ouverture initiale de l'application
- **WHEN** l'utilisateur ouvre l'application dans son navigateur
- **THEN** la barre de navigation unique sticky en thème sombre affiche `logo-alliance-dark-bg.png`, l'intitulé `Super Chapelaine`, les onglets `Com Hebdo`, `Planification`, `Attestations`, `Frais km` et les blasons partenaires compacts

### Requirement: Navigation par onglets entre les modules sans rechargement de page
Le système SHALL proposer 4 onglets principaux (`Com Hebdo`, `Planification`, `Attestations`, `Frais km`) permettant de basculer instantanément d'un module à l'autre en affichant uniquement le conteneur du module sélectionné et en masquant les autres, tout en préservant en mémoire et dans le DOM l'état courant des modules déjà utilisés durant la session.

#### Scenario: Module Com Hebdo actif par défaut au chargement
- **WHEN** la page `index.html` est chargée pour la première fois
- **THEN** l'onglet `Com Hebdo` est marqué comme actif et seul le conteneur `#module-com-hebdo` est visible tandis que `#module-planification`, `#module-attestation` et `#module-frais-km` sont masqués

#### Scenario: Bascule vers un autre module et conservation de l'état en session
- **WHEN** l'utilisateur a importé des données dans `Com Hebdo`, clique sur l'onglet `Attestations` puis revient sur `Com Hebdo`
- **THEN** le conteneur `#module-attestation` s'affiche lors du premier clic, puis le retour sur `Com Hebdo` restitue intégralement la semaine sélectionnée, les plannings et les visuels précédemment générés sans nouvel import

#### Scenario: Bascule vers le module Planification et conservation de l'état en session
- **WHEN** l'utilisateur a importé des données dans `Com Hebdo`, clique sur l'onglet `Planification` puis revient sur `Com Hebdo`
- **THEN** le conteneur `#module-planification` s'affiche lors du premier clic, puis le retour sur `Com Hebdo` restitue intégralement la semaine sélectionnée, les plannings et les visuels précédemment générés sans nouvel import

### Requirement: Initialisation modulaire découplée
Au chargement du DOM, le contrôleur principal SHALL initialiser de manière indépendante chacun des 4 modules opérationnels (`Com Hebdo`, `Planification`, `Attestations`, `Frais km`) sans état global partagé obligatoire et sans onglet placeholder `Assistance`.

#### Scenario: Initialisation des 4 modules opérationnels sans onglet Assistance
- **WHEN** la page `index.html` est chargée
- **THEN** les 4 modules opérationnels sont initialisés sans erreur console et aucun onglet ni conteneur `Assistance` n'est présent dans l'interface

### Requirement: Charte graphique sombre identite-portes-erdre v2.2
L'interface SHALL appliquer la charte `identite-portes-erdre` v2.2 en thème sombre : fond `#0B0E14`, cartes `#141923`, sous-surfaces `#1C2331`, accents officiels (`#36A611`/`#A4D233`, `#F69200`/`#FEC306`, `#7C3AED`, `#418AB3`), aplats sans bordure `solid` décorative ni barre épaisse, arrondis `4px`–`12px` et polices `Barlow`/`Bebas Neue`/`Contrail One`/`Permanent Marker`. Les visuels Instagram (`#000000`) et la matrice `Calendrier 26-27` restent préservés.

#### Scenario: Affichage compact en thème sombre et accent dynamique Frais km
- **WHEN** l'utilisateur parcourt les 4 modules et sélectionne `La Chapelaine Handball` puis `Porterie Handball` dans `Frais km`
- **THEN** l'interface adopte le thème sombre compact sans bordure `solid` ni barre épaisse décorative, `Frais km` bascule son accent entre `#36A611`/`#A4D233` et `#F69200`/`#FEC306`, et les visuels Instagram conservent leur fond `#000000`

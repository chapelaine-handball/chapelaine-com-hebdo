# Spec Delta

## MODIFIED Requirements

### Requirement: Affichage de l'en-tête identitaire de l'alliance de clubs
L'application SHALL afficher en permanence un en-tête unique compact (`sticky`) en thème sombre présentant le logo Alliance fond sombre (`logo-alliance-dark-bg.png`), le titre `Super Chapelaine`, la navigation vers les 4 modules opérationnels et les blasons partenaires (`La Chapelaine Handball`, `Porterie Handball`).

#### Scenario: Ouverture initiale de l'application
- **WHEN** l'utilisateur ouvre l'application dans son navigateur
- **THEN** la barre de navigation unique sticky en thème sombre affiche `logo-alliance-dark-bg.png`, l'intitulé `Super Chapelaine`, les onglets `Com Hebdo`, `Planification`, `Attestations`, `Frais km` et les blasons partenaires compacts

## REMOVED Requirements

### Requirement: Charte graphique claire identite-portes-erdre v2.2
**Reason**: L'utilisateur demande de décliner la même charte graphique `identite-portes-erdre` v2.2 en thème sombre.
**Migration**: Utiliser l'exigence `Charte graphique sombre identite-portes-erdre v2.2`.

## ADDED Requirements

### Requirement: Charte graphique sombre identite-portes-erdre v2.2
L'interface SHALL appliquer la charte `identite-portes-erdre` v2.2 en thème sombre : fond `#0B0E14`, cartes `#141923`, sous-surfaces `#1C2331`, accents officiels (`#36A611`/`#A4D233`, `#F69200`/`#FEC306`, `#7C3AED`, `#418AB3`), aplats sans bordure `solid` décorative ni barre épaisse, arrondis `4px`–`12px` et polices `Barlow`/`Bebas Neue`/`Contrail One`/`Permanent Marker`. Les visuels Instagram (`#000000`) et la matrice `Calendrier 26-27` restent préservés.

#### Scenario: Affichage compact en thème sombre et accent dynamique Frais km
- **WHEN** l'utilisateur parcourt les 4 modules et sélectionne `La Chapelaine Handball` puis `Porterie Handball` dans `Frais km`
- **THEN** l'interface adopte le thème sombre compact sans bordure `solid` ni barre épaisse décorative, `Frais km` bascule son accent entre `#36A611`/`#A4D233` et `#F69200`/`#FEC306`, et les visuels Instagram conservent leur fond `#000000`

# Spec Delta

## MODIFIED Requirements

### Requirement: Navigation par onglets entre les modules sans rechargement de page
Le système SHALL proposer une barre d'onglets principaux (`Com Hebdo`, `Planification`, `Attestations`, `Frais km`, `Assistance`) permettant de basculer instantanément d'un module à l'autre en affichant uniquement le conteneur du module sélectionné et en masquant les autres, tout en préservant en mémoire et dans le DOM l'état courant des modules déjà utilisés durant la session.

#### Scenario: Module Com Hebdo actif par défaut au chargement
- **WHEN** la page `index.html` est chargée pour la première fois
- **THEN** l'onglet `Com Hebdo` est marqué comme actif et seul le conteneur `#module-com-hebdo` est visible tandis que `#module-planification`, `#module-attestation`, `#module-frais-km` et `#module-assistance` sont masqués

#### Scenario: Bascule vers un autre module et conservation de l'état en session
- **WHEN** l'utilisateur a importé des données dans `Com Hebdo`, clique sur l'onglet `Attestations` puis revient sur `Com Hebdo`
- **THEN** le conteneur `#module-attestation` s'affiche lors du premier clic, puis le retour sur `Com Hebdo` restitue intégralement la semaine sélectionnée, les plannings et les visuels précédemment générés sans nouvel import

#### Scenario: Bascule vers le module Planification et conservation de l'état en session
- **WHEN** l'utilisateur a importé des données dans `Com Hebdo`, clique sur l'onglet `Planification` puis revient sur `Com Hebdo`
- **THEN** le conteneur `#module-planification` s'affiche lors du premier clic, puis le retour sur `Com Hebdo` restitue intégralement la semaine sélectionnée, les plannings et les visuels précédemment générés sans nouvel import

### Requirement: Initialisation modulaire découplée et écran d'attente des modules à venir
Au chargement du DOM, le contrôleur principal SHALL initialiser de manière indépendante chaque module opérationnel (`Com Hebdo`, `Planification`, `Attestations`, `Frais km`) sans état global partagé obligatoire, et présenter un écran d'attente explicite pour tout module annoncé mais non encore implémenté (`Assistance`).

#### Scenario: Consultation d'un module en cours de développement
- **WHEN** l'utilisateur clique sur l'onglet `Assistance`
- **THEN** l'application affiche l'encart d'information indiquant `Assistance membres — Module en cours de développement` sans provoquer d'erreur dans la console

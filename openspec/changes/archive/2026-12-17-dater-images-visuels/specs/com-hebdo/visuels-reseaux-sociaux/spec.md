# Spec Delta

## MODIFIED Requirements

### Requirement: Export des cartes visuelles en image PNG haute définition
Chaque carte générée dans `Visuel Annonce` et `Visuel Résultats` SHALL être accompagnée d'un bouton `⬇ Télécharger` qui convertit la carte DOM en image PNG haute résolution (`scale: 2`, `useCORS: true`) et déclenche son téléchargement sous le nom par défaut `annonce_<YYYY-MM-DD>.png` (date du jour concerné, en ignorant les matchs sans date) ou `resultats_<YYYY-MM-DD>.png` (date du samedi de la semaine concernée).

#### Scenario: Téléchargement du visuel d'annonce du samedi
- **WHEN** l'utilisateur clique sur le bouton `⬇ Télécharger` au-dessus de la carte d'annonce du samedi `2026-11-28`
- **THEN** le navigateur télécharge le fichier image `annonce_2026-11-28.png` restituant la carte au facteur d'échelle `2`

#### Scenario: Téléchargement du visuel d'annonce du dimanche
- **WHEN** l'utilisateur clique sur le bouton `⬇ Télécharger` au-dessus de la carte d'annonce du dimanche `2026-11-29`
- **THEN** le navigateur télécharge le fichier image `annonce_2026-11-29.png` restituant la carte au facteur d'échelle `2`

#### Scenario: Exclusion des matchs de programme sans date définie dans Visuel Annonce
- **WHEN** la semaine sélectionnée contient des matchs de programme sans date fixée (`le` vide)
- **THEN** ces rencontres ne génèrent pas de carte d'annonce ni de téléchargement sans date, et l'état vide s'affiche si aucun match de la semaine n'a de date définie

#### Scenario: Téléchargement du visuel des résultats avec la date du samedi de la semaine
- **WHEN** l'utilisateur sélectionne la semaine `2026-48` comportant des résultats joués le samedi `2026-11-28` et/ou le dimanche `2026-11-29`, puis clique sur `⬇ Télécharger` dans `Visuel Résultats`
- **THEN** le navigateur télécharge le fichier image `resultats_2026-11-28.png` (date ISO du samedi de la semaine `2026-48`) restituant la carte au facteur d'échelle `2`

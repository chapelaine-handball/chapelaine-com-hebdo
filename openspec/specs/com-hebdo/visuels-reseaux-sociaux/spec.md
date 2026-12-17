# com-hebdo/visuels-reseaux-sociaux Specification

## Purpose

Cette capacité définit la génération des visuels destinés aux réseaux sociaux du club dans les onglets `Visuel Annonce` (**Game DAY**) et `Visuel Résultats` (**Les résultats**) du module Com' Hebdo, ainsi que leur export en image PNG haute résolution.

## Requirements

### Requirement: Génération des cartes visuelles d'annonce Game DAY par jour et par salle
Dans l'onglet `Visuel Annonce`, le système SHALL générer une carte visuelle `Game DAY` pour chaque jour du week-end (`Samedi` et `Dimanche` accessibles par sous-onglets), regrouper les rencontres du jour par salle en plaçant systématiquement la section `Extérieur` en dernière position, trier les rencontres de chaque section par horaire croissant et afficher pour chaque match à l'extérieur le nom du gymnase d'accueil sous l'horaire.

#### Scenario: Affichage d'une journée d'annonce combinant matchs à domicile et à l'extérieur
- **WHEN** la semaine sélectionnée comporte des matchs le samedi à La Coutancière, à Jean Jahan et à l'extérieur
- **THEN** la carte `Game DAY` du sous-onglet `Samedi` affiche d'abord les sections des salles à domicile puis la section `Extérieur` en dernier, avec les rencontres triées par horaire croissant et le pied de carte `Bon match à tous !`

### Requirement: Génération de la carte visuelle des résultats avec qualification du score et derbys
Dans l'onglet `Visuel Résultats`, le système SHALL extraire les rencontres comportant un score (`sc rec`/`sc vis` ou `fdme rec`/`fdme vis`), qualifier chaque résultat en `victoire`, `defaite` ou `egalite` du point de vue de notre équipe, distinguer visuellement l'équipe du club (`nous`) de l'adversaire (`adversaire`) en plaçant l'équipe recevante à gauche et l'équipe visiteuse à droite, et afficher le nom court propre à chaque équipe lors d'un derby interne au club.

#### Scenario: Résultat d'un match gagné à l'extérieur
- **WHEN** notre équipe `SM-1` joue en visiteur chez `Pornic` avec `sc rec = 24` et `sc vis = 29`
- **THEN** la ligne de résultat affiche `Pornic` à gauche (style `adversaire`), le score `24 - 29` au centre avec le style `victoire`, et `SM-1` à droite (style `nous`)

#### Scenario: Résultat d'un derby opposant deux collectifs du club
- **WHEN** une rencontre de la poule `Z624470051` oppose `LA CHAPELAINE` (`U11M-2`) à `PORTERIE` (`U11M-Porterie`) avec un score renseigné
- **THEN** la ligne de résultat affiche `U11M-2` d'un côté et `U11M-Porterie` de l'autre sans remplacer l'un des deux collectifs par le nom générique du club

#### Scenario: Ignorer les lignes de fichier résultats sans score
- **WHEN** un fichier CSV de type résultat comporte une rencontre non encore jouée dont `sc rec` et `sc vis` (ainsi que `fdme rec` et `fdme vis`) sont vides
- **THEN** cette rencontre n'est pas incluse dans la carte `Les résultats`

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

# Spec Delta

## MODIFIED Requirements

### Requirement: Prévisualisation du kifekoi par week-end
Le module `Planification` SHALL proposer un onglet `Kifekoi`, placé après `Règles du moteur`, avec sélecteur de week-end, qui prévisualise le kifekoi d'après la planification courante (conclus, proposés, forcés) avec le rendu du module `Com Hebdo` et permet d'exporter toutes les semaines futures en un unique PDF imprimable (A4 paysage).

#### Scenario: Sélection d'un week-end
- **WHEN** l'utilisateur choisit un week-end dans le sélecteur de l'onglet `Kifekoi`
- **THEN** les matchs sont regroupés par salle et par jour avec les horaires de la planification

#### Scenario: Match non planifié
- **WHEN** un match n'a ni jour ni horaire
- **THEN** il apparaît dans la zone « Match non défini »

#### Scenario: Export PDF de toutes les semaines futures
- **WHEN** l'utilisateur clique sur `Exporter PDF (semaines futures)` dans l'onglet `Kifekoi`
- **THEN** un unique PDF A4 paysage regroupant chronologiquement toutes les semaines à venir comportant au moins un match (une nouvelle page par semaine) est généré et téléchargé

#### Scenario: Bouton PDF désactivé sans semaine future
- **WHEN** aucune semaine à venir ne comporte de match
- **THEN** le bouton `Exporter PDF (semaines futures)` est désactivé

#### Scenario: Commentaire de journée colonne A affiché dans Kifekoi et le PDF
- **WHEN** une semaine possède un commentaire de journée importé depuis la colonne A du Google Sheet d'import (`18vH-lYEBX54Uu2dZc2Iv6q0n1yfZNN0_OfUCf0Oua88`) ou saisi dans l'éditeur de week-end
- **THEN** ce commentaire est affiché dans l'intitulé de la journée de l'onglet `Kifekoi` et dans le bandeau d'en-tête de la semaine correspondante dans l'export PDF

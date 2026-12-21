# Spec Delta

## ADDED Requirements

### Requirement: Inversion de deux matchs de même horaire
L'utilisateur SHALL pouvoir inverser les créneaux (salle et jour) de deux matchs à domicile placés du même week-end ayant le même horaire de coup d'envoi. Les contraintes MUST être évaluées pour chaque match sur le nouveau créneau ; un match conclu n'est jamais inversable.

#### Scenario: Inversion valide
- **WHEN** deux matchs proposés démarrent à `15h00` dans deux salles différentes et que l'échange respecte les contraintes
- **THEN** chaque match prend la salle et le jour de l'autre et devient une décision forcée commentée `Inversion avec …`

#### Scenario: Inversion bloquée par une contrainte non forçable
- **WHEN** l'échange placerait une équipe Porterie ailleurs qu'à `Jean Jahan`
- **THEN** l'inversion est refusée et aucun des deux matchs n'est modifié

#### Scenario: Contrainte forçable violée
- **WHEN** l'échange viole une contrainte forçable sans commentaire
- **THEN** le système exige un commentaire justificatif avant d'enregistrer l'inversion

# Spec Delta

## ADDED Requirements

### Requirement: Inversion des salles et horaires de deux matchs
L'utilisateur SHALL pouvoir inverser le créneau (salle, jour et horaire de coup d'envoi) de deux matchs à domicile placés du même week-end : chacun prend celui de l'autre. Les contraintes MUST être évaluées pour chaque match sur le nouveau créneau ; un match conclu n'est jamais inversable.

#### Scenario: Inversion valide
- **WHEN** le match A est à `La Coutancière` samedi `15h00`, le match B à `Jean Jahan` dimanche `10h00`, et que l'échange respecte les contraintes
- **THEN** A prend `Jean Jahan` dimanche `10h00`, B prend `La Coutancière` samedi `15h00` et devient une décision forcée commentée `Inversion avec …`

#### Scenario: Modification et inversion depuis la vue kifekoi
- **WHEN** l'utilisateur clique sur une ligne de l'onglet `Kifekoi`
- **THEN** la modale de modification et d'inversion du match s'ouvre et l'aperçu est actualisé après enregistrement

#### Scenario: Suppression d'un forçage
- **WHEN** l'utilisateur décoche la case de forçage d'un match forcé et enregistre
- **THEN** la décision forcée est supprimée et le match est replanifié automatiquement

#### Scenario: Commentaires non exportés vers Google Sheets
- **WHEN** le calendrier est exporté vers l'onglet `Calendrier 26-27`
- **THEN** les commentaires de forçage et d'inversion ne figurent pas dans les notes de cellule

#### Scenario: Inversion bloquée par une contrainte non forçable
- **WHEN** l'échange placerait une équipe Porterie ailleurs qu'à `Jean Jahan`
- **THEN** l'inversion est refusée et aucun des deux matchs n'est modifié

#### Scenario: Contrainte forçable violée
- **WHEN** l'échange viole une contrainte forçable sans commentaire
- **THEN** le système exige un commentaire justificatif avant d'enregistrer l'inversion

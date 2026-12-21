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

#### Scenario: Inversion bloquée par une contrainte non forçable
- **WHEN** l'échange placerait une équipe Porterie ailleurs qu'à `Jean Jahan`
- **THEN** l'inversion est refusée et aucun des deux matchs n'est modifié

#### Scenario: Contrainte forçable violée
- **WHEN** l'échange viole une contrainte forçable sans commentaire
- **THEN** le système exige un commentaire justificatif avant d'enregistrer l'inversion

## MODIFIED Requirements

### Requirement: Replanification par forçage sans collision avec libération préalable
L'utilisateur SHALL pouvoir replanifier manuellement une rencontre non conclue en forçant sa salle, son jour ou son horaire avec un commentaire justificatif obligatoire persisté dans `_Config_Planification` (sans export en note de cellule `Calendrier 26-27`), et supprimer un forçage en décochant l'option. Tout forçage MUST être refusé si le créneau cible est déjà occupé ou indisponible tant qu'il n'a pas été libéré au préalable.

#### Scenario: Refus d'un forçage sur un créneau déjà occupé
- **WHEN** l'utilisateur tente de forcer un match sur un créneau déjà occupé dans la même salle par une proposition par défaut, un match forcé ou un match conclu (même avec un commentaire)
- **THEN** le système bloque l'enregistrement et indique que le créneau doit être libéré au préalable

#### Scenario: Forçage réussi après libération préalable du créneau
- **WHEN** l'utilisateur libère d'abord le créneau occupé via l'action dédiée puis y force un autre match avec un commentaire justificatif
- **THEN** le système enregistre la décision forcée verrouillée et conserve son commentaire dans la configuration

#### Scenario: Refus d'un forçage sans commentaire justificatif
- **WHEN** l'utilisateur force un créneau libre hors contrainte pour un match sans saisir de commentaire
- **THEN** le système bloque l'enregistrement et demande explicitement de commenter la décision

#### Scenario: Enregistrement et export d'un forçage commenté
- **WHEN** l'utilisateur force un match sur un créneau libre le dimanche à `14h00` avec le commentaire `Report accepté par l'adversaire` puis exporte vers Google Sheets
- **THEN** la cellule est verrouillée comme forçage commenté avec indicateur dans l'interface, le commentaire est sauvegardé dans `_Config_Planification`, et aucune note de forçage ou d'inversion n'est écrite sur la cellule de `Calendrier 26-27`

#### Scenario: Suppression d'un forçage
- **WHEN** l'utilisateur décoche la case de forçage d'un match forcé et enregistre
- **THEN** la décision forcée est supprimée et le match est replanifié automatiquement

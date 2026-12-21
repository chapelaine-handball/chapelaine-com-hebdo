# planification/moteur-conclusions Specification

## Purpose

Proposer automatiquement, selon un registre évolutif de contraintes, la salle, le jour et l'horaire des matchs à domicile non conclus, sans jamais déplacer un match déjà conclu, et permettre un forçage commenté sans collision de créneau.

## Requirements

### Requirement: Immuabilité des matchs à domicile déjà conclus
Le moteur de planification SHALL considérer comme verrouillée toute rencontre à domicile disposant déjà d'une conclusion complète (date, horaire et salle définis ou marquée « conclusion envoyée »). Il MUST conserver inchangés sa salle, son jour et son horaire tout en comptabilisant son occupation dans le planning de salle.

#### Scenario: Match déjà conclu bloquant un créneau de salle
- **WHEN** un match à domicile est déjà conclu à `La Coutancière` le samedi à `15h30`
- **THEN** le moteur ne déplace jamais ce match, maintient sa bordure épaisse et interdit qu'une nouvelle proposition chevauche son créneau horaire dans la même salle

#### Scenario: Proposition limitée aux seuls matchs non conclus
- **WHEN** une semaine contient deux matchs à domicile conclus et trois matchs à domicile non conclus
- **THEN** le moteur génère des propositions uniquement pour les trois matchs non conclus

### Requirement: Proposition de planification automatique par défaut au chargement
Au chargement initial du module `Planification` (ainsi qu'après réinitialisation ou import CSV manuel), le système SHALL exécuter automatiquement le moteur de planification afin d'afficher d'emblée une proposition par défaut pour les matchs à domicile non conclus.

#### Scenario: Ouverture initiale avec propositions pré-calculées
- **WHEN** l'utilisateur ouvre l'onglet `Planification` sans configuration locale déjà planifiée
- **THEN** les matchs à domicile non conclus reçoivent automatiquement une proposition de salle, jour et horaire conforme aux contraintes actives

### Requirement: Salles automatiques limitées à La Coutancière et Jean Jahan et exclusivité Porterie
Pour toute proposition automatique, le moteur SHALL utiliser exclusivement `La Coutancière` et `Jean Jahan` (jamais `Olympie` ni `Mazaire`). Les équipes et plateaux propres à Porterie (`U11 Mixte Porterie`, plateaux reçus par Porterie) MUST jouer exclusivement à `Jean Jahan`. Pour les autres collectifs, le moteur SHALL favoriser `La Coutancière` lorsqu'elle est disponible avant de basculer sur `Jean Jahan`.

#### Scenario: Exclusivité de Jean Jahan pour les équipes Porterie
- **WHEN** le moteur planifie un match de `U11 Mixte Porterie` ou un plateau École de hand reçu par Porterie
- **THEN** la salle proposée est obligatoirement `Jean Jahan`, et toute tentative manuelle de déplacer ce match dans une autre salle est refusée

#### Scenario: Aucune proposition automatique sur Olympie ou Mazaire
- **WHEN** le moteur planifie l'ensemble des matchs à domicile non conclus de la saison
- **THEN** aucune proposition automatique n'est affectée à `Olympie` ou `Mazaire`

#### Scenario: Priorité à La Coutancière lorsqu'elle est disponible
- **WHEN** un week-end comporte un créneau libre et conforme à `La Coutancière` pour un collectif hors Porterie pur
- **THEN** le moteur affecte prioritairement ce match à `La Coutancière` plutôt qu'à `Jean Jahan`

### Requirement: Interdiction de planifier automatiquement l'École de hand le samedi après-midi
Le moteur de planification SHALL NOT proposer automatiquement un plateau `École de hand` (`Ecole-F`, `Ecole-M`) le samedi à partir de `12h00`. Seul un forçage manuel commenté sur un créneau libre peut déroger à cette contrainte.

#### Scenario: Placement automatique hors samedi après-midi
- **WHEN** un plateau École de hand non conclu doit être planifié
- **THEN** la proposition n'est jamais placée le samedi après-midi (par exemple le dimanche dès `10h00`)

#### Scenario: Forçage manuel commenté possible sur créneau libre
- **WHEN** l'utilisateur force un plateau École de hand sur un créneau libre du samedi après-midi avec un commentaire justificatif
- **THEN** le forçage est enregistré ; sans commentaire, il est refusé

### Requirement: Équité de répartition des salles partenaires par collectif Alliance
Pour chaque collectif en Alliance, le système SHALL cumuler les matchs à domicile déjà joués ou conclus sur la saison et arbitrer les débordements vers `Jean Jahan` (lorsque `La Coutancière` est saturée) en orientant prioritairement les collectifs les moins reçus à `Jean Jahan` vers cette salle.

#### Scenario: Rééquilibrage d'un collectif ayant déjà joué trois fois à Olympie
- **WHEN** un collectif Alliance compte déjà `3` réceptions à `Olympie` et `0` ou `1` à `La Coutancière` et `Jean Jahan`
- **THEN** le moteur affecte ses prochains matchs à domicile non conclus exclusivement à `La Coutancière` ou `Jean Jahan` sans proposer de nouveau `Olympie`

#### Scenario: Consultation du bilan d'équité des salles
- **WHEN** l'utilisateur affiche le tableau d'équité du module `Planification`
- **THEN** chaque collectif Alliance présente son nombre de réceptions par salle (`La Coutancière`, `Jean Jahan`, `Olympie` en historique) en distinguant le réalisé/conclu et les propositions en attente

### Requirement: Planification horaire sous contraintes de salle et de catégorie
Le moteur de planification SHALL placer chaque match à domicile non conclu dans une salle libre (sans chevauchement selon la durée de créneau de la catégorie), hors indisponibilités ponctuelles de salle (`Volley`, `BAD`), dans les bornes samedi `13h30`–`21h00` (dernier coup d'envoi) ou dimanche `10h00`–`17h00` (hors pause méridienne), et dans les plages horaires et kilométriques configurées en ligne `3`.

#### Scenario: Respect d'une indisponibilité ponctuelle de salle
- **WHEN** la salle `La Coutancière` est marquée indisponible le dimanche de `9h00` à `13h00` pour le `Volley`
- **THEN** aucune proposition dominicale sur cette salle n'est placée avant `13h00`

#### Scenario: Respect de la contrainte kilométrique de la ligne 3
- **WHEN** un match oppose un collectif Sénior à un adversaire situé à plus de `120 km`
- **THEN** le moteur propose uniquement un horaire compatible avec la tranche `> 120 km` configurée pour ce collectif (sauf forçage manuel commenté)

### Requirement: Ordonnancement du plus jeune au plus âgé et regroupement Séniors
Le moteur de planification SHALL remplir prioritairement le samedi avant le dimanche, ordonner les rencontres jeunes du plus jeune au plus âgé (`U11` à `U19`) au sein de chaque demi-journée, et regrouper lorsque possible deux matchs Séniors consécutifs (paire féminine, paire masculine, ou mixte à défaut).

#### Scenario: Enchaînement jeunes par âge croissant le samedi après-midi
- **WHEN** une salle accueille le samedi après-midi un match `U11M-1`, un match `U14M-1` et un match `U17F` non conclus
- **THEN** le moteur les place dans l'ordre chronologique `U11M-1`, puis `U14M-1`, puis `U17F`

#### Scenario: Regroupement de deux matchs Séniors le samedi soir
- **WHEN** deux collectifs Séniors (ex. `SF-1` et `SF-2`, ou `SM-1` et `SM-3`) doivent recevoir le même week-end et que deux créneaux consécutifs sont disponibles le samedi en fin de journée
- **THEN** le moteur les regroupe consécutivement sur la même salle (dernier coup d'envoi au plus tard à `21h00`)

### Requirement: Débordement dominical et demande de confirmation pour 09h00
Le dimanche, le moteur de planification SHALL débuter par défaut à `10h00` sans déborder. Si au moins un match non conclu ne peut pas être placé à partir de `10h00` mais peut l'être en ouvrant à `09h00`, le système MUST demander une confirmation explicite à l'utilisateur avant d'appliquer un créneau à `09h00`.

#### Scenario: Débordement résolu par ouverture à 09h00 après confirmation
- **WHEN** tous les créneaux samedi `13h30`–`21h00` et dimanche `10h00`–`17h00` sont saturés mais qu'un créneau dimanche `09h00` libère le placement
- **THEN** le moteur signale le débordement et affiche une demande de confirmation ; si l'utilisateur accepte, le match est placé dès `09h00` ; s'il refuse, le match reste en anomalie à arbitrer manuellement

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

### Requirement: Architecture évolutive par registre de contraintes
Le moteur de planification SHALL reposer sur un registre déclaratif séparant les contraintes dures des contraintes souples pondérées, afin qu'une règle puisse être ajoutée, désactivée ou repondérée sans modifier l'algorithme de parcours principal.

#### Scenario: Désactivation ou repondération d'une règle souple
- **WHEN** une contrainte souple (ex. regroupement Séniors ou préférence samedi) est désactivée ou change de poids dans le registre de contraintes
- **THEN** le moteur recalcule le classement des propositions selon la nouvelle configuration sans erreur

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

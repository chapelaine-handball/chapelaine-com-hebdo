# Spec Delta

## ADDED Requirements

### Requirement: Vérification de conformité du calendrier avec le Google Sheet d'import
La vue `Calendrier saisonnier` SHALL proposer un bouton **`Vérifier l'export`** lisant la grille visuelle du classeur dédié d'import (`SPREADSHEET_ID_IMPORT_PLANIFICATION`) et comparant chaque cellule à la planification locale sur la **journée**, l'**horaire** et le **lieu**. Il MUST marquer visiblement chaque cellule en écart (bordure rouge, pastille d'alerte, infobulle, détail en modale) et afficher un bandeau de synthèse avec filtre **`Écarts uniquement`**.

#### Scenario: Lancement de la vérification depuis la vue Calendrier saisonnier
- **WHEN** l'utilisateur clique sur `Vérifier l'export` dans `Calendrier saisonnier`
- **THEN** le système lit la grille visuelle (`formattedValue`, couleur de fond, couleur de texte, texte barré) du classeur dédié d'import et affiche un bandeau de synthèse indiquant le nombre de cellules en écart ou la conformité complète

#### Scenario: Alerte sur une cellule ayant un écart de journée, d'horaire ou de lieu
- **WHEN** une cellule ne présente pas la même journée (`samedi`/`dimanche`), le même horaire ou le même lieu (`coutanciere`/`mazaire`, `jahan`, `olympie`, `exterieur`) entre l'application et le Google Sheet
- **THEN** la cellule reçoit un marqueur d'alerte visuel très contrasté (bordure rouge vif et pastille `⚠`), une infobulle détaillant `Appli` vs `Sheet`, et un encadré comparatif dans la modale de détail

#### Scenario: Aucune alerte lorsque la planification concorde
- **WHEN** un match possède la même journée, le même horaire et le même lieu (en considérant `coutanciere` et `mazaire` équivalents côté couleur `#00B050`) dans l'application et dans le Google Sheet
- **THEN** aucun marqueur d'alerte n'est affiché sur cette cellule

#### Scenario: Match présent uniquement dans le Sheet ou uniquement dans l'application
- **WHEN** un match actif existe dans l'application mais est absent ou barré dans le Sheet, ou inversement lorsqu'une cellule non barrée du Sheet contient un match planifié absent côté application
- **THEN** la cellule est marquée en alerte dans la matrice et reste cliquable pour inspecter l'écart

#### Scenario: Mise à jour temps réel et sortie du mode vérification
- **WHEN** l'utilisateur modifie localement une cellule puis ferme le mode via `Fermer vérification`
- **THEN** les alertes sont recalculées immédiatement en mémoire après la modification sans nouvel appel réseau, puis tous les marqueurs et le bandeau disparaissent à la fermeture

#### Scenario: Repli en cas d'erreur réseau ou hors-ligne
- **WHEN** la lecture de l'API Google Sheets échoue ou que l'utilisateur n'est pas authentifié
- **THEN** le système affiche un message d'erreur clair sans modifier ni effacer la planification locale

### Requirement: Onglets Conclusions Laurent et Conclusions Christophe par club porteur
Le module `Planification` SHALL filtrer **`Conclusions Laurent`** sur les matchs à domicile non conclus **portés par La Chapelaine** (toutes salles) et **`Conclusions Christophe`** sur ceux **portés par Porterie** (toutes salles), avec colonne et filtre **`Salle`**, filtres `Semaine`/`Collectif`, statut `Non conclu`, clic modale et une alerte visible sur tout match prévu à **`Olympie`** (à valider avant conclusion).

#### Scenario: Filtrage de Conclusions Laurent sur les équipes portées par La Chapelaine
- **WHEN** l'utilisateur ouvre l'onglet `Conclusions Laurent`
- **THEN** seuls les matchs à domicile non conclus portés par `La Chapelaine` sont affichés (toutes salles confondues : `La Coutancière`, `Jean Jahan`, `Olympie`…), avec la colonne `Salle` et triés chronologiquement

#### Scenario: Filtrage de Conclusions Christophe sur les équipes portées par Porterie
- **WHEN** l'utilisateur ouvre l'onglet `Conclusions Christophe`
- **THEN** seuls les matchs à domicile non conclus portés par `Porterie` sont affichés (toutes salles confondues : `La Coutancière`, `Jean Jahan`, `Olympie`…), avec la colonne `Salle` et triés chronologiquement

#### Scenario: Filtrage par salle sur les onglets de conclusions
- **WHEN** l'utilisateur sélectionne une salle dans le filtre `Salle` d'un onglet de conclusions
- **THEN** seules les rencontres affectées à cette salle sont affichées

#### Scenario: Alerte de validation préalable pour un match prévu à Olympie
- **WHEN** un onglet de conclusions contient au moins un match non conclu prévu à `Olympie`
- **THEN** un bandeau d'alerte s'affiche au-dessus du tableau, chaque ligne concernée porte le badge `⚠ À valider (Olympie)`, la modale rappelle cette obligation et le statut CSV indique `Non conclu (À valider — Olympie)`

## REMOVED Requirements

### Requirement: Onglets Conclusions Laurent et Conclusions Christophe
**Reason**: Remplacé par le filtrage par club porteur (`La Chapelaine` pour Laurent, `Porterie` pour Christophe, toutes salles confondues) avec colonne/filtre `Salle` et alerte de validation préalable sur `Olympie`.
**Migration**: Utiliser l'exigence `Onglets Conclusions Laurent et Conclusions Christophe par club porteur`.

## MODIFIED Requirements

### Requirement: Onglet Conclusions Treillières
Le module `Planification` SHALL proposer **`Conclusions Treillières`** (après `Conclusions Christophe`) listant les matchs à domicile non conclus portés par Treillières (toutes salles) ou en Alliance avec Treillières joués à `Olympie`. Il MUST différencier visuellement ces origines, afficher la colonne/filtre `Salle` et une alerte de validation préalable sur tout match prévu à **`Olympie`**.

#### Scenario: Affichage des matchs portés par Treillières quelle que soit la salle
- **WHEN** l'utilisateur ouvre l'onglet `Conclusions Treillières`
- **THEN** tous les matchs à domicile non conclus portés par Treillières (`SM-2`, `U19M-2` / `6244085`) sont affichés avec la salle effective (`La Coutancière`, `Jean Jahan`, `Olympie` ou `—`) et le badge **`Porté par Treillières`**

#### Scenario: Affichage d'un match en Alliance avec Treillières joué à Olympie
- **WHEN** un match à domicile non conclu d'un collectif de l'Alliance Erdre et Gesvres non porté par Treillières est affecté à la salle `Olympie`
- **THEN** il apparaît dans `Conclusions Treillières` avec la salle `Olympie`, le badge **`Alliance · Olympie`** et l'alerte de validation préalable **`⚠ À valider (Olympie)`**

#### Scenario: Exclusion des matchs conclus et des matchs Alliance hors Olympie
- **WHEN** un match est déjà conclu, reporté, ou appartient à l'Alliance Erdre et Gesvres sans être porté par Treillières ni joué à `Olympie`
- **THEN** il n'apparaît pas dans l'onglet `Conclusions Treillières`

#### Scenario: Légende et filtrage par origine
- **WHEN** l'utilisateur consulte `Conclusions Treillières` puis filtre par `Origine` (`Porté par Treillières` ou `Alliance à Olympie`)
- **THEN** la légende présente les deux badges distinctifs même si une catégorie est vide, et le tableau n'affiche que les rencontres correspondant à l'origine sélectionnée

#### Scenario: Ouverture de la modale au clic sur une ligne
- **WHEN** l'utilisateur clique sur une ligne de `Conclusions Treillières`
- **THEN** la modale de modification ou de forçage du match s'ouvre et le tableau est actualisé après enregistrement

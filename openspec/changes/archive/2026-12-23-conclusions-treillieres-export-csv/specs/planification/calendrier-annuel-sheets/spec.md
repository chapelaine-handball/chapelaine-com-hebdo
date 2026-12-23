# Spec Delta

## ADDED Requirements

### Requirement: Onglet Conclusions Treillières
Le module `Planification` SHALL proposer un sous-onglet **`Conclusions Treillières`** (après `Conclusions Christophe`) listant les matchs à domicile non conclus portés par Treillières (toutes salles) ou en Alliance avec Treillières joués à `Olympie`. Il MUST différencier visuellement ces deux origines (colonne `Origine`, badge, style de ligne, légende) et offrir les filtres `Origine`, `Club porteur`, `Semaine` et `Collectif`.

#### Scenario: Affichage des matchs portés par Treillières quelle que soit la salle
- **WHEN** l'utilisateur ouvre l'onglet `Conclusions Treillières`
- **THEN** tous les matchs à domicile non conclus portés par Treillières (`SM-2`, `U19M-2` / `6244085`) sont affichés avec la salle effective (`La Coutancière`, `Jean Jahan`, `Olympie` ou `—`) et le badge **`Porté par Treillières`**

#### Scenario: Affichage d'un match en Alliance avec Treillières joué à Olympie
- **WHEN** un match à domicile non conclu d'un collectif de l'Alliance Erdre et Gesvres non porté par Treillières est affecté à la salle `Olympie`
- **THEN** il apparaît dans `Conclusions Treillières` avec la salle `Olympie` et le badge **`Alliance · Olympie`**, visuellement distinct des matchs portés par Treillières

#### Scenario: Exclusion des matchs conclus et des matchs Alliance hors Olympie
- **WHEN** un match est déjà conclu, reporté, ou appartient à l'Alliance Erdre et Gesvres sans être porté par Treillières ni joué à `Olympie`
- **THEN** il n'apparaît pas dans l'onglet `Conclusions Treillières`

#### Scenario: Légende et filtrage par origine
- **WHEN** l'utilisateur consulte `Conclusions Treillières` puis filtre par `Origine` (`Porté par Treillières` ou `Alliance à Olympie`)
- **THEN** la légende présente les deux badges distinctifs même si une catégorie est vide, et le tableau n'affiche que les rencontres correspondant à l'origine sélectionnée

#### Scenario: Ouverture de la modale au clic sur une ligne
- **WHEN** l'utilisateur clique sur une ligne de `Conclusions Treillières`
- **THEN** la modale de modification ou de forçage du match s'ouvre et le tableau est actualisé après enregistrement

### Requirement: Export CSV des onglets de conclusions
Chaque onglet de conclusions (`Conclusions Laurent`, `Conclusions Christophe`, `Conclusions Treillières`) SHALL proposer un bouton **`Exporter CSV`** générant côté client un fichier CSV UTF-8 avec BOM et séparateur point-virgule `;`, contenant uniquement les rencontres actuellement affichées (filtres actifs et ordre chronologique respectés).

#### Scenario: Export CSV depuis Conclusions Laurent ou Conclusions Christophe
- **WHEN** l'utilisateur clique sur `Exporter CSV` dans `Conclusions Laurent` ou `Conclusions Christophe` alors que des rencontres sont affichées
- **THEN** un fichier `conclusions_<laurent|christophe>_<YYYY-MM-DD>.csv` encodé en UTF-8 avec BOM et séparateur `;` est téléchargé avec les colonnes `Semaine;Libellé semaine;Jour;Date;Horaire;Salle;Collectif;Club porteur;Code renc.;Adversaire;Statut` et des dates complètes `JJ/MM/AAAA` (année sur 4 chiffres, ex. `23/01/2027`)

#### Scenario: Export CSV depuis Conclusions Treillières avec colonne Origine
- **WHEN** l'utilisateur applique un filtre (ex. `Origine` ou `Semaine`) puis clique sur `Exporter CSV` dans `Conclusions Treillières`
- **THEN** le fichier `conclusions_treillieres_<YYYY-MM-DD>.csv` est téléchargé et inclut la colonne supplémentaire `Origine`, en ne contenant que les lignes filtrées

#### Scenario: Bouton d'export désactivé lorsque la liste est vide
- **WHEN** aucun match non conclu ne correspond aux filtres actifs d'un onglet de conclusions
- **THEN** le bouton `Exporter CSV` de cet onglet est désactivé

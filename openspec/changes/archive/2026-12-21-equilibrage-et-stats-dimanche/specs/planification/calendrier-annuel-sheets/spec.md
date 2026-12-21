# Spec Delta

## ADDED Requirements

### Requirement: Sous-onglets Équilibrage et Contraintes et statistique des matchs le dimanche
Le module `Planification` SHALL nommer les sous-onglets **`Équilibrage`** et **`Contraintes`** (à la place de `Équité salles Alliance` et `Configuration Ligne 3`). L'onglet **`Équilibrage`** MUST lister toutes les équipes du club et afficher deux colonnes distinctes : **`Dimanche à domicile`** (avec détail réel et proposé/forcé) et **`Dimanche à l'extérieur`** (hors reports).

#### Scenario: Libellés des sous-onglets Équilibrage et Contraintes
- **WHEN** l'utilisateur ouvre le module `Planification`
- **THEN** la barre de sous-onglets affiche `Équilibrage` et `Contraintes` et l'éditeur de la ligne `3` porte le titre `Contraintes par catégorie / collectif (Ligne 3)`

#### Scenario: Affichage du nombre de matchs le dimanche pour chaque équipe
- **WHEN** l'utilisateur consulte l'onglet `Équilibrage`
- **THEN** chacune des 25 équipes (Alliance comme non-Alliance) est listée avec les colonnes `Dimanche à domicile` (détail réel + proposé/forcé) et `Dimanche à l'extérieur` hors reports

### Requirement: Onglets Conclusions Laurent et Conclusions Christophe
Le module `Planification` SHALL proposer deux onglets dédiés au suivi des conclusions : **`Conclusions Laurent`** (tous les matchs à domicile jouant à `La Coutancière` hors équipes portées par Treillières : `SM-2`, `U19M-2` / club `6244085`) et **`Conclusions Christophe`** (tous les matchs à domicile jouant à `Jean Jahan`), avec filtres (statut, semaine, collectif) et clic ouvrant la modale du match.

#### Scenario: Filtrage de l'onglet Conclusions Laurent hors Treillières
- **WHEN** l'utilisateur ouvre l'onglet `Conclusions Laurent`
- **THEN** seuls les matchs à domicile prévus à `La Coutancière` non portés par Treillières (`SM-2` et `U19M-2` exclus) sont affichés, triés chronologiquement

#### Scenario: Affichage de tous les matchs de Jean Jahan dans Conclusions Christophe
- **WHEN** l'utilisateur ouvre l'onglet `Conclusions Christophe`
- **THEN** tous les matchs à domicile prévus à `Jean Jahan` (tous collectifs confondus, y compris `U11M-Porterie` et les matchs Alliance affectés à Jean Jahan) sont affichés, triés chronologiquement

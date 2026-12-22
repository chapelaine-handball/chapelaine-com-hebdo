# Spec Delta

## MODIFIED Requirements

### Requirement: Onglets Conclusions Laurent et Conclusions Christophe
Le module `Planification` SHALL proposer deux onglets listant uniquement les rencontres à domicile **non conclues** : **`Conclusions Laurent`** (`La Coutancière` hors équipes portées par Treillières : `SM-2`, `U19M-2` / `6244085`) et **`Conclusions Christophe`** (`Jean Jahan`), avec statut unique **`Non conclu`**, filtres (`Club porteur`, `Semaine`, `Collectif`) et clic ouvrant la modale du match.

#### Scenario: Filtrage de l'onglet Conclusions Laurent hors Treillières
- **WHEN** l'utilisateur ouvre l'onglet `Conclusions Laurent`
- **THEN** seuls les matchs à domicile non conclus prévus à `La Coutancière` non portés par Treillières (`SM-2` et `U19M-2` exclus) sont affichés, triés chronologiquement

#### Scenario: Affichage de tous les matchs de Jean Jahan dans Conclusions Christophe
- **WHEN** l'utilisateur ouvre l'onglet `Conclusions Christophe`
- **THEN** tous les matchs à domicile non conclus prévus à `Jean Jahan` (tous collectifs confondus, y compris `U11M-Porterie` et les matchs Alliance affectés à Jean Jahan) sont affichés, triés chronologiquement

#### Scenario: Filtrage par club porteur et statut unique Non conclu
- **WHEN** l'utilisateur filtre un onglet de conclusions par `Club porteur` (ex. `Porterie` ou `La Chapelaine`)
- **THEN** seuls les matchs correspondants sont affichés, tous avec le badge unique `Non conclu` (sans distinction `Proposé` / `Forcé`)

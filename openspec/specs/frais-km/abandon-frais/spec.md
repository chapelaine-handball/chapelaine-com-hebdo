# frais-km/abandon-frais Specification

## Purpose

Cette capacité définit le module de gestion des déplacements et de génération des déclarations d'abandon de frais kilométriques des bénévoles (`#module-frais-km`), incluant le pré-chargement des exports CSV GestHand du club, la sélection multi-collectifs, le filtrage exclusif des matchs passés à l'extérieur, le calcul des distances aller-retour depuis l'adresse de départ (La Coutancière par défaut), l'application du barème kilométrique officiel de l'État par type de véhicule et la génération d'un document Word (`.docx`) officiel conforme à l'article 200 du CGI et au `BOI-IR-RICI-250-20`.

## Requirements

### Requirement: Choix du club bénéficiaire entre La Chapelaine Handball et Porterie Handball
Le module `Frais km` SHALL proposer un sélecteur permettant de choisir le club bénéficiaire entre `La Chapelaine Handball` (par défaut) et `Porterie Handball`, sans filtrer les matchs de l'alliance affichés dans la liste.

#### Scenario: Sélection par défaut sur La Chapelaine Handball
- **WHEN** l'utilisateur ouvre le module `Frais km`
- **THEN** `La Chapelaine Handball` est sélectionné par défaut avec La Coutancière comme adresse de départ et `P.A. Dewitte` comme contact d'envoi

#### Scenario: Basculement vers Porterie Handball
- **WHEN** l'utilisateur sélectionne `Porterie Handball` sans avoir personnalisé l'adresse de départ
- **THEN** l'adresse de départ bascule automatiquement vers `Salle Jean Jahan, 509 route de Saint-Joseph de la Porterie, 44300 Nantes`, les distances aller-retour sont recalculées et tous les collectifs restent affichés

#### Scenario: Conservation d'une adresse personnalisée lors du changement de club
- **WHEN** l'utilisateur a saisi une adresse personnalisée puis change de club bénéficiaire
- **THEN** son adresse personnalisée et ses distances calculées sont conservées sans écrasement

### Requirement: Filtrage par année civile fiscale à partir de 2026
Le module `Frais km` SHALL exclure toute rencontre antérieure au 1er janvier 2026. Si une seule année civile (`>= 2026`) est disponible, elle est sélectionnée automatiquement ; si plusieurs années civiles (`>= 2026`) sont disponibles, le système MUST demander à l'utilisateur de choisir l'année civile de l'attestation avant d'afficher ses saisons, collectifs et déplacements.

#### Scenario: Exclusion des matchs antérieurs à 2026 et sélection automatique sur une seule année
- **WHEN** les fichiers CSV contiennent des matchs en `2025` et en `2026` uniquement
- **THEN** les matchs de `2025` sont exclus et l'année civile `2026` est sélectionnée automatiquement sans afficher de sélecteur d'année supplémentaire

#### Scenario: Choix explicite de l'année civile lorsque plusieurs années sont disponibles
- **WHEN** les fichiers CSV contiennent des matchs passés en `2026` et en `2027`
- **THEN** le système affiche un sélecteur d'année civile (`2026`, `2027`) et impose ce choix avant d'afficher les saisons/déplacements correspondants et d'autoriser la génération PDF

### Requirement: Gestion et filtrage multi-saisons des déplacements (septembre à juin)
Le module `Frais km` SHALL rattacher chaque rencontre à une saison sportive de septembre à juin (`N/(N+1)` de septembre à décembre, `(N-1)/N` de janvier à juin), ignorer juillet et août, et proposer des puces multi-saisons cumulables (la plus récente active par défaut) où chaque saison active expose sa propre sélection indépendante de collectifs.

#### Scenario: Rattachement d'un match à sa saison sportive et exclusion de la trêve estivale
- **WHEN** les CSV contiennent des matchs de novembre 2025, mars 2026, juillet 2026 et octobre 2026
- **THEN** les matchs de novembre 2025 et mars 2026 sont rattachés à `2025/2026`, ceux d'octobre 2026 à `2026/2027`, et ceux de juillet 2026 sont ignorés

#### Scenario: Filtrage cumulable par saisons
- **WHEN** le module `Frais km` est initialisé avec les saisons `2025/2026` et `2026/2027`, puis que l'utilisateur active les deux puces de saison
- **THEN** seule `2026/2027` est active par défaut au chargement, puis l'activation conjointe de `2025/2026` affiche les groupes de collectifs des deux saisons

#### Scenario: Sélection de collectifs indépendants par saison
- **WHEN** l'utilisateur active `2025/2026` et `2026/2027`, sélectionne `U12M` pour `2025/2026` et `U14M` pour `2026/2027`
- **THEN** seuls les matchs `U12M` de `2025/2026` et `U14M` de `2026/2027` sont affichés, sans inclure `U14M` de `2025/2026` ni `U12M` de `2026/2027`

### Requirement: Exclusion des tournois et triangulaires dans le module Frais km
Dans le module `Frais km` uniquement, le système SHALL exclure les tournois École de hand, les tournois de détection et les triangulaires (y compris les triangulaires de coupe), tout en conservant les tours de Coupe Pays de la Loire dont le libellé de poule contient le mot « tournoi ».

#### Scenario: Exclusion des tournois de détection, École de hand et triangulaires
- **WHEN** les fichiers CSV contiennent des matchs de `tournois de detection`, d'`ecole de hand` et de `TRIANGULAIRE 4` en coupe
- **THEN** aucun de ces matchs n'apparaît dans les collectifs ni dans le tableau de `Frais km`, sans modifier le comportement de `Com Hebdo`

#### Scenario: Maintien d'un quart de finale de Coupe Pays de la Loire nommé tournoi
- **WHEN** les fichiers CSV contiennent un match dont la compétition est `coupe pays de la loire regionale feminine` et la poule `COUPE PDLL FEM REGION ; 1/4 FINALE TOURNOI 1`
- **THEN** ce match est conservé et affiché dans `Frais km`

### Requirement: Chargement des matchs et sélection multi-collectifs dans l'onglet des déplacements
Dans l'onglet des déplacements (`#module-frais-km`), le système SHALL charger les CSV GestHand par défaut (et permettre l'import manuel), afficher les puces par saison active (jeunes regroupés `U11F`–`U19M`, Séniors séparés `SF-1`…`SM-4`), et afficher dans le tableau le collectif ou la poule (pour les Séniors, la poule ou la coupe plutôt que `SF-1`…`SM-4`), notre équipe et la coupe.

#### Scenario: Chargement automatique des exports du club et affichage des collectifs
- **WHEN** le module `Frais km` est initialisé
- **THEN** le système charge les fichiers `assets/csv/export-0.csv`, `assets/csv/export-1.csv`, `assets/csv/export-2.csv`, `assets/csv/export-3.csv`, `assets/csv/export-4.csv` et `assets/csv/export-5.csv`, puis propose pour chaque saison active de l'année civile sélectionnée ses puces regroupées par catégorie pour les jeunes (`U11F`…`U19M`) et distinctes pour les Séniors (`SF-1`, `SF-2`, `SM-1` à `SM-4`), triées par âge croissant

#### Scenario: Sélection d'un ou plusieurs collectifs
- **WHEN** l'utilisateur clique sur une ou plusieurs puces au sein d'une ou plusieurs saisons actives (par exemple `U12M` en `2025/2026` et `U14M` en `2026/2027`)
- **THEN** la liste des déplacements affichée est filtrée pour ne présenter que les matchs correspondant aux couples `(saison, collectif)` sélectionnés dans l'année civile active

#### Scenario: Identification du collectif jouant chaque match dans le tableau
- **WHEN** l'utilisateur sélectionne la puce `U15F` ou une puce Sénior (ex. `SF-1`, `SM-2`)
- **THEN** chaque déplacement affiche dans la colonne « Collectif » le collectif/poule (`U15F D1`, `U15F-1` pour les jeunes ; la poule telle que `HONFPL; POULE B` ou `1DTM - POULE BASSE B` ou le tour de coupe plutôt que `SF-1`/`SM-2` pour les Séniors) accompagné du nom court de notre équipe (`La Chapelaine`, `Porterie`, `HBC Gesvres`…)

### Requirement: Filtrage exclusif des matchs à l'extérieur et dans le passé avec sélection des participations
Le système SHALL afficher uniquement les rencontres jouées à l'extérieur (`estDomicile === false`) et dont la date est strictement antérieure à la date du jour, et permettre à l'utilisateur de cocher les rencontres auxquelles il a participé.

#### Scenario: Exclusion des matchs à domicile et des matchs futurs
- **WHEN** les fichiers CSV contiennent des matchs à domicile, des matchs à venir et des matchs passés à l'extérieur pour le collectif sélectionné
- **THEN** seuls les matchs à l'extérieur dont la date est dans le passé sont affichés dans le tableau de sélection

#### Scenario: Sélection des déplacements effectués
- **WHEN** l'utilisateur coche ou décoche un ou plusieurs matchs passés à l'extérieur dans la liste
- **THEN** le total des kilomètres aller-retour et le montant total de l'abandon de frais sont recalculés immédiatement à partir des seuls matchs cochés

### Requirement: Saisie de l'adresse de départ avec La Coutancière par défaut et calcul des distances aller-retour
Le système SHALL pré-remplir l'adresse de départ avec le gymnase du club choisi (`La Coutancière` pour La Chapelaine Handball par défaut, `Salle Jean Jahan` pour Porterie Handball), calculer automatiquement les distances aller-retour vers chaque match à l'extérieur, et permettre à l'utilisateur de modifier l'adresse ou la distance d'un trajet.

#### Scenario: Adresse par défaut à La Coutancière
- **WHEN** l'utilisateur accède au formulaire des déplacements avec `La Chapelaine Handball` sélectionné sans avoir modifié l'adresse
- **THEN** le champ d'adresse de départ contient `La Coutancière, Allée des Favrières, 44240 La Chapelle-sur-Erdre` et les distances aller-retour sont calculées depuis ce point de départ

#### Scenario: Adresse par défaut à la Salle Jean Jahan pour Porterie Handball
- **WHEN** l'utilisateur sélectionne `Porterie Handball` sans avoir personnalisé l'adresse
- **THEN** le champ d'adresse de départ contient `Salle Jean Jahan, 509 route de Saint-Joseph de la Porterie, 44300 Nantes` et les distances aller-retour sont recalculées depuis ce point de départ

#### Scenario: Modification de l'adresse de départ ou d'une distance kilométrique
- **WHEN** l'utilisateur saisit sa propre adresse et lance le recalcul, ou modifie directement le nombre de kilomètres aller-retour d'un match
- **THEN** les distances aller-retour et le montant total selon le barème de l'État sont mis à jour en conséquence

### Requirement: Calcul du montant selon le type de véhicule et le barème kilométrique officiel de l'État
Le système SHALL permettre à l'utilisateur de choisir le type et la puissance fiscale de son véhicule (Voiture `3 CV et moins` à `7 CV et plus`, Moto `1-2 CV`, `3-5 CV`, `> 5 CV`, Cyclomoteur `≤ 50 cm³`, avec option véhicule 100 % électrique `+20 %`) et calculer le montant de l'abandon de frais selon le barème kilométrique officiel en vigueur de l'administration fiscale.

#### Scenario: Application du barème officiel voiture thermique et majoration électrique
- **WHEN** l'utilisateur sélectionne un total de déplacements de `200 km` avec une voiture `5 CV` thermique, puis coche l'option `Véhicule 100 % électrique (+20 %)`
- **THEN** le montant calculé passe de `127,20 €` ($200 \times 0,636\text{ €}$) à `152,64 €` ($200 \times 0,636 \times 1,20\text{ €}$)

### Requirement: Génération du document PDF officiel d'abandon de frais conforme à l'article 200 du CGI
Une fois le nom, le prénom, l'immatriculation, l'adresse et les matchs cochés renseignés, le système SHALL générer un document PDF (`.pdf`) sobre en tons gris adapté au club sélectionné (visuels et mentions de `La Chapelaine Handball` ou logo `assets/img/logo-porterie-handball.png` et mentions de `Porterie Handball` à Nantes), conforme à l'article 200 du CGI et au `BOI-IR-RICI-250-20`.

#### Scenario: Téléchargement du document PDF d'abandon de frais
- **WHEN** l'utilisateur a renseigné ses nom, prénom, immatriculation, adresse, conservé `La Chapelaine Handball`, sélectionné des déplacements sur une année civile (ex. `2026`, couvrant `2025/2026` et `2026/2027`) et cliqué sur le bouton de génération PDF
- **THEN** un fichier `.pdf` sobre en tons gris avec l'en-tête et le pied de page officiels de `La Chapelaine Handball` est téléchargé, contenant les saisons et l'année civile, l'identité du bénévole, le véhicule, le détail des trajets, les montants, la mention BOI-IR-RICI-250-20 (`La Chapelaine Handball`, `La Chapelle-sur-Erdre`) et les cadres de signature

#### Scenario: Téléchargement du document PDF pour Porterie Handball
- **WHEN** l'utilisateur sélectionne `Porterie Handball`, coche au moins un déplacement, complète ses informations et clique sur le bouton de génération PDF
- **THEN** un fichier `.pdf` sobre en tons gris est téléchargé avec le logo de `Porterie Handball`, la mention de l'association `Porterie Handball` dans l'attestation et le cadre club, et `Fait à Nantes`, sans l'en-tête ni le pied de page de La Chapelaine

### Requirement: Alerte d'envoi obligatoire au club et clause de non-responsabilité fiscale
Le module `Frais km` SHALL afficher un bandeau d'alerte très visible dans l'interface adapté au club choisi (contacter `P.A. Dewitte` pour La Chapelaine Handball ou `Grégoire Decamp` pour Porterie Handball, par mail ou message, avec le document signé et le scan de la carte grise) et mentionnant la non-responsabilité fiscale du club sélectionné.

#### Scenario: Affichage du bandeau d'alerte dans l'interface
- **WHEN** l'utilisateur consulte l'onglet `Frais km` avec `La Chapelaine Handball` sélectionné
- **THEN** le bandeau d'alerte bien visible indique explicitement que le document signé et le scan de la carte grise doivent être transmis à `P.A. Dewitte` (mail ou message) et que `La Chapelaine Handball` ne prend aucune responsabilité en cas de mauvais usage fiscal, sans encombrer le PDF généré

#### Scenario: Adaptation du bandeau d'alerte pour Porterie Handball
- **WHEN** l'utilisateur sélectionne `Porterie Handball` dans le module `Frais km`
- **THEN** le bandeau d'alerte se met à jour pour indiquer de transmettre le document signé et le scan de la carte grise à `Grégoire Decamp` (mail ou message) et que `Porterie Handball` ne prend aucune responsabilité en cas de mauvais usage fiscal

### Requirement: Synchronisation de l'import CSV et dédoublonnage des rencontres
Le module `Frais km` SHALL fusionner les lots CSV chargés par défaut ou importés manuellement (y compris depuis la zone d'import de l'onglet `Com Hebdo`) et dédoublonner les rencontres par `code renc`.

#### Scenario: Import de fichiers CSV depuis l'onglet Com Hebdo
- **WHEN** l'utilisateur sélectionne de nouveaux fichiers CSV via le sélecteur de fichiers de l'onglet `Com Hebdo`
- **THEN** la liste des déplacements passés à l'extérieur, les puces de saisons et les puces de collectifs de l'onglet `Frais km` sont automatiquement mises à jour avec ces fichiers

### Requirement: Résolution géographique hybride et calcul routier déterministe hors-ligne
Pour chaque déplacement à l'extérieur, le système SHALL résoudre la commune, la salle et les coordonnées GPS du club recevant en croisant les CSV Programme (`code renc` puis `Num rec`) avec le référentiel embarqué `CLUBS_GEO_PAR_NUM`, calculer la distance routière aller-retour via la distance de Haversine majorée du coefficient routier `1,28` et doublée (minimum `4 km` A/R), et assurer un repli hors-ligne sur La Coutancière si `api-adresse.data.gouv.fr` est injoignable.

#### Scenario: Enrichissement d'un match issu d'un CSV Résultats grâce au référentiel embarqué
- **WHEN** un match passé à l'extérieur provient d'un fichier CSV de résultats dépourvu de colonnes `Ville` et `nom salle`, mais dont le numéro de club recevant `Num rec` figure dans `CLUBS_GEO_PAR_NUM`
- **THEN** le système affiche la commune et la salle du référentiel au format `<Ville> (<Salle>)` et calcule automatiquement la distance aller-retour depuis les coordonnées GPS embarquées

#### Scenario: Indisponibilité réseau lors du géocodage d'une adresse personnalisée
- **WHEN** l'utilisateur clique sur `Recalculer les km` alors que l'API `api-adresse.data.gouv.fr` est hors-ligne ou renvoie une erreur
- **THEN** le système conserve un fonctionnement sans erreur en se repliant sur les coordonnées de La Coutancière

### Requirement: Application des trois tranches annuelles du barème fiscal et estimation de la réduction d'impôt de 66 %
Lors du calcul du montant total de l'abandon de frais sur la distance totale annuelle $d$ des déplacements cochés, le système SHALL sélectionner automatiquement laquelle des trois tranches réglementaires du barème fiscal s'applique selon les seuils du véhicule (`5 000 km` et `20 000 km` pour les voitures ; `3 000 km` et `6 000 km` pour les deux-roues) et afficher en temps réel la réduction d'impôt sur le revenu estimée à `66 %` du montant de l'abandon (article 200 du CGI).

#### Scenario: Affichage de la réduction d'impôt estimée à 66 %
- **WHEN** le montant total de l'abandon de frais évalué au barème officiel s'élève à `127,20 €`
- **THEN** le récapitulatif affiche un abandon de frais de `127,20 €` et une réduction d'impôt estimée (66 %) de `83,95 €`, tous deux repris dans le document PDF généré

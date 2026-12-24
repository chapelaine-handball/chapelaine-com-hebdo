# planification/calendrier-annuel-sheets Specification

## Purpose

Afficher le calendrier annuel des matchs fidèle au code visuel de calendrier 26_27.xlsx, avec ligne 3 et week-ends spéciaux configurables, et le synchroniser avec le Google Sheets du kifekoi, avec prévisualisation du kifekoi par week-end.

## Requirements

### Requirement: Chargement exclusif par défaut des exports GestHand génériques
Au chargement du module `Planification`, le système SHALL pré-charger uniquement les six fichiers `assets/csv/export-0.csv` à `assets/csv/export-5.csv`, en fusionnant les fichiers `resultat` et `programme` dédoublonnés par `code renc`, tout en permettant un import manuel complémentaire de CSV GestHand.

#### Scenario: Initialisation du module avec le jeu de données par défaut
- **WHEN** l'utilisateur ouvre l'onglet `Planification` pour la première fois sans import manuel
- **THEN** le système charge exclusivement `assets/csv/export-0.csv` à `assets/csv/export-5.csv`, sans charger les autres exports présents dans `assets/csv/`

#### Scenario: Dédoublonnage des rencontres entre exports de clubs partenaires
- **WHEN** un même `code renc` apparaît dans les exports de La Chapelaine, Porterie et HBC Gesvres (ex. derby ou triangulaire)
- **THEN** la rencontre n'est intégrée qu'une seule fois dans la matrice de planification

### Requirement: Affichage matriciel saisonnier conforme au calendrier de référence
Le module `Planification` SHALL afficher une matrice de septembre à juin reproduisant le calendrier de référence : colonne `A` des week-ends (date du jour, vacances scolaires, indisponibilités de salle), ligne `1` des divisions, ligne `2` des collectifs avec leur couleur d'alliance, ligne `3` des contraintes par catégorie et légende complète en pied de tableau.

#### Scenario: Consultation d'un week-end de la saison 2026-2027
- **WHEN** les données par défaut sont chargées dans le module `Planification`
- **THEN** la matrice présente une ligne par week-end de septembre à juin et une colonne par collectif (de `SENIORS F1` à `Ecole M`), avec les en-têtes `Division`, `Collectif / Alliance` et `Contraintes catégorie` figés à la lecture

#### Scenario: Affichage de la date du jour et des indisponibilités de salle
- **WHEN** un week-end comporte une indisponibilité ponctuelle de salle (ex. `Volley: 15/11 9h à 13h` ou `BAD: 18/10 13h à 17h`)
- **THEN** la cellule de colonne `A` affiche un indicateur visuel et restitue le détail du créneau bloqué au survol et dans l'éditeur du week-end

### Requirement: Configuration éditable de la ligne 3 par catégorie et collectif
Le système SHALL fournir un éditeur permettant de modifier facilement les contraintes de la ligne `3` pour chaque catégorie ou collectif : taille de ballon, format de match, durée totale d'occupation salle, plages horaires samedi et dimanche, contraintes horaires par tranche de distance kilométrique (`<= 50 km`, `50–120 km`, `> 120 km`) et salles partenaires autorisées.

#### Scenario: Modification d'une contrainte horaire ou de durée pour une catégorie
- **WHEN** l'utilisateur modifie la durée d'occupation salle ou la plage horaire du samedi d'une catégorie (ex. `U16M-1`) et enregistre
- **THEN** la ligne `3` de la matrice est immédiatement mise à jour et le moteur de planification applique la nouvelle contrainte lors du prochain calcul

#### Scenario: Édition des tranches de distance kilométrique
- **WHEN** l'utilisateur ajuste la plage horaire du dimanche pour les adversaires à plus de `120 km` sur un collectif Sénior
- **THEN** les propositions de créneau générées pour les adversaires concernés respectent la nouvelle borne enregistrée

### Requirement: Configuration des week-ends spéciaux déclinable par catégorie
Le système SHALL permettre de configurer le statut de chaque week-end (`Vacances`, `Coupe`, `Report/Relâche R`, `C/R`, `C*/R`, `Finale`) au niveau global ainsi que des surcharges par catégorie ou collectif afin de gérer les week-ends mixtes (comme les journées de coupe ou de report partiel).

#### Scenario: Week-end de coupe et report mixte par catégorie
- **WHEN** un week-end est défini en `C/R` avec le statut `Coupe` pour les Séniors, `U19M-2`, `U17F`, `U16M-1`, `U15F-2` et `U14M-1` et `Relâche/Report` pour les autres collectifs
- **THEN** la matrice reflète chaque statut par colonne, sans considérer les collectifs en coupe ou en report comme des trous de championnat à combler

#### Scenario: Vacances scolaires avec match exceptionnel maintenu
- **WHEN** un week-end est marqué `Vacances` (fond `#FBD4B4` en colonne `A`) et qu'un collectif possède une rencontre programmée ce week-end-là
- **THEN** la colonne `A` conserve le fond vacances `#FBD4B4` et la rencontre du collectif concerné reste affichée et planifiable

### Requirement: Application stricte du code visuel de la ligne 48
La matrice web et l'onglet Google Sheets généré SHALL reproduire la légende visuelle de la ligne `48` (fonds par lieu de match, vacances scolaires, bordure noire épaisse sur les conclusions envoyées, préfixe `[V]` pour les maillots verts, texte rouge et `d ` le dimanche, bleu `#548DD4` en coupe et texte barré en cas de report).

#### Scenario: Couleurs de fond par lieu de rencontre et vacances scolaires
- **WHEN** la matrice affiche des matchs à l'extérieur, à domicile d'une équipe propre Chapelaine, à domicile d'une équipe Alliance (`La Chapelle`, `Porterie`, `Treillières`) et une semaine de vacances
- **THEN** les cellules reçoivent respectivement `#D8D8D8` (extérieur), fond blanc (équipe propre Chapelaine), `#00B050` (Alliance La Chapelle), `#8DB3E2` ou `#4F81BD` pour `U11 Mixte Porterie` (Alliance Porterie), `#B2A1C7` (Alliance Treillières) et `#FBD4B4` (vacances en colonne `A`)

#### Scenario: Distinction entre match conclu et proposition en attente
- **WHEN** un match à domicile est déjà conclu et qu'un autre match à domicile fait l'objet d'une simple proposition non envoyée
- **THEN** le match conclu affiche une bordure noire épaisse (`thick`) tandis que la proposition conserve une bordure fine avec un indicateur d'état en attente

#### Scenario: Match à domicile de l'Alliance joué à La Chapelle face à un adversaire en maillot vert
- **WHEN** une équipe de l'Alliance reçoit à La Coutancière un adversaire dont la couleur de maillot visiteur contient `Vert`
- **THEN** la cellule affiche le fond `#00B050` et préfixe le libellé par `[V]`

#### Scenario: Rencontre programmée le dimanche ou en compétition de coupe
- **WHEN** une rencontre est placée le dimanche ou relève d'une compétition de coupe
- **THEN** le libellé du dimanche est en rouge (`#FF0000`) préfixé par `d `, et le libellé de coupe utilise la couleur bleue `#548DD4`

### Requirement: Synchronisation bidirectionnelle avec Google Sheets et repli hors-ligne
Le système SHALL synchroniser en lecture et en écriture le calendrier visuel (`Calendrier 26-27`) ainsi que l'état complet (configuration ligne `3`, week-ends spéciaux, indisponibilités de salle, historique des salles, propositions, forçages et commentaires) dans un onglet technique `_Config_Planification` du même classeur Google Sheets que le *kifekoi*, avec repli hors-ligne via `localStorage` et export/import JSON.

#### Scenario: Export du calendrier visuel et de la configuration vers Google Sheets
- **WHEN** l'utilisateur clique sur `Exporter vers Google Sheets` dans le module `Planification`
- **THEN** le système crée ou met à jour l'onglet `Calendrier 26-27` avec valeurs, couleurs, bordures épaisses/fines et notes de cellules dans le classeur partagé, et sauvegarde l'état structuré dans `_Config_Planification`

#### Scenario: Rechargement bidirectionnel depuis Google Sheets
- **WHEN** l'utilisateur clique sur `Charger depuis Google Sheets` depuis un autre poste
- **THEN** le système lit `_Config_Planification` et restaure la configuration de la ligne `3`, les week-ends spéciaux, les indisponibilités, les propositions, les forçages et leurs commentaires

#### Scenario: Fonctionnement hors-ligne sans connexion Google
- **WHEN** l'API Google Sheets est indisponible ou que l'utilisateur n'est pas authentifié
- **THEN** les modifications restent sauvegardées automatiquement dans `localStorage` et peuvent être transférées via `Exporter JSON` et `Importer JSON` sans erreur bloquante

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

### Requirement: Sous-onglets Équilibrage et Contraintes et statistique des matchs le dimanche
Le module `Planification` SHALL nommer les sous-onglets **`Équilibrage`** et **`Contraintes`** (à la place de `Équité salles Alliance` et `Configuration Ligne 3`). L'onglet **`Équilibrage`** MUST lister toutes les équipes du club et afficher deux colonnes distinctes : **`Dimanche à domicile`** (avec détail réel et proposé/forcé) et **`Dimanche à l'extérieur`** (hors reports).

#### Scenario: Libellés des sous-onglets Équilibrage et Contraintes
- **WHEN** l'utilisateur ouvre le module `Planification`
- **THEN** la barre de sous-onglets affiche `Équilibrage` et `Contraintes` et l'éditeur de la ligne `3` porte le titre `Contraintes par catégorie / collectif (Ligne 3)`

#### Scenario: Affichage du nombre de matchs le dimanche pour chaque équipe
- **WHEN** l'utilisateur consulte l'onglet `Équilibrage`
- **THEN** chacune des 25 équipes (Alliance comme non-Alliance) est listée avec les colonnes `Dimanche à domicile` (détail réel + proposé/forcé) et `Dimanche à l'extérieur` hors reports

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

### Requirement: Navigation regroupée en 5 vues principales et barre d'actions épurée dans Planification
Le module `Planification` SHALL regrouper ses écrans en **5 vues principales** (`Calendrier`, `Équilibrage`, `Conclusions`, `Kifekoi`, `Paramètres`). `Conclusions` regroupe les 3 vues (`Laurent · Chapelaine`, `Christophe · Porterie`, `Treillières · Olympie`) avec compteurs ; `Paramètres` regroupe `Contraintes`, `Week-ends & Salles` et `Règles du moteur`. La barre d'actions place les outils secondaires dans un menu `Outils & données` et replie la légende ligne `48` par défaut.

#### Scenario: Consultation des 3 vues de conclusions via le sélecteur segmenté
- **WHEN** l'utilisateur ouvre l'onglet `Conclusions` puis bascule entre `Laurent · Chapelaine`, `Christophe · Porterie` et `Treillières · Olympie`
- **THEN** chaque bouton affiche le compteur de matchs non conclus correspondant et affiche le tableau associé sans quitter la vue `Conclusions`

#### Scenario: Raccourcis de la matrice vers les sous-onglets de Paramètres
- **WHEN** l'utilisateur clique sur une cellule de ligne `3` ou sur un en-tête de semaine dans la matrice `Calendrier`
- **THEN** l'application active la vue `Paramètres` en ouvrant respectivement le sous-onglet `Contraintes` ou `Week-ends & Salles`

#### Scenario: Accès aux actions secondaires et à la légende repliable
- **WHEN** l'utilisateur ouvre le menu `Outils & données` ou déplie le bloc `Légende calendrier (ligne 48)` dans `Calendrier`
- **THEN** les actions secondaires (`Effacer propositions auto`, `Importer CSV`, `Export JSON`, `Import JSON`, `Réinitialiser`) et la légende complète deviennent accessibles sans encombrer la vue par défaut

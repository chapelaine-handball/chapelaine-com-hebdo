# Design

## Context

Super Chapelaine est une SPA 100 % côté client (JavaScript Vanilla ES Modules, HTML5, CSS natif, sans backend ni bundler). Les modules existants partagent déjà des briques directement réutilisables :
- `js/com-hebdo/csv-parser.js` : parsing UTF-8 `;` et détection `programme` / `resultat`.
- `js/com-hebdo/data-cleaner.js` : détection domicile/extérieur, nettoyage des noms d'équipes, détection de salle.
- `js/com-hebdo/competitions.js` : résolution des poules de championnat et des coupes (à enrichir avec les codes Phase 2 et l'École de hand présents dans `assets/csv/2026-12-21_export-*.csv`).
- `js/com-hebdo/google-config.js` et `js/com-hebdo/google-sheets.js` : authentification OAuth2 Google Identity Services et accès au classeur partagé `1b6PG45nRn--kJv-ARBqHDBx7xSumNWMuzcWZIkqshp4`.
- `js/frais-km/distances-clubs.js` : référentiel `CLUBS_GEO_PAR_NUM` et calcul de distance routière (`calculerDistanceRoutiereArKm` / `resoudreDestinationMatch`) pour évaluer les tranches kilométriques (`<= 50 km`, `50–120 km`, `> 120 km`).

L'analyse XML de `/mnt/c/Users/padew/Downloads/calendrier 26_27.xlsx` a mis en évidence la structure exacte attendue (colonnes `A` à `Z`, lignes d'en-tête `1` à `3`, lignes de week-ends `4` à `45`, légende lignes `47`–`48`) ainsi que ses limites : les CSV de résultats GestHand (`2026-12-21_export-0/2/4.csv`) ne contiennent pas la colonne `nom salle`, contrairement aux CSV programmes (`2026-12-21_export-1/3/5.csv`). Voir `proposal.md` pour la motivation et le périmètre fonctionnel.

## Goals / Non-Goals

**Goals:**
- Reproduire fidèlement la matrice annuelle et le code visuel des lignes `47`–`48` dans l'application web et dans un onglet `Calendrier 26-27` du classeur Google Sheets partagé.
- Proposer automatiquement des conclusions fiables (salle, jour, horaire) pour les seuls matchs à domicile non conclus, en garantissant l'équité des salles Alliance et l'ordre chronologique jeunes → doublé Séniors.
- Rendre toute la configuration (ligne `3`, week-ends spéciaux par catégorie, indisponibilités de salle, historique des salles Phase 1, poids des règles) facilement éditable et synchronisable en bidirectionnel via Google Sheets.
- Assurer une architecture évolutive permettant d'ajouter ou d'ajuster des contraintes métier au fil des tests réels.

**Non-Goals:**
- Ne jamais modifier ni déplacer un match déjà conclu (bordure épaisse / date + horaire + salle renseignés dans GestHand).
- Ne pas introduire de backend, de base de données externe, de bundler ni de dépendance `npm`.
- Ne pas modifier le comportement fonctionnel de `Com Hebdo` (kifekoi, visuels PNG), `Attestations` ou `Frais km`.
- Ne pas automatiser la saisie dans l'interface GestHand (la conclusion finale reste effectuée par le bénévole sur GestHand à partir des propositions exportées).

## Decisions

### 1. Découpage modulaire dans `js/planification/`

```text
js/planification/
├── planification-app.js      ← Contrôleur UI de #module-planification (orchestration, modales, éditeurs)
├── config-defaut.js          ← Schéma initial 2026/2027 (colonnes B..Z, ligne 3, vacances, coupes/reports, salles Phase 1)
├── modele-calendrier.js      ← Agrégation CSV, détection conclu / à planifier / [V] / km, compteurs d'équité salles
├── regles-contraintes.js     ← Registre déclaratif de contraintes dures et souples pondérées (évolutif)
├── moteur-planification.js   ← Solveur déterministe semaine par semaine + détection débordement 09h00 dimanche
├── rendu-calendrier.js       ← Rendu DOM de la matrice fidèle aux lignes 1–3 et 47–48 + légende interactive
└── sheets-planification.js   ← Sync bidirectionnelle Google Sheets (Calendrier 26-27 + _Config_Planification) + repli localStorage/JSON
```

*Alternative écartée* : regrouper la logique dans `js/com-hebdo/` — le module `Planification` possède son propre cycle de vie saisonnier, son solveur et ses éditeurs de configuration, il doit donc rester découplé dans `js/planification/`.

### 2. Jeu de données par défaut exclusif et agrégation Phase 1 / Phase 2

- `config-defaut.js` liste explicitement les 6 fichiers demandés par l'utilisateur :
  - `assets/csv/2026-12-21_export-0.csv`, `export-2.csv`, `export-4.csv` (résultats)
  - `assets/csv/2026-12-21_export-1.csv`, `export-3.csv`, `export-5.csv` (programmes)
- Aucun autre fichier de `assets/csv/` n'est chargé automatiquement.
- Les rencontres sont dédoublonnées par `code renc` en donnant priorité aux données de `programme` lorsqu'elles complètent `resultat` (notamment `nom salle`, `club hote`, `Coul. Vis`).
- **Détection de l'état d'un match à domicile** :
  - `conclu` : rencontre passée issue des résultats OU rencontre programme ayant `le`, `horaire` et `nom salle` renseignés (hors libellés `inconnu` / `à définir`). Un match `conclu` est **verrouillé** (bordure noire épaisse).
  - `aPlanifier` : rencontre à domicile (`isMatchDom`) non conclue.
  - `force` : proposition validée/forcée manuellement par l'utilisateur avec un commentaire obligatoire.
- **Détection du maillot vert `[V]`** : inspection de `Coul. Vis` (insensible à la casse) sur la présence de `vert` pour préfixer le libellé d'un match à domicile par `[V]`.
- **Calcul de la distance simple (km)** : appel de `resoudreDestinationMatch` et `calculerDistanceRoutiereArKm` depuis `js/frais-km/distances-clubs.js` (à partir de `COORD_COUTANCIERE`), divisé par `2` pour comparer aux seuils simples `<= 50 km`, `50–120 km` et `> 120 km` de la ligne `3`.

### 3. Initialisation de l'historique des salles Phase 1 (équité Alliance)

- Comme les fichiers CSV `resultat` GestHand n'exportent pas le nom de salle, `config-defaut.js` embarque un dictionnaire éditable `HISTORIQUE_SALLES_PHASE1` initialisé d'après les attributions constatées dans `calendrier 26_27.xlsx` (par exemple : `19 M1` → 4 matches à `olympie` et 1 à `coutanciere`, `SF-1` → 3 `coutanciere` et 4 `jahan`, `15 F1` → 1 `coutanciere` et 4 `jahan`, `16 M2` → 1 `coutanciere` et 4 `jahan`, `13 F1` → 4 `coutanciere` et 1 `jahan`, etc.).
- Chaque match `conclu` de `programme` (Phase 2) est automatiquement ajouté à ce cumul.
- Le tableau d'équité dans l'interface affiche et permet de corriger manuellement ces compteurs si besoin ; toute modification est persistée dans `_Config_Planification`.

### 4. Registre déclaratif de contraintes évolutif (`regles-contraintes.js`)

Chaque contrainte est un objet `{ id, libelle, type: 'dure' | 'souple', active, poids, evaluer(candidat, contexte) }` :
- **Contraintes dures (`type: 'dure'`)** :
  1. `match_conclu_immuable` *(non forçable)* : interdit le déplacement d'un match déjà conclu.
  2. `equipe_porterie_jahan_uniquement` *(non forçable)* : impose exclusivement `Jean Jahan` aux équipes et plateaux propres à Porterie (`U11 Mixte Porterie`, plateaux reçus par Porterie).
  3. `non_chevauchement_salle` *(non forçable)* : vérifie qu'aucun autre match (`conclu`, `force` ou **proposition par défaut `propose`**) n'occupe la même salle sur `[debut, debut + dureeCreneauMin]`. Tout créneau déjà pris doit être libéré avant un forçage.
  3b. `ecole_hand_hors_samedi_apres_midi` *(forçable manuellement, `type: 'dure'`)* : interdit au solveur de placer `Ecole-F` / `Ecole-M` le samedi à partir de `12h00`.
  4. `indisponibilite_salle` *(non forçable)* : exclut les créneaux bloqués sur la colonne `A` (`Volley`, `BAD`…).
  5. `salle_autorisee_collectif` *(forçable manuellement)* : restreint le solveur automatique aux seules salles autorisées (`coutanciere` et `jahan`, jamais `olympie` ni `mazaire` automatiquement).
  6. `bornes_ouverture_salle` *(forçable manuellement)* : samedi `13h30` à `21h00` (dernier coup d'envoi), dimanche `10h00` (ou `09h00` uniquement si `autoriser9hDimanche === true`) à `17h00`, avec coupure méridienne configurable (`11h30`–`13h00` par défaut).
  7. `plage_categorie_distance` *(forçable manuellement)* : respecte les plages horaires Samedi/Dimanche de la ligne `3` et les tranches `<= 50 km`, `50–120 km`, `> 120 km`.
- **Contraintes souples pondérées (`type: 'souple'`)** :
  1. `preference_coutanciere` *(poids très élevé : `850`)* : favorise systématiquement `La Coutancière` dès qu'un créneau valide y est disponible pour les collectifs hors Porterie pur.
  2. `regroupement_seniors` *(poids : `260`)* : fort bonus lorsque deux matchs Séniors du même genre (`SF+SF` ou `SM+SM`) se suivent sur la même salle (samedi soir en priorité, jusqu'à `21h00` dernier coup d'envoi), bonus intermédiaire pour un doublé mixte (`SF+SM`).
  3. `equite_salles_alliance` *(poids : `180`)* : arbitre quels collectifs Alliance basculent vers `Jean Jahan` lorsque `La Coutancière` est pleine ou indisponible, en tenant compte de l'historique réalisé et proposé sur `coutanciere`/`jahan`.
  4. `ordre_age_croissant` *(poids : `180`)* : récompense l'enchaînement croissant des catégories (`U11` → `U19` → `Séniors`) sur une même salle et une même journée.
  5. `preference_samedi` *(poids : `120`)* : privilégie le samedi avant le dimanche.

*Avantage* : ajouter une future contrainte (ex. rotation entre entraîneurs, indisponibilité d'un créneau récurrent) revient à enregistrer un nouvel objet dans le tableau `REGISTRE_CONTRAINTES`.

### 5. Algorithme de proposition et gestion du `09h00` dimanche (`moteur-planification.js`)

Pour chaque week-end (traité dans l'ordre chronologique afin que l'équité des salles se propage d'une semaine à l'autre) :
1. Verrouiller les matchs `conclu` et `force` dans l'occupation des salles.
2. Récupérer les matchs `aPlanifier` et exclure ceux couverts par une surcharge week-end `Coupe` ou `Report` sans rencontre réelle.
3. Lancer le placement par recherche guidée (tri des collectifs par contraintes les plus fortes puis âge croissant, génération des créneaux candidats par pas de `15` min sur samedi puis dimanche dès `10h00`, évaluation via `REGISTRE_CONTRAINTES`).
4. Si un ou plusieurs matchs restent non placés alors que `autoriser9hDimanche` est faux, re-simuler avec `autoriser9hDimanche = true` :
   - si cela débloque le placement, émettre une alerte `demandesOuverture9h` listant la semaine et les matchs concernés afin que l'interface demande une confirmation explicite à l'utilisateur avant d'appliquer `09h00` ;
   - sinon, remonter un diagnostic précis des contraintes bloquantes pour arbitrage / forçage commenté.

### 6. Proposition par défaut et replanification forcée sans collision

Au chargement initial des CSV (ainsi qu'après réinitialisation ou import CSV manuel), le moteur lance automatiquement `planifierSaison` afin d'afficher une proposition de planification par défaut.

Au clic sur une cellule de la matrice, une modale affiche le détail du match (adversaire, distance km estimée, couleur maillot, statut, contraintes Ligne `3` applicables et **liste dynamique des créneaux déjà occupés** dans la salle et le jour sélectionnés) :
- Pour un match `conclu` : affichage en lecture seule (verrouillé).
- Pour un match `estEquipePorterie` : seul `Jean Jahan` est sélectionnable.
- Pour un match `aPlanifier`, `propose` ou `force` : possibilité de choisir manuellement salle, jour et horaire, et bouton `Libérer ce créneau` lorsque le match occupe déjà un créneau (`propose` ou `force`). **Un forçage est strictement refusé si le créneau chevauche un autre match (`conclu`, `force` ou `propose`) ou une indisponibilité de salle** : le créneau doit être libéré au préalable. Pour toute autre contrainte forçable (ou case « Forcer malgré les contraintes »), un commentaire justificatif non vide est obligatoire.

### 7. Synchronisation bidirectionnelle Google Sheets et repli hors-ligne (`sheets-planification.js`)

- **Partage du jeton OAuth2** : `js/com-hebdo/google-sheets.js` expose `authentifier()` et réutilise un jeton commun (déjà le cas via `GoogleSheets.authentifier()`) afin d'éviter une double popup OAuth2.
- **Onglet visuel `Calendrier 26-27`** (dans `GOOGLE_CONFIG.spreadsheetId`) :
  - Lignes `1`–`3` : Divisions, Collectifs + couleurs d'alliance, Contraintes catégorie (texte multi-ligne généré depuis la configuration éditable).
  - Lignes `4`–`N` : Week-ends avec fond `#FBD4B4` sur colonne `A` si vacances, cellules formatées selon les couleurs exactes de la ligne `48` (`#D8D8D8`, `#FFFFFF`, `#00B050`, `#8DB3E2`, `#4F81BD`, `#B2A1C7`), texte `#FF0000` + préfixe `d ` le dimanche, texte `#548DD4` en Coupe, barré si reporté, bordures `SOLID_THICK` sur les conclusions envoyées vs `SOLID` fines sur les propositions.
  - Notes de cellules (`note` via `updateCells`) contenant les commentaires de forçage, détails de tournois/coupes et indisponibilités de salle.
  - Lignes pied de tableau : reproduction de la légende lignes `47`–`48` + figement `frozenRowCount: 3, frozenColumnCount: 1`.
- **Onglet technique `_Config_Planification`** (masqué ou placé en fin de classeur) :
  - Stocke en JSON structuré (découpé par blocs de cellules `< 45 000` caractères pour respecter la limite de `50 000` caractères par cellule Google Sheets) la configuration ligne `3`, les week-ends spéciaux et surcharges par catégorie, les indisponibilités de salle, l'historique initial des salles Phase 1, les poids/activations des contraintes, les décisions/forçages verrouillés et leurs commentaires.
- **Lecture bidirectionnelle (`chargerDepuisSheets`)** : lit `_Config_Planification` pour reconstituer intégralement l'état applicatif dans le navigateur, puis vérifie l'horodatage de dernière synchronisation.
- **Repli hors-ligne** : persistance automatique à chaque modification dans `localStorage` (`super-chapelaine:planification:v1`) + boutons `Exporter JSON` et `Importer JSON`. Si Google Sheets est injoignable ou si l'utilisateur refuse l'authentification, un bandeau d'information non bloquant indique le mode local.

## Risks / Trade-offs

- **Absence de `nom salle` dans les CSV de résultats GestHand** → Initialisation de `HISTORIQUE_SALLES_PHASE1` à partir de `calendrier 26_27.xlsx` et éditeur manuel intégré pour corriger/ajuster facilement les compteurs par collectif.
- **Limite de 50 000 caractères par cellule Google Sheets** → Découpage automatique du JSON sérialisé en chunks de `40 000` caractères répartis sur plusieurs lignes dans `_Config_Planification` et réassemblage à la lecture.
- **Divergence entre les éditions manuelles directes dans l'onglet visuel `Calendrier 26-27` et `_Config_Planification`** → L'onglet `_Config_Planification` fait foi pour la configuration structurée et les décisions forcées ; un message d'avertissement et un horodatage `derniereSync` guident l'utilisateur lors du chargement/export, et les notes manuelles présentes dans `Calendrier 26-27` peuvent être lues en complément.
- **Complexité combinatoire si un week-end comporte beaucoup de matchs non conclus** → Traitement semaine par semaine, filtrage préalable des créneaux durs valides, limitation de profondeur/itérations pour garder un calcul instantané (< `100 ms` côté client).
- **Double authentification Google OAuth2 entre `Com Hebdo` et `Planification`** → Réutilisation directe de `GoogleSheets.authentifier()` afin de partager le même jeton d'accès en session.
- **Poules Phase 2 inconnues dans `competitions.js`** → Mise à jour explicite de `POULES` et `COUPES` (y compris `École de hand`) vérifiée contre l'ensemble des 6 fichiers `assets/csv/2026-12-21_export-*.csv`.

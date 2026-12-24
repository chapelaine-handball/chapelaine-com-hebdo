# Design

## Context

Voir `proposal.md` pour la motivation. La vue **Calendrier saisonnier** (`#planif-panel-calendrier`) affiche une matrice HTML générée par `rendreMatriceHtml` (`js/planification/rendu-calendrier.js`) et synchronisée via `js/planification/sheets-planification.js`. Le classeur dédié d'import est déjà référencé par `SPREADSHEET_ID_IMPORT_PLANIFICATION` (`18vH-lYEBX54Uu2dZc2Iv6q0n1yfZNN0_OfUCf0Oua88`).

Jusqu'à présent, `chargerDepuisGoogleSheets` ne lisait que `_Config_Planification` et les notes de la colonne `A`. Cette évolution ajoute une lecture à la demande de la grille visuelle (`B4:Z…`) pour vérifier la concordance effective sur la **journée**, l'**horaire** et le **lieu**.

## Goals / Non-Goals

**Goals:**
- Réutiliser l'authentification OAuth2 existante (`GoogleSheets.authentifier()`) et le sélecteur d'onglet visuel de `sheets-planification.js`.
- Extraire de façon robuste le lieu, la journée, l'horaire et l'état barré depuis les cellules Google Sheets sans imposer de format rigide inutile.
- Rendre chaque écart immédiatement repérable visuellement dans la matrice et compréhensible au survol comme dans la modale.
- Recalculer les écarts instantanément en mémoire après toute modification locale tant que le mode vérification est actif.

**Non-Goals:**
- Ne pas réécrire ni écraser automatiquement les données locales à partir de la grille visuelle Google Sheets (mode lecture/vérification uniquement).
- Ne pas modifier le moteur de planification ni le format d'export Google Sheets existant.
- Ne pas ajouter de dépendance externe.

## Decisions

### 1. Requête API Google Sheets v4 ciblée
- Sélection d'onglet identique à `chargerDepuisGoogleSheets` : `Calendrier 26-27`, sinon le premier onglet visible différent de `_Config_Planification`.
- Plage dynamique `A1:<derniereColonne><nbLignes>` couvrant `1 + config.colonnes.length` colonnes et `3 + config.semaines.length` lignes (avec `includeGridData=true`).
- Masque `fields` minimal : `sheets(data(rowData(values(formattedValue,effectiveFormat(backgroundColor,backgroundColorStyle,textFormat(foregroundColor,foregroundColorStyle,strikethrough))))))`.

### 2. Classification du lieu par plus proche voisin RGB (palette ligne 48)
- Lecture de la couleur RGB depuis `effectiveFormat.backgroundColorStyle.rgbColor` (prioritaire) ou `effectiveFormat.backgroundColor`.
- Distance euclidienne RGB vers les couleurs de référence de `COULEURS_LIGNE_48` (avec tolérance pour absorber les légers écarts d'import Excel / édition manuelle) :
  - `#D8D8D8` → `'exterieur'`
  - `#00B050` → `'coutanciere'` (équivalent à `'mazaire'` côté comparaison, même couleur ligne 48)
  - `#8DB3E2` / `#4F81BD` → `'jahan'`
  - `#B2A1C7` → `'olympie'`
  - `#FFFFFF` → `'coutanciere'` uniquement pour un collectif propre Chapelaine (`!col.estAlliance && col.clubPur === 'chapelaine'`), sinon `null`
  - `#FBD4B4`, `#FCE4D6`, `#FFF2CC` → pas de lieu de match (vacances / relâche / finale).

### 3. Extraction de l'horaire, de la journée et de l'état report
- **Barré (`strikethrough: true`)** → `estReport: true`.
- **Horaire** : regex insensible à la casse sur `formattedValue` détectant `(\d{1,2})\s*[:hH]\s*(\d{2})?` (bornes `0–23h`, `0–59m`), converti en minutes depuis minuit (`horaireMin`) et `HH:MM`.
- **Journée** : `'dimanche'` si `formattedValue` contient un préfixe `d ` / `dim` avant l'horaire OU si la couleur de texte (`foregroundColorStyle.rgbColor` / `foregroundColor`) est rouge (`r >= 0.7 && g <= 0.35 && b <= 0.35`), sinon `'samedi'` lorsqu'un match/horaire est présent.

### 4. Règles de comparaison `comparerPlanificationAvecSheets`
- Comparaison par clé `${semaine}:${idColonne}` (lignes `rowIndex >= 3` associées via `normaliserLibelleDateColA` puis repli sur `semainesConfig[rowIndex - 3]`).
- **Domicile actif dans l'appli** : alerte si absent/barré dans le Sheet, ou écart de **lieu** (`normaliserSalleComparaison` unifiant `mazaire` → `coutanciere`), de **journée** ou d'**horaire** (en minutes).
- **Extérieur actif dans l'appli** : alerte si absent/barré dans le Sheet, ou classé à domicile dans le Sheet, ou écart de journée/horaire lorsque les deux côtés les renseignent.
- **Vide / report dans l'appli** : alerte si le Sheet contient un match actif (non barré avec horaire ou couleur de lieu match, hors surcharges textuelles `R`, `Coupe`, `FINALE 44` sans horaire).
- Sortie : `Map<string, { cle, motifs, details, appli, sheet }>` facilitant à la fois le rendu matrice, l'infobulle, le filtre `ecarts` et la modale.

### 5. Cache mémoire et repli hors-ligne
- `etat.grilleVerifSheet` conserve en mémoire les cellules parsées du Sheet ; toute modification/forçage/inversion/replanification appelle `comparerPlanificationAvecSheets` sans nouvel appel réseau.
- En cas d'erreur OAuth/réseau, un message d'avertissement est affiché dans `#planif-statut-sync` sans altérer `etat.config` ni `localStorage`.

### 6. Bascule des onglets Conclusions par club porteur et alerte Olympie
- `filtrerMatchsConclusions` affecte désormais `laurent` à `clubPorteur === 'chapelaine'` et `christophe` à `clubPorteur === 'porterie'` (toutes salles confondues), tout en conservant le périmètre de `treillieres`.
- Les trois onglets affichent la colonne et le filtre `Salle` (le filtre `Club porteur` reste affiché lorsqu'il y a plusieurs porteurs possibles).
- Tout match non conclu prévu à `olympie` déclenche : un bandeau `.planif-concl-alerte-olympie` au-dessus du tableau, un badge `.planif-statut-badge--olympie-alerte` (`⚠ À valider (Olympie)`), une classe de ligne `.planif-concl-ligne--alerte-olympie`, un encadré dans la modale et le statut CSV `Non conclu (À valider — Olympie)`.

## Risks / Trade-offs

- **Couleurs légèrement modifiées à la main dans Google Sheets** → Le calcul par plus proche voisin RGB avec seuil de tolérance absorbe les nuances proches sans confondre vert / bleu / violet / gris.
- **Cellules de match à domicile sans salle définie côté appli** → Comparées sur la journée et l'horaire, et signalées en écart de lieu si le Sheet renseigne explicitement une salle.
- **Surcharges textuelles (`R`, `Coupe`, `FINALE 44`)** → Ignorées comme « match actif » lorsqu'elles n'ont ni horaire ni couleur de lieu match, afin d'éviter les faux positifs.

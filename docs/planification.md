# 📅 Module Planification saisonnière

Le module **Planification** (`#module-planification`, `js/planification/`) permet de
visualiser le calendrier complet de la saison 2026/2027 (à l'image de `calendrier 26_27.xlsx`),
de proposer automatiquement des conclusions (salle, jour, horaire) pour les matchs à domicile
non conclus et de synchroniser en bidirectionnel la grille et sa configuration dans le même
classeur Google Sheets que le *kifekoi*.

---

## 1. Jeu de données par défaut

Par défaut, le module charge **exclusivement** les six exports GestHand suivants :

- **Résultats** : `assets/csv/export-0.csv`, `assets/csv/export-2.csv`, `assets/csv/export-4.csv`
- **Programmes** : `assets/csv/export-1.csv`, `assets/csv/export-3.csv`, `assets/csv/export-5.csv`

Un bouton **Importer CSV** permet de remplacer ce jeu à la demande durant la session.
Les rencontres sont dédoublonnées par `code renc` en fusionnant les données `resultat`
et `programme`.

---

## 2. Code visuel (lignes 1–3 et 47–48)

| Élément visuel | Couleur / Style | Signification |
| :--- | :--- | :--- |
| Match extérieur | Fond `#D8D8D8` | Rencontre jouée à l'extérieur |
| Vacances scolaires | Fond `#FBD4B4` (col. `A`) | Semaine de vacances scolaires |
| Domicile équipe propre Chapelaine | Fond `#FFFFFF` | Match à domicile d'un collectif 100 % Chapelaine |
| Domicile Alliance La Chapelle | Fond `#00B050` | Match à domicile Alliance joué à La Coutancière / Mazaire |
| Domicile Alliance Porterie | Fond `#8DB3E2` | Match à domicile Alliance joué à Jean Jahan |
| Domicile Porterie pur | Fond `#4F81BD` | `U11 Mixte Porterie` à Jean Jahan |
| Domicile Alliance Treillières | Fond `#B2A1C7` | Match à domicile Alliance joué à Olympie |
| Bordure noire épaisse (`3px`) | `SOLID_THICK` | Conclusion envoyée / match conclu (**verrouillé**) |
| Pastille `P` / `F` / `?` | Bleu / Orange / Jaune | Proposé auto / Forcé commenté / À planifier |
| Préfixe `[V]` | Texte gras | Adversaire en maillot vert à domicile (`Coul. Vis`) |
| Texte rouge + `d ` | `#FF0000` | Rencontre programmée le dimanche |
| Texte bleu | `#548DD4` | Compétition de Coupe |
| Texte barré | `line-through` | Rencontre reportée / forfait |

---

## 3. Configuration éditable

1. **Ligne 3 par catégorie / collectif** (`Contraintes`) : division, taille de ballon,
   format de jeu, durée d'occupation salle, plages horaires samedi et dimanche, salles partenaires
   autorisées et tranches kilométriques (`<= 50 km`, `50–120 km`, `> 120 km`).
2. **Week-ends spéciaux & indisponibilités** (`Week-ends & Salles`) : code journée (`J1`–`J10`,
   `R`, `C/R`, `C*/R`, `FINALE 44`), vacances scolaires, autorisation `09h00` le dimanche,
   surcharges par collectif (ex. lignes `33`, `37` et `38`) et créneaux d'indisponibilité de salle
   (`Volley`, `BAD`…).
3. **Équilibrage** (`Équilibrage`) : cumul des réceptions réalisées
   (historique Phase 1 + conclusions Phase 2) et proposées par salle (`La Coutancière`, `Jean Jahan`,
   `Olympie`), avec champs d'ajustement manuel (« Aj. »), et deux colonnes dédiées affichées pour
   chacune des 25 équipes : **Dimanche à domicile** (avec le détail réel + proposé) et
   **Dimanche à l'extérieur** (hors reports).

---

## 4. Moteur évolutif de planification (`regles-contraintes.js` & `moteur-planification.js`)

Au chargement initial (ainsi qu'après réinitialisation ou import CSV), une **proposition de
planification par défaut** est calculée automatiquement. Le solveur n'utilise **que**
`La Coutancière` et `Jean Jahan` (jamais `Olympie` ni `Mazaire` automatiquement).

Le solveur repose sur un registre déclaratif séparant :

- **Contraintes dures** : `match_conclu_immuable` *(non forçable)*,
  `equipe_porterie_jahan_uniquement` *(non forçable — `U11 Mixte Porterie` et plateaux reçus par Porterie jouent exclusivement à Jean Jahan)*,
  `non_chevauchement_salle` *(non forçable — inclut les matchs conclus, forcés et proposés)*,
  `indisponibilite_salle` *(non forçable)*,
  `ecole_hand_hors_samedi_apres_midi` *(forçable avec commentaire — jamais d'École de hand planifiée automatiquement le samedi après-midi)*,
  `salle_autorisee_collectif`,
  `bornes_ouverture_salle` (samedi `13h30`–`21h00` dernier coup d'envoi, dimanche `10h00`–`17h00`
  hors pause méridienne `11h30`–`13h00`),
  `plage_categorie_distance`.
- **Contraintes souples pondérées** : `preference_coutanciere` (poids `850` — favorise
  systématiquement `La Coutancière` lorsqu'elle est disponible pour les collectifs hors Porterie),
  `regroupement_seniors` (poids `260` — doublé `SF+SF`, `SM+SM` ou mixte `SF+SM`),
  `equite_salles_alliance` (poids `1500` — arbitre les débordements vers `Jean Jahan`),
  `ordre_age_croissant` (poids `180` — du plus jeune au plus âgé `U11` → `U19`),
  `preference_samedi` (poids `800`).

Si un week-end déborde le dimanche à partir de `10h00` mais peut être résolu dès `09h00`,
une **alerte de confirmation explicite** s'affiche avant d'appliquer un créneau à `09h00`.

### Forçage commenté et libération préalable

Le clic sur une cellule non conclue ouvre une modale affichant les **créneaux déjà occupés**
dans la salle et le jour sélectionnés. **Tout forçage sur un créneau déjà pris (y compris par
une proposition par défaut) est refusé** : il faut d'abord cliquer sur **Libérer ce créneau**.
Pour toute autre contrainte forçable, un **commentaire justificatif** non vide est exigé,
conservé lors des replanifications (stocké dans `_Config_Planification`, jamais exporté en note de la grille Google Sheets).
Décocher « Forcer » sur un match forcé supprime le forçage et le replanifie automatiquement.

---

### Inversion de deux matchs

Dans la modale d'un match placé (proposé ou forcé), la section **Inverser** liste les autres matchs placés du même
week-end. L'inversion échange la **salle, le jour et l'horaire de coup d'envoi** : A prend le créneau de B et inversement. Chaque match est évalué sur le créneau de l'autre : les contraintes non forçables
(ex. Porterie à Jean Jahan, chevauchement, indisponibilité) bloquent, les autres exigent un commentaire.
Les deux matchs deviennent des décisions forcées (`Inversion avec …`). Un match conclu n'est jamais inversable.

### Onglet Kifekoi (prévisualisation)

L'onglet **Kifekoi**, après *Règles du moteur*, offre un sélecteur de week-end (et boutons
Précédent / Suivant) qui prévisualise le kifekoi d'après la planification courante
(conclus, proposés, forcés). Il réutilise `KifekoiRenderer` de Com Hebdo via
`js/planification/kifekoi-previsualisation.js`. Les matchs sans jour ni horaire vont dans
« Match non défini ». Un clic sur une ligne ouvre la même modale que la matrice :
modification / forçage commenté et inversion avec un autre match, depuis la vue kifekoi.
Le bouton **Exporter PDF (semaines futures)** génère un unique document A4 paysage imprimable
(`kifekoi_semaines_futures_<date>.pdf`) regroupant toutes les semaines à venir comportant au
moins un match (une nouvelle page par semaine, via `jsPDF` et `jsPDF-AutoTable`).
Les commentaires de la journée (notes de la colonne `A` importées ou saisies dans l'éditeur
de week-end) sont affichés dans l'intitulé de la journée dans la vue **Kifekoi** et dans le
bandeau de la semaine dans l'export PDF.

### Navigation en 5 vues principales et barre d'actions épurée

Le module **Planification** adopte la déclinaison sombre **`identite-portes-erdre` v2.2** et
regroupe ses écrans en **5 vues principales** :

1. **Calendrier** : matrice saisonnière (palette ligne `48` préservée), vérification de bon
   export Google Sheet et légende complète repliable par défaut.
2. **Équilibrage** : bilan des réceptions par salle et statistiques du dimanche.
3. **Conclusions** : sélecteur segmenté regroupant **Laurent · Chapelaine**, **Christophe · Porterie**
   et **Treillières · Olympie** avec compteurs dynamiques.
4. **Kifekoi** : prévisualisation week-end et export PDF des semaines futures.
5. **Paramètres** : sous-onglets **Contraintes (Ligne 3)**, **Week-ends & Salles** et
   **Règles du moteur** (les clics sur la ligne `3` ou la colonne `A` de la matrice ouvrent
   directement le bon sous-onglet).

La barre d'actions expose directement **Proposer**, **Exporter Sheets** et **Charger Sheets** ;
les actions secondaires (**Effacer propositions auto**, **Importer CSV**, **Export JSON**,
**Import JSON**, **Réinitialiser**) sont regroupées dans le menu **⋯ Outils & données**.

### Onglets Conclusions Laurent, Christophe et Treillières

Trois onglets dédiés listent chronologiquement les matchs à domicile **non conclus** à suivre
(avec un statut unique **Non conclu**, colonne et filtre **Salle**, filtres par semaine et
collectif, clic sur une ligne pour ouvrir la modale et bouton **Exporter CSV** générant un fichier
UTF-8 avec BOM et séparateur `;` respectant les filtres actifs : `conclusions_<vue>_<YYYY-MM-DD>.csv`).
Tout match prévu à **`Olympie`** déclenche une **alerte de validation préalable** (bandeau
au-dessus du tableau, badge **`⚠ À valider (Olympie)`**, encadré dans la modale et statut CSV
`Non conclu (À valider — Olympie)`) :

- **Conclusions Laurent** : matchs à domicile non conclus **portés par La Chapelaine** (toutes
  salles confondues).
- **Conclusions Christophe** : matchs à domicile non conclus **portés par Porterie** (toutes
  salles confondues).
- **Conclusions Treillières** : matchs à domicile non conclus soit **portés par Treillières**
  (`SM-2` et `U19M-2` / `6244085`, quelle que soit la salle), soit en **Alliance Erdre et Gesvres**
  joués à `Olympie`. Une légende, la colonne **Origine** (badge violet `Porté par Treillières` /
  badge cyan `Alliance · Olympie`), un style de ligne distinct et un filtre **Origine**
  différencient visuellement ces deux catégories.

---

## 5. Synchronisation bidirectionnelle Google Sheets & repli hors-ligne

- **Export** : vers le même classeur que le kifekoi (`GOOGLE_CONFIG.spreadsheetId`), jeton OAuth2
  partagé avec `GoogleSheets.authentifier()`.
- **Import** : depuis le classeur dédié `SPREADSHEET_ID_IMPORT_PLANIFICATION`
  (`18vH-lYEBX54Uu2dZc2Iv6q0n1yfZNN0_OfUCf0Oua88`), avec lecture des commentaires/notes de la
  colonne `A` via `includeGridData=true`. Si `_Config_Planification` est absent, la configuration
  locale est conservée et enrichie des notes de journée importées.
- **Vérification de bon export (`Vérifier l'export (Sheet)`)** : depuis la vue **Calendrier
  saisonnier**, ce bouton relit la grille visuelle complète du classeur dédié d'import
  (`SPREADSHEET_ID_IMPORT_PLANIFICATION`) et compare chaque cellule à la planification locale sur
  la **journée**, l'**horaire** et le **lieu** (couleur de fond selon la palette ligne `48`,
  équivalence `La Coutancière` / `Mazaire`, détection `d ` / texte rouge pour le dimanche et
  texte barré pour les reports). Toute cellule en écart reçoit un encadrement rouge vif, une
  pastille `⚠`, une infobulle comparative et un bloc détaillé dans la modale. Un bandeau de
  synthèse et le filtre **Écarts Google Sheet uniquement** facilitent le contrôle ; les alertes
  se recalculent immédiatement en mémoire après toute modification locale tant que le mode est
  actif (`Fermer vérification` pour le quitter).
- **Onglet visuel `Calendrier 26-27`** : grille formatée avec couleurs ligne `48`, bordures
  `SOLID_THICK` sur les matchs conclus, notes de cellules et légende complète en pied de tableau.
- **Onglet technique `_Config_Planification`** *(masqué)* : configuration complète et décisions
  sérialisées en JSON découpé en blocs `< 40 000` caractères.
- **Repli hors-ligne** : sauvegarde automatique dans `localStorage`
  (`super-chapelaine:planification:v1`) et boutons **Export JSON** / **Import JSON**.

---

## 6. Architecture des fichiers

```text
js/planification/
├── config-defaut.js          ← 6 CSV par défaut, 25 colonnes, ligne 3, semaines, salles Phase 1
├── modele-calendrier.js      ← Agrégation CSV, états, [V], distance km, bilan d'équité
├── regles-contraintes.js     ← Registre déclaratif évolutif (dures / souples pondérées)
├── moteur-planification.js   ← Solveur déterministe, alerte 09h00 dimanche, validation forçage
├── kifekoi-previsualisation.js ← Aperçu kifekoi par week-end (réutilise KifekoiRenderer)
├── rendu-calendrier.js       ← Rendu DOM matrice, légende ligne 48 et éditeurs
├── sheets-planification.js   ← Sync bidirectionnelle Google Sheets + localStorage / JSON
└── planification-app.js      ← Contrôleur UI #module-planification
```

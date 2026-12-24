# Design

## Context

Voir `proposal.md` pour la motivation. Les onglets `Conclusions Laurent` et `Conclusions Christophe` existent déjà dans `js/planification/rendu-calendrier.js` et sont pilotés par `js/planification/planification-app.js` (filtres `clubPorteur`, `semaine`, `collectif`, badge unique `Non conclu`, clic ouvrant la modale de modification/forçage).

Le modèle calendrier (`js/planification/modele-calendrier.js`) expose déjà `clubPorteur`, `estPorteParTreillieres` et `salleEffectif` sur chaque événement, mais ne distingue pas encore explicitement les collectifs en Alliance avec Treillières (`Alliance Erdre et Gesvres`).

Le projet impose du JavaScript vanilla ES Modules natif côté client, sans dépendance `npm`, sans bundler et avec une préférence explicite pour la solution la plus légère en code.

## Goals / Non-Goals

**Goals:**
- Réutiliser au maximum la logique existante (`filtrerMatchsConclusions`, `rendreConclusionsHtml`, `rendrePanneauConclusions`) pour l'onglet `Conclusions Treillières`.
- Identifier de manière fiable les matchs de l'Alliance avec Treillières même sur une configuration déjà sauvegardée dans `localStorage` ou `_Config_Planification`.
- Offrir une différenciation visuelle immédiate et lisible (thème sombre existant) entre matchs portés par Treillières et matchs Alliance joués à Olympie.
- Fournir un export CSV natif léger (UTF-8 avec BOM, séparateur `;`, échappement RFC 4180), directement exploitable dans Excel/LibreOffice, sans dépendance externe.

**Non-Goals:**
- Ne pas modifier le moteur de planification automatique (il continue de n'utiliser que `La Coutancière` et `Jean Jahan`, jamais `Olympie`).
- Ne pas modifier le périmètre des onglets `Conclusions Laurent` et `Conclusions Christophe`.
- Ne pas ajouter de bibliothèque Excel (`SheetJS` / `xlsx`) ni de script CDN : le format CSV natif répond au besoin avec une empreinte minimale (~25 lignes).
- Ne pas modifier le format d'export Google Sheets ni le schéma de `Calendrier 26-27`.

## Decisions

### 1. Marquage `allianceTreillieres` et détection CSV de secours
- Ajouter `allianceTreillieres: true` sur les 6 colonnes de l'Alliance Erdre et Gesvres dans `COLONNES_COLLECTIFS_DEFAUT` (`config-defaut.js`) : `SM-2`, `SM-3`, `SM-4`, `U19M-2`, `U19M-1`, `U17F-1`.
- Dans `normaliserConfigurationChargee`, rétro-remplir `col.allianceTreillieres` à partir de `COLONNES_COLLECTIFS_DEFAUT` si absent afin d'assurer la compatibilité avec les configurations déjà persistées (`localStorage` / JSON / `_Config_Planification`).
- Dans `construireModeleCalendrier` (`modele-calendrier.js`), exposer `estAllianceTreillieres` sur chaque événement : `Boolean(colonne.allianceTreillieres)` ou détection directe dans les libellés `club rec` / `club vis` via `/ALLIANCE\s+ERDRE\s+ET\s+GESVRES/i`.
- *Alternative écartée* : tester uniquement une liste figée d'identifiants de collectifs dans `rendu-calendrier.js` — moins maintenable si un collectif change de nom ou d'alliance.

### 2. Règle de classification et priorité d'origine
- Dans `filtrerMatchsConclusions(modele, 'treillieres', filtres)` :
  - `e.estPorteParTreillieres === true` → `origine = 'treillieres'` (quelle que soit la salle).
  - Sinon, si `e.estAllianceTreillieres && e.salleEffectif === 'olympie'` → `origine = 'alliance-olympie'`.
  - Tous les autres matchs sont exclus.
- Un match porté par Treillières qui joue à `Olympie` est classé une seule fois, en `treillieres`, avec `Salle = Olympie`.
- Le filtre `origine` accepte `''`, `'treillieres'` ou `'alliance-olympie'`.

### 3. Différenciation visuelle dans `Conclusions Treillières`
- Couleur **Porté par Treillières** : bordure gauche `#B2A1C7` (couleur officielle Treillières de la ligne `48`), fond `rgba(178, 161, 199, 0.12)`, badge `.planif-origine-badge--treillieres` (`Porté par Treillières`).
- Couleur **Alliance à Olympie** : bordure gauche `#38bdf8`, fond `rgba(56, 189, 248, 0.12)`, badge `.planif-origine-badge--alliance-olympie` (`Alliance · Olympie`).
- Affichage d'une légende compacte au-dessus du tableau présentant systématiquement les deux badges.
- Ajout d'une colonne `Salle` (`La Coutancière`, `Jean Jahan`, `Olympie` ou `—`) et d'une colonne `Origine` dans `Conclusions Treillières`.

### 4. Export CSV natif plutôt que XLSX
- *Choix* : CSV natif UTF-8 avec BOM (`\uFEFF`) et séparateur `;` (convention française et GestHand).
- *Justification* : zéro bibliothèque CDN, fonctionnement 100 % hors-ligne garanti, code très compact (~25 lignes) en réutilisant le motif `Blob` + `URL.createObjectURL` + `<a download>` déjà présent dans `planification-app.js` pour l'export JSON.
- *Alternative écartée* : export `.xlsx` via `SheetJS` / `xlsx` — dépendance externe lourde et non nécessaire pour un tableau plat.
- Échappement RFC 4180 : entourer la valeur de guillemets doubles et doubler les `"` internes si la valeur contient `;`, `"`, `\r` ou `\n`.
- Colonnes communes : `Semaine`, `Libellé semaine`, `Jour`, `Date` (au format `JJ/MM/AAAA`, année sur 4 chiffres), `Horaire`, `Salle`, `Collectif`, `Club porteur`, `Code renc.`, `Adversaire`, `Statut` ; colonne `Origine` ajoutée pour `treillieres`.
- Nom de fichier : `conclusions_<laurent|christophe|treillieres>_<YYYY-MM-DD>.csv`.

### 5. Repli hors-ligne
- Aucun appel réseau requis : le filtrage de l'onglet et la génération du fichier CSV fonctionnent intégralement hors-ligne dans le navigateur.

## Risks / Trade-offs

- **Aucun match Alliance non porté par Treillières affecté automatiquement à Olympie** → Le moteur automatique n'affecte jamais `Olympie` ; la catégorie `Alliance · Olympie` apparaîtra dès qu'un match Alliance est importé à `Olympie` ou forcé manuellement à `Olympie`. La légende reste visible pour rendre ce fonctionnement explicite.
- **Match porté par Treillières joué à Olympie** → Priorité claire donnée à `Porté par Treillières` (évite tout doublon) tout en affichant `Olympie` dans la colonne `Salle`.
- **Ouverture CSV sous Excel** → Le BOM UTF-8 (`\uFEFF`) et le séparateur `;` assurent une séparation correcte des colonnes et la préservation des accents sur les versions françaises d'Excel et LibreOffice.

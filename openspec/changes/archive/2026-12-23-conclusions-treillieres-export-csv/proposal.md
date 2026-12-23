# Proposition

## Pourquoi

Le suivi des conclusions à domicile dispose déjà des onglets **Conclusions Laurent** (`La Coutancière`, hors équipes portées par Treillières) et **Conclusions Christophe** (`Jean Jahan`), mais aucun onglet dédié ne permet de suivre les rencontres concernant Treillières / HBC Gesvres ni d'exporter facilement ces listes en fichier tableur pour les bénévoles.

## Modifications

- Ajouter un sous-onglet **Conclusions Treillières** dans le module `Planification`, sur le modèle de **Conclusions Christophe**, listant uniquement les rencontres à domicile non conclues (badge unique **`Non conclu`**, clic ouvrant la modale du match) :
  - les matchs **portés par Treillières** (`SM-2`, `U19M-2` / club GestHand `6244085`), quelle que soit la salle ;
  - les matchs de l'**Alliance Erdre et Gesvres** joués à **Olympie** (non portés par Treillières).
- Différencier visuellement ces deux catégories dans **Conclusions Treillières** grâce à une colonne **Origine** (badges distincts), une bordure et une teinte de ligne distinctes, une légende compacte au-dessus du tableau, une colonne **Salle** et un filtre **Origine** complémentaire aux filtres **Club porteur**, **Semaine** et **Collectif**.
- Ajouter un bouton **Exporter CSV** sur chacun des trois onglets de conclusions (**Conclusions Laurent**, **Conclusions Christophe**, **Conclusions Treillières**) générant un fichier CSV natif UTF-8 avec BOM et séparateur `;` (compatible Excel et LibreOffice, sans bibliothèque externe) contenant les lignes actuellement filtrées.
- Conserver inchangé le périmètre de filtrage des onglets **Conclusions Laurent** et **Conclusions Christophe**.

## Capabilities

### New Capabilities

_Aucune._

### Modified Capabilities

- `planification/calendrier-annuel-sheets` : ajout des exigences pour l'onglet `Conclusions Treillières` (périmètre, différenciation visuelle, filtres) et l'export CSV natif sur l'ensemble des onglets de conclusions.

## Impact

- `index.html` : nouveau sous-onglet `Conclusions Treillières` et panneau associé.
- `js/planification/config-defaut.js` : marqueur `allianceTreillieres: true` sur les 6 collectifs de l'Alliance Erdre et Gesvres et migration dans `normaliserConfigurationChargee`.
- `js/planification/modele-calendrier.js` : propriété `estAllianceTreillieres` exposée sur chaque événement.
- `js/planification/rendu-calendrier.js` : extension de `filtrerMatchsConclusions` et `rendreConclusionsHtml` (vue `treillieres`, colonne `Salle`, différenciation `Origine`, bouton **Exporter CSV**) et utilitaire de génération CSV.
- `js/planification/planification-app.js` : état des filtres Treillières, branchement du panneau et déclenchement du téléchargement CSV.
- `css/style.css` : styles des lignes, badges d'origine et légende pour `Conclusions Treillières`.
- `docs/planification.md` : documentation du nouvel onglet et de l'export CSV.
- Architecture 100 % côté client conservée, zéro backend, zéro étape de build et zéro dépendance CDN supplémentaire.

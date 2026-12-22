# Proposition

## Pourquoi

L'onglet **Kifekoi** du module `Planification` permet de prévisualiser le planning d'un week-end selon la planification courante, mais ne propose pas encore d'export imprimable. Les bénévoles ont besoin d'un bouton **Exporter PDF** pour diffuser ou imprimer rapidement le kifekoi d'une semaine.

## Modifications

- Ajouter un bouton **`Exporter PDF (semaines futures)`** (`#planif-kifekoi-export-pdf-futur`) dans la barre de l'onglet **Kifekoi** du module `Planification`.
- Implémenter la génération d'un unique PDF A4 paysage regroupant toutes les semaines à venir ayant des matchs (une nouvelle page par semaine) dans `js/planification/kifekoi-previsualisation.js` (`preparerDonneesKifekoiPdf`, `listerSemainesFuturesAvecMatchs`, `exporterKifekoiPdfToutesSemainesFutures`), via `jsPDF` et `jsPDF-AutoTable` chargés dynamiquement depuis CDN.
- Désactiver automatiquement le bouton s'il n'y a aucune semaine future avec match et afficher un message de statut clair (succès ou échec hors-ligne).
- Configurer l'import Google Sheets du module `Planification` sur le classeur `18vH-lYEBX54Uu2dZc2Iv6q0n1yfZNN0_OfUCf0Oua88` (l'export reste sur le classeur kifekoi `1b6PG45nRn--kJv-ARBqHDBx7xSumNWMuzcWZIkqshp4`), importer les commentaires/notes de la colonne A par journée (`sem.commentaireJournee`), et afficher ce commentaire dans l'intitulé de la journée de la vue **Kifekoi** ainsi que dans le bandeau de chaque semaine dans l'export PDF.

## Capacités

### Nouvelles capacités

_Aucune._

### Capacités modifiées

- `planification/calendrier-annuel-sheets` : ajout de l'export PDF dans la prévisualisation du kifekoi par week-end.

## Impact

- `index.html` : ajout du bouton `#planif-kifekoi-export-pdf-futur` dans `#planif-panel-kifekoi`.
- `js/planification/kifekoi-previsualisation.js` : fonctions `preparerDonneesKifekoiPdf`, `listerSemainesFuturesAvecMatchs` et `exporterKifekoiPdfToutesSemainesFutures`.
- `js/planification/planification-app.js` : activation/désactivation et branchement du bouton.
- `js/planification/sheets-planification.js` : `SPREADSHEET_ID_IMPORT_PLANIFICATION`, `extraireNotesColonneA`, `appliquerNotesColonneASurConfig` et lecture `includeGridData=true` dans `chargerDepuisGoogleSheets`.
- `js/planification/config-defaut.js`, `js/planification/rendu-calendrier.js`, `css/style.css` : normalisation, badge/édition de `commentaireJournee` et styles d'en-tête Kifekoi.
- `docs/planification.md` : documentation de l'export PDF et de l'import des commentaires colonne A.
- Aucun backend ni dépendance `npm` : bibliothèques PDF chargées dynamiquement via CDN.

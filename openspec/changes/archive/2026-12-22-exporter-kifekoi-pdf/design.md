# Design

## Context

Le module `Frais km` (`js/frais-km/generateur-abandon-pdf.js`) utilise déjà le chargement dynamique CDN de `jsPDF@2` et `jsPDF-AutoTable@3` sans aucun bundler ni dépendance locale. L'onglet `Kifekoi` du module `Planification` réutilise déjà `KifekoiRenderer` (y compris `assignerTables`) pour prévisualiser les matchs d'un week-end.

## Goals / Non-Goals

**Goals:**
- Exporter le kifekoi de la semaine sélectionnée dans un PDF A4 paysage lisible et structuré par salle puis par jour, prêt à imprimer ou partager.
- Réutiliser `KifekoiRenderer.assignerTables` pour que la colonne `Table` du PDF corresponde exactement à l'aperçu web.

**Non-Goals:**
- Ne pas ajouter de dépendance `npm` ni modifier l'export Google Sheets du kifekoi dans `Com Hebdo`.

## Decisions

- **Préparation pure (`preparerDonneesKifekoiPdf`)** : regroupe les matchs par salle (`coutanciere`, `jahan`, `olympie`, `exterieur`, `non-defini`) puis par `dateISO`, trie les horaires numériquement via `horaireVersMinutes`, clone chaque match avant d'appeler `KifekoiRenderer.assignerTables`, et retourne des sections/blocs sans toucher au DOM.
- **Génération PDF (`exporterKifekoiPdfToutesSemainesFutures`)** : charge dynamiquement `jspdf@2` et `jspdf-autotable@3` depuis `cdn.jsdelivr.net` (en réutilisant `window.jspdf?.jsPDF` s'il est déjà chargé), crée un unique document A4 paysage avec un saut de page par semaine à venir non vide (`listerSemainesFuturesAvecMatchs`), en-tête (incluant `commentaireJournee` sur une hauteur adaptative), bandeaux colorés par salle, tableaux 10 colonnes (domicile) / 4 colonnes (extérieur) et pied de page `Page X / Y — Super Chapelaine`.
- **Import des commentaires colonne A (`sheets-planification.js`)** : `chargerDepuisGoogleSheets` cible `SPREADSHEET_ID_IMPORT_PLANIFICATION` (`18vH-lYEBX54Uu2dZc2Iv6q0n1yfZNN0_OfUCf0Oua88`) et interroge l'API Google Sheets avec `includeGridData=true` (car `/values` ne renvoie pas les notes de cellule). Si `_Config_Planification` est absent, la configuration locale est conservée et enrichie avec les notes extraites par `extraireNotesColonneA`. L'export reste sur `GOOGLE_CONFIG.spreadsheetId`.
- **Repli hors-ligne** : si le CDN est inaccessible, l'erreur est interceptée dans `planification-app.js` et affichée dans le bandeau de statut (`planif-statut-sync`) sans bloquer l'application.

## Risks / Trade-offs

- **Connexion réseau requise au premier export** → `jsPDF` n'est chargé qu'au clic pour préserver la légèreté au chargement initial, et toute erreur réseau affiche un message explicite.

## 1. Interface et logique PDF

- [x] 1.1 Ajouter le bouton `Exporter PDF (semaines futures)` (`#planif-kifekoi-export-pdf-futur`) dans `#planif-panel-kifekoi` de `index.html`.
- [x] 1.2 Implémenter `preparerDonneesKifekoiPdf`, `listerSemainesFuturesAvecMatchs` et `exporterKifekoiPdfToutesSemainesFutures` dans `js/planification/kifekoi-previsualisation.js` (A4 paysage via `jsPDF` et `jsPDF-AutoTable`).
- [x] 1.3 Brancher le bouton et sa gestion d'état (désactivé s'il n'y a aucune semaine future avec match, désactivé pendant la génération, statut succès/erreur) dans `js/planification/planification-app.js`.
- [x] 1.4 Configurer l'import Google Sheets sur `18vH-lYEBX54Uu2dZc2Iv6q0n1yfZNN0_OfUCf0Oua88`, importer les notes de la colonne A (`sem.commentaireJournee`) et les afficher dans l'intitulé de la journée de la vue `Kifekoi` et du PDF.

## 2. Documentation et validation

- [x] 2.1 Mettre à jour `docs/planification.md` et créer `.sessions/2026-12-22_08h32_gemini.md`.
- [x] 2.2 Étendre `verifier-planification.mjs` et exécuter `make verifier`, `make openspec-verifier` et `openspec validate --all --strict`.
- [x] 2.3 Vérifier visuellement le bouton et le PDF téléchargé dans le navigateur.

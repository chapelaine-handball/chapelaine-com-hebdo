# Design

## Context

Les onglets `Conclusions Laurent` et `Conclusions Christophe` ont été ajoutés dans `js/planification/rendu-calendrier.js` et branchés dans `js/planification/planification-app.js`.

## Goals / Non-Goals

**Goals:**
- Ne lister que les matchs restant à conclure, avec un unique statut `Non conclu`.
- Permettre de filtrer par `Club porteur` (en complément de `Semaine` et `Collectif`).

**Non-Goals:**
- Ne pas modifier le moteur de planification ni le format des CSV / Google Sheets.
- Ne pas générer de lien externe GestHand faute de donnée fiable dans les CSV.

## Decisions

- **Exclusion des conclus** : `filtrerMatchsConclusions` rejette `e.statut === 'conclu'` en plus de `!e.estDomicile || e.statut === 'report'`.
- **Statut unique** : chaque ligne affiche `<span class="planif-statut-badge planif-statut-badge--non-conclu">Non conclu</span>`.
- **Filtre `clubPorteur`** : le `<select data-concl-filtre="clubPorteur">` liste les clubs porteurs réellement présents dans la vue (`chapelaine`, `porterie`, `treillieres`) avec leur libellé lisible.

## Risks / Trade-offs

- **Triangulaires avec plusieurs codes rencontre** → Tous les codes restent affichés en texte simple séparés par `, `.

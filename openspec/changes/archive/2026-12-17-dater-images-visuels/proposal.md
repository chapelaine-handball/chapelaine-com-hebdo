# Proposition

## Pourquoi

Dans l'onglet `Visuel Résultats` du module Com' Hebdo, le téléchargement de l'image PNG propose actuellement un nom de fichier générique `resultats.png` sans date, ce qui provoque des collisions ou écrasements entre les week-ends successifs. Par ailleurs, pour les programmes (`Visuel Annonce`), il faut garantir que le nom de fichier proposé par défaut utilise systématiquement la date ISO du jour concerné (`annonce_<AAAA-MM-JJ>.png`), sans produire de carte ni de téléchargement sans date lorsque des rencontres du programme n'ont pas encore de date fixée (`le` vide).

## Modifications

- Nommer par défaut l'image PNG exportée depuis `Visuel Résultats` avec la date ISO (`AAAA-MM-JJ`) du **samedi** de la semaine sélectionnée : `resultats_<AAAA-MM-JJ>.png` (ex. `resultats_2026-11-28.png` pour la semaine `2026-48`), y compris lorsque la semaine ne comporte que des matchs le dimanche.
- Garantir pour les visuels de programme (`Visuel Annonce`) le nom de fichier proposé par défaut `annonce_<AAAA-MM-JJ>.png` avec la date ISO du jour concerné (samedi ou dimanche), en normalisant la conversion ISO des dates et en excluant de la génération des cartes d'annonce les rencontres sans date définie (`dateISO` vide).

## Capacités

### Nouvelles capacités

Aucune.

### Capacités modifiées

- `com-hebdo/visuels-reseaux-sociaux` : nommage par défaut des images PNG téléchargées avec la date du samedi de la semaine pour les résultats (`resultats_<YYYY-MM-DD>.png`) et la date du jour concerné pour les programmes (`annonce_<YYYY-MM-DD>.png`), avec exclusion des matchs sans date définie dans `Visuel Annonce`.

## Impact

- `js/com-hebdo/com-hebdo-app.js` : transmission de la semaine sélectionnée à `VisuelRenderer.renderResultats(resultats, semaine)`.
- `js/com-hebdo/visuel-renderer.js` : calcul de la date ISO du samedi de la semaine (`dateSamediISO`), utilisation du nom `resultats_<AAAA-MM-JJ>` au téléchargement des résultats et filtrage des matchs sans `dateISO` dans `renderAnnonce`.
- `js/com-hebdo/data-cleaner.js` : normalisation défensive de `DataCleaner.toISO(dateStr)` (suppression des espaces superflus et formatage sur deux chiffres).
- `docs/com-hebdo.md` et `docs/architecture.md` : mise à jour de la documentation des exports visuels PNG.
- Aucun backend ni dépendance externe supplémentaire ; fonctionnement 100 % côté client préservé.

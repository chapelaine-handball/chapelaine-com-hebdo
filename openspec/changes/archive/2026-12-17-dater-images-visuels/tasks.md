# Tâches

## 1. Nommage daté des images Visuel Annonce et Visuel Résultats

- [x] 1.1 Normaliser `DataCleaner.toISO` dans `js/com-hebdo/data-cleaner.js` (`trim()`, contrôle de format et `padStart(2, '0')`) et filtrer les rencontres sans `dateISO` dans `VisuelRenderer.renderAnnonce` (`js/com-hebdo/visuel-renderer.js`) afin de garantir le nom par défaut `annonce_<AAAA-MM-JJ>.png` sur chaque jour concerné ; vérifier en test Node avec des matchs datés et des matchs sans date qu'aucune carte `annonce_.png` n'est créée et que l'état vide s'affiche s'il n'y a aucune rencontre datée.
- [x] 1.2 Ajouter `VisuelRenderer.dateSamediISO(semaine, resultats)` et adapter `VisuelRenderer.renderResultats(resultats, semaine)` dans `js/com-hebdo/visuel-renderer.js`, puis transmettre `semaine` depuis `js/com-hebdo/com-hebdo-app.js` pour proposer `resultats_<AAAA-MM-JJ>.png` avec la date du samedi de la semaine ; vérifier en test Node le calcul du samedi sur plusieurs semaines ISO (y compris en présence de résultats uniquement le dimanche et avec repli si `semaine` est absent).

## 2. Documentation, session et validation finale

- [x] 2.1 Mettre à jour `docs/com-hebdo.md` et `docs/architecture.md` pour documenter les noms de fichiers PNG proposés par défaut (`annonce_<AAAA-MM-JJ>.png` et `resultats_<AAAA-MM-JJ>.png`) ; vérifier la cohérence avec les fichiers modifiés.
- [x] 2.2 Créer le fichier de session IA dans `.sessions/` conformément à `AGENTS.md`.
- [x] 2.3 Vérifier dans un navigateur headless sur serveur local (`make servir`) les noms de téléchargement générés à partir des CSV d'exemple de `assets/csv/`, puis exécuter `make verifier` et `make openspec-verifier` en confirmant 0 erreur.

## Workflow follow-up

- Archiver le changement via `openspec-archive-change` après revue, vérification visuelle et fusion sur `main`.

## 1. Interface et libellés

- [x] 1.1 Renommer `Équité salles Alliance` en `Équilibrage` et `Configuration Ligne 3` en `Contraintes` dans `index.html`, en conservant `data-planif-tab="equite"` et `data-planif-tab="ligne3"`.

## 2. Statistiques et rendu

- [x] 2.1 Étendre `calculerBilanEquiteSalles` dans `js/planification/modele-calendrier.js` aux 25 équipes et calculer `estAlliance` et `dimanche` (`domicileRealise`, `domicilePropose`, `domicile`, `exterieur`, `total`).
- [x] 2.2 Mettre à jour `rendreEquiteHtml`, le titre de `rendreEditeurLigne3Html` et les infobulles de `rendreMatriceHtml` dans `js/planification/rendu-calendrier.js`.
- [x] 2.3 Ajouter `clubPorteur` / `estPorteParTreillieres` dans `config-defaut.js` et `modele-calendrier.js`, puis les sous-onglets `Conclusions Laurent` et `Conclusions Christophe` (`index.html`, `rendu-calendrier.js`, `planification-app.js`, `css/style.css`).

## 3. Documentation et validation

- [x] 3.1 Mettre à jour `docs/planification.md` et `.sessions/2026-12-21_08h01_gemini.md`.
- [x] 3.2 Étendre `verifier-planification.mjs` et exécuter `make verifier`, `make openspec-verifier` et `openspec validate --all --strict`.
- [x] 3.3 Vérifier visuellement les onglets `Équilibrage`, `Contraintes`, `Conclusions Laurent` et `Conclusions Christophe` dans le navigateur.

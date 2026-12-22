# Proposition

## Pourquoi

Dans les onglets **Conclusions Laurent** et **Conclusions Christophe**, les bénévoles n'ont besoin que des rencontres restant à conclure : afficher les matchs déjà conclus ou distinguer les statuts internes (`Proposé` / `Forcé`) surcharge le tableau. Ils doivent également pouvoir filtrer par club porteur.

## Modifications

- Masquer les rencontres déjà conclues (`statut === 'conclu'`) dans **Conclusions Laurent** et **Conclusions Christophe**.
- Agréger tous les statuts restants (`propose`, `force`, `aPlanifier`) sous un unique badge **`Non conclu`**.
- Remplacer le filtre `Statut` par un filtre **`Club porteur`** (`La Chapelaine`, `Porterie`, `Treillières`).

## Capacités

### Nouvelles capacités

_Aucune._

### Capacités modifiées

- `planification/calendrier-annuel-sheets` : mise à jour de l'exigence sur les onglets `Conclusions Laurent` et `Conclusions Christophe`.

## Impact

- `js/planification/rendu-calendrier.js` : `filtrerMatchsConclusions` et `rendreConclusionsHtml`.
- `js/planification/planification-app.js` : `etat.filtresConclusions`.
- `css/style.css` : style `.planif-statut-badge--non-conclu`.
- `docs/planification.md` : documentation mise à jour.

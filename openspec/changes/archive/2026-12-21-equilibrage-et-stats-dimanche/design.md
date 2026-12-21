# Design

## Context

Le module `Planification` (`#module-planification`) expose 6 sous-onglets dont `equite` (« Équité salles Alliance ») et `ligne3` (« Configuration Ligne 3 »). Le calcul du tableau d'équité (`calculerBilanEquiteSalles` dans `js/planification/modele-calendrier.js`) filtrait jusqu'ici sur `c.estAlliance`, excluant les équipes propres Chapelaine, Porterie et École de hand.

## Goals / Non-Goals

**Goals:**
- Simplifier les libellés visibles (`Équilibrage` et `Contraintes`) sans casser les identifiants internes DOM/JS.
- Afficher pour chacune des 25 équipes le nombre de matchs le dimanche (domicile réalisé, domicile proposé/forcé, extérieur, total hors reports) dans l'onglet `Équilibrage`.

**Non-Goals:**
- Ne pas modifier les règles du solveur ni la pondération des contraintes.
- Ne pas renommer les identifiants `data-planif-tab="equite"` / `data-planif-tab="ligne3"` ni les IDs de panneaux HTML.

## Decisions

- **Extension de `calculerBilanEquiteSalles`** : suppression du filtre `c.estAlliance` et ajout des champs `estAlliance: Boolean(col.estAlliance)` et `dimanche: { domicileRealise, domicilePropose, domicile, exterieur, total }`, calculés en excluant `evt.statut === 'report'`.
- **Rendu dans `rendreEquiteHtml`** :
  - Colonnes : `Collectif`, `La Coutancière`, `Jean Jahan`, `Olympie`, `Écart salles`, `Dimanche à domicile`, `Dimanche à l'extérieur`.
  - L'indicateur `Écart salles` (`Δ …`) n'est affiché que lorsque `b.estAlliance && b.sallesAutorisees.length > 1` (sinon `—`).
  - Les deux colonnes `Dimanche à domicile` (`domicile` en gras + `(X réel + Y prop.)`) et `Dimanche à l'extérieur` (`exterieur` en gras) sont affichées pour toutes les équipes.
- **Compatibilité hors-ligne** : aucun impact sur le schéma de persistance `localStorage` ni sur `_Config_Planification` (les statistiques sont recalculées à la volée depuis le modèle).
- **Identification du club porteur et onglets de conclusions** :
  - Chaque colonne déclare `clubPorteur` (`'treillieres'` pour `SM-2` et `U19M-2` / club GestHand `6244085`, `'porterie'` pour les collectifs `6244021`, `'chapelaine'` pour `6244038`), complété automatiquement dans `normaliserConfigurationChargee`.
  - `detecterClubPorteur(sousMatchs, colonne)` confirme le porteur depuis le CSV (`Num rec` / `club rec`) et expose `estPorteParTreillieres` sur chaque événement.
  - `filtrerMatchsConclusions` et `rendreConclusionsHtml` alimentent `Conclusions Laurent` (`coutanciere` hors `estPorteParTreillieres`) et `Conclusions Christophe` (`jahan` tous collectifs), avec filtres statut/semaine/collectif et ouverture de la modale au clic.

## Risks / Trade-offs

- **Allongement du tableau `Équilibrage`** : le passage des collectifs Alliance aux 25 équipes reste fluide dans `.planif-table-scroll` sans dégrader les performances.

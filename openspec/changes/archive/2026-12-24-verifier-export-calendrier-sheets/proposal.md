# Proposition

## Pourquoi

Dans le module `Planification`, le bouton **Charger depuis Google Sheets** ne relit actuellement que le JSON technique `_Config_Planification` et les notes de la colonne `A` : les écarts éventuels entre le calendrier de l'application et la grille visuelle du classeur dédié d'import (`SPREADSHEET_ID_IMPORT_PLANIFICATION`) passent donc inaperçus. Un mode de vérification visuelle permet de détecter immédiatement toute cellule dont la journée, l'horaire ou le lieu ne concorde pas.

## Modifications

- Ajouter dans la vue **Calendrier saisonnier** un bouton **Vérifier l'export** (accompagné d'un bouton **Fermer vérification** une fois actif) qui lit la grille visuelle complète (`B4:Z…`) du classeur dédié d'import (`18vH-lYEBX54Uu2dZc2Iv6q0n1yfZNN0_OfUCf0Oua88`) via l'API Google Sheets v4.
- Comparer chaque cellule entre la planification locale et celle lue dans le Google Sheet sur les trois critères : **journée** (`samedi` / `dimanche`), **horaire** (normalisé en minutes) et **lieu** (salle déduite de la couleur de fond selon la palette ligne `48` et `ext`/`dom`), y compris les matchs présents d'un seul côté ou barrés (reportés).
- Marquer de façon très visible chaque cellule en écart dans la matrice (bordure rouge vif, pastille `⚠` / `!`, infobulle détaillée `Appli` vs `Sheet`), ajouter un bandeau de synthèse, une option de filtre **Écarts uniquement** et un encadré comparatif dans la modale de détail d'une cellule.
- Conserver la grille lue en mémoire tant que le mode vérification est actif afin de recalculer instantanément les alertes après toute modification, forçage ou inversion sans nouvel appel réseau.
- Basculer **Conclusions Laurent** sur les matchs à domicile non conclus **portés par La Chapelaine** (`clubPorteur === 'chapelaine'`, toutes salles) et **Conclusions Christophe** sur ceux **portés par Porterie** (`clubPorteur === 'porterie'`, toutes salles), avec colonne et filtre **Salle** unifiés sur les trois onglets de conclusions.
- Afficher une **alerte de validation préalable** bien visible sur tout match prévu à **Olympie** (bandeau au-dessus du tableau, badge **`⚠ À valider (Olympie)`**, surlignage de ligne, encadré en modale et mention dans l'export CSV).

## Capabilities

### New Capabilities

_Aucune._

### Modified Capabilities

- `planification/calendrier-annuel-sheets` : ajout de l'exigence de vérification visuelle de conformité du calendrier saisonnier par rapport au classeur Google Sheets d'import.

## Impact

- `index.html` : boutons **Vérifier l'export** / **Fermer vérification**, option **Écarts uniquement** dans le filtre statut et bandeau de synthèse dans `#planif-panel-calendrier`.
- `js/planification/sheets-planification.js` : lecture de la grille visuelle (`formattedValue` + `effectiveFormat`), extraction lieu/jour/horaire/report et comparaison structurée `comparerPlanificationAvecSheets`.
- `js/planification/rendu-calendrier.js` : affichage des marqueurs d'alerte sur les cellules en écart (y compris cellules vides/surcharges), infobulle comparative et filtre `ecarts`.
- `js/planification/planification-app.js` : état en mémoire du mode vérification (`grilleVerifSheet`, `ecartsSheet`, `horodatageVerifSheet`), bandeau, recalcul temps réel et encadré d'écart dans la modale.
- `css/style.css` : styles contrastés de `.planif-td--ecart-sheet`, de la pastille d'alerte et du bandeau de vérification.
- `docs/planification.md` : documentation du mode vérification d'export.
- Architecture 100 % côté client conservée, zéro backend, zéro étape de build et zéro dépendance CDN supplémentaire.

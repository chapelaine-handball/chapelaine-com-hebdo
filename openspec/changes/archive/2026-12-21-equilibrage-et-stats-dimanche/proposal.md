# Proposition

## Pourquoi

Les libellés de sous-onglets « Équité salles Alliance » et « Configuration Ligne 3 » du module `Planification` sont longs et peu intuitifs. Par ailleurs, l'onglet d'équilibrage n'affichait que les collectifs en Alliance et ne permettait pas de suivre la répartition des matchs joués le dimanche pour chaque équipe du club.

## Modifications

- Renommer le sous-onglet `Équité salles Alliance` en **`Équilibrage`** (en conservant l'identifiant interne `equite`).
- Renommer le sous-onglet `Configuration Ligne 3` en **`Contraintes`** (en conservant l'identifiant interne `ligne3`), ainsi que le titre de son éditeur et les infobulles associées.
- Étendre le tableau de l'onglet `Équilibrage` à l'ensemble des 25 équipes du club (Alliance, Chapelaine pure, Porterie pure et École de hand) et ajouter deux colonnes distinctes : **`Dimanche à domicile`** (avec détail réel + proposé) et **`Dimanche à l'extérieur`** (hors reports).
- Ajouter deux nouveaux sous-onglets de suivi des conclusions :
  - **`Conclusions Laurent`** : tous les matchs à domicile jouant à `La Coutancière` hors équipes portées par Treillières (`SM-2`, `U19M-2` / club `6244085`) ;
  - **`Conclusions Christophe`** : tous les matchs à domicile jouant à `Jean Jahan`.

## Capacités

### Nouvelles capacités

_Aucune._

### Capacités modifiées

- `planification/calendrier-annuel-sheets` : renommage des sous-onglets `Équilibrage` et `Contraintes`, extension du tableau `Équilibrage` à toutes les équipes et ajout de la statistique `Matchs dimanche`.

## Impact

- `index.html` : libellés des sous-onglets `Équilibrage` et `Contraintes`, commentaires et texte d'aide.
- `js/planification/config-defaut.js` : ajout du champ `clubPorteur` sur les 25 colonnes et normalisation au chargement.
- `js/planification/modele-calendrier.js` : extension de `calculerBilanEquiteSalles` à toutes les colonnes, calcul de `dimanche`, et détection de `clubPorteur` / `estPorteParTreillieres`.
- `js/planification/rendu-calendrier.js` : mise à jour de `rendreEquiteHtml`, du titre de `rendreEditeurLigne3Html`, des infobulles de `rendreMatriceHtml`, et ajout de `filtrerMatchsConclusions` / `rendreConclusionsHtml`.
- `js/planification/planification-app.js` et `css/style.css` : branchement et styles des onglets `Conclusions Laurent` et `Conclusions Christophe`.
- `docs/planification.md` : mise à jour de la documentation.
- Aucune modification d'architecture : 100 % côté client (Vanilla ES Modules, sans backend ni build).

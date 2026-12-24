# Spec Delta

## ADDED Requirements

### Requirement: Navigation regroupée en 5 vues principales et barre d'actions épurée dans Planification
Le module `Planification` SHALL regrouper ses écrans en **5 vues principales** (`Calendrier`, `Équilibrage`, `Conclusions`, `Kifekoi`, `Paramètres`). `Conclusions` regroupe les 3 vues (`Laurent · Chapelaine`, `Christophe · Porterie`, `Treillières · Olympie`) avec compteurs ; `Paramètres` regroupe `Contraintes`, `Week-ends & Salles` et `Règles du moteur`. La barre d'actions place les outils secondaires dans un menu `Outils & données` et replie la légende ligne `48` par défaut.

#### Scenario: Consultation des 3 vues de conclusions via le sélecteur segmenté
- **WHEN** l'utilisateur ouvre l'onglet `Conclusions` puis bascule entre `Laurent · Chapelaine`, `Christophe · Porterie` et `Treillières · Olympie`
- **THEN** chaque bouton affiche le compteur de matchs non conclus correspondant et affiche le tableau associé sans quitter la vue `Conclusions`

#### Scenario: Raccourcis de la matrice vers les sous-onglets de Paramètres
- **WHEN** l'utilisateur clique sur une cellule de ligne `3` ou sur un en-tête de semaine dans la matrice `Calendrier`
- **THEN** l'application active la vue `Paramètres` en ouvrant respectivement le sous-onglet `Contraintes` ou `Week-ends & Salles`

#### Scenario: Accès aux actions secondaires et à la légende repliable
- **WHEN** l'utilisateur ouvre le menu `Outils & données` ou déplie le bloc `Légende calendrier (ligne 48)` dans `Calendrier`
- **THEN** les actions secondaires (`Effacer propositions auto`, `Importer CSV`, `Export JSON`, `Import JSON`, `Réinitialiser`) et la légende complète deviennent accessibles sans encombrer la vue par défaut

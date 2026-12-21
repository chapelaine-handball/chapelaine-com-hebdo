# Proposition

## Pourquoi

Après la proposition automatique, l'utilisateur doit souvent échanger deux matchs qui démarrent à la même heure (par exemple pour changer de salle) sans libérer puis forcer chaque créneau à la main, ce qui est long et expose à des collisions.

## Modifications

- Ajouter dans la modale d'un match du module `Planification` une action **Inverser** avec un autre match du même week-end ayant le même horaire de coup d'envoi.
- L'inversion échange la salle et le jour des deux matchs, après évaluation de toutes les contraintes sur le créneau de chacun (non-chevauchement recalculé avec les durées, Porterie, indisponibilités, plages de catégorie).
- Les contraintes non forçables bloquent ; les contraintes forçables exigent un commentaire justificatif. Les deux matchs deviennent des décisions forcées commentées.
- Un match conclu n'est jamais inversable.

## Capacités

### Nouvelles capacités

_Aucune._

### Capacités modifiées

- `planification/moteur-conclusions` : ajout de l'inversion de deux matchs de même horaire.

## Impact

- `js/planification/moteur-planification.js` : `listerInversionsPossibles`, `validerEtCreerInversion`.
- `js/planification/planification-app.js` : section d'inversion dans la modale.
- `docs/planification.md` : documentation.

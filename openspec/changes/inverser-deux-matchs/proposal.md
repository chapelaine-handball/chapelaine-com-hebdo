# Proposition

## Pourquoi

Après la proposition automatique, l'utilisateur doit souvent échanger les créneaux (salle et horaire) de deux matchs sans libérer puis forcer chaque créneau à la main, ce qui est long et expose à des collisions.

## Modifications

- Ajouter dans la modale d'un match du module `Planification` une action **Inverser** avec un autre match du même week-end : le match A prend la salle, le jour et l'horaire de coup d'envoi du match B, et inversement.
- L'inversion échange salle, jour et horaire des deux matchs, après évaluation de toutes les contraintes sur le créneau de chacun (non-chevauchement recalculé avec les durées, Porterie, indisponibilités, plages de catégorie).
- Les contraintes non forçables bloquent ; les contraintes forçables exigent un commentaire justificatif. Les deux matchs deviennent des décisions forcées commentées.
- Un match conclu n'est jamais inversable.
- Rendre les lignes de l'onglet `Kifekoi` cliquables pour ouvrir cette même modale (modification, forçage et inversion) directement depuis la vue kifekoi.

- Corriger trois anomalies : commentaires de forçage/inversion exportés à tort en notes Google Sheets, impossibilité de supprimer un forçage en décochant la case, et historique Olympie masqué (« — ») dans le tableau d'équité pour les collectifs dont Olympie n'est plus une salle automatique (ex. `U19M-2`).

## Capacités

### Nouvelles capacités

_Aucune._

### Capacités modifiées

- `planification/moteur-conclusions` : ajout de l'inversion de deux matchs de même horaire.

## Impact

- `js/planification/moteur-planification.js` : `listerInversionsPossibles`, `validerEtCreerInversion`.
- `js/planification/planification-app.js` : section d'inversion dans la modale.
- `docs/planification.md` : documentation.

# Design

## Context

Le forçage unitaire (`validerEtCreerForcage`) refuse tout créneau occupé : échanger deux matchs exige aujourd'hui de libérer l'un, de forcer l'autre, puis de re-forcer le premier.

## Goals / Non-Goals

**Goals:** échanger en une action le créneau complet (salle, jour, horaire) de deux matchs, en réutilisant le registre de contraintes.

**Non-Goals:** échanger des matchs de week-ends différents ou déplacer un match conclu.

## Decisions

- **Éligibilité** (`listerInversionsPossibles`) : même semaine, à domicile, statut `propose` ou `force`, salle/jour/horaire renseignés, et créneau différent (salle, jour ou horaire). L'échange porte sur la salle, le jour et l'horaire.
- **Validation** (`validerEtCreerInversion`) : chaque match est évalué sur le créneau de l'autre via `validerEtCreerForcage`, l'autre match étant simulé à son nouveau créneau pour que le non-chevauchement tienne compte des durées différentes. Une violation non forçable bloque ; toute violation forçable impose un commentaire.
- **Résultat** : deux décisions `force` dont le commentaire commence par `Inversion avec <collectif>`, enregistrées de façon atomique (les deux ou aucune).
- **Interface** : formulaire dans la modale de cellule, affiché uniquement s'il existe au moins un candidat. Les lignes de l'aperçu `Kifekoi` portent `data-cle` et ouvrent cette même modale par délégation de clic.

## Risks / Trade-offs

- Les durées différentes peuvent provoquer un chevauchement avec un troisième match → détecté par le non-chevauchement, inversion refusée avec message explicite.

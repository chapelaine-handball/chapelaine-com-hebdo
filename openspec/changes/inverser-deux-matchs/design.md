# Design

## Context

Le forçage unitaire (`validerEtCreerForcage`) refuse tout créneau occupé : échanger deux matchs exige aujourd'hui de libérer l'un, de forcer l'autre, puis de re-forcer le premier.

## Goals / Non-Goals

**Goals:** échanger en une action deux matchs de même horaire de coup d'envoi, en réutilisant le registre de contraintes.

**Non-Goals:** échanger des matchs d'horaires différents, d'autres week-ends, ou déplacer un match conclu.

## Decisions

- **Éligibilité** (`listerInversionsPossibles`) : même semaine, à domicile, statut `propose` ou `force`, salle/jour/horaire renseignés, même `horaireEffectif`, et salle ou jour différent. L'échange porte sur la salle et le jour ; l'horaire reste identique.
- **Validation** (`validerEtCreerInversion`) : chaque match est évalué sur le créneau de l'autre via `validerEtCreerForcage`, l'autre match étant simulé à son nouveau créneau pour que le non-chevauchement tienne compte des durées différentes. Une violation non forçable bloque ; toute violation forçable impose un commentaire.
- **Résultat** : deux décisions `force` dont le commentaire commence par `Inversion avec <collectif>`, enregistrées de façon atomique (les deux ou aucune).
- **Interface** : formulaire dans la modale de cellule, affiché uniquement s'il existe au moins un candidat.

## Risks / Trade-offs

- Les durées différentes peuvent provoquer un chevauchement avec un troisième match → détecté par le non-chevauchement, inversion refusée avec message explicite.

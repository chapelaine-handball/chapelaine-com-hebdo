# Spec Delta

## MODIFIED Requirements

### Requirement: Résolution prioritaire des poules de championnat
Le système SHALL résoudre en priorité le nom court d'un collectif par correspondance exacte sur le code de poule GestHand (`num poule`) pour les championnats de Phase 1 et de Phase 2 (`2026/2027`), avec désambiguïsation par le nom de l'équipe du club lorsqu'une même poule regroupe plusieurs équipes du club.

#### Scenario: Poule de championnat connue
- **WHEN** une ligne CSV possède un `num poule` présent dans le référentiel de Phase 1 (ex. `M62000201G`)
- **THEN** le nom de collectif affiché est le libellé configuré correspondant (`SM-1`)

#### Scenario: Poule de championnat Phase 2 connue
- **WHEN** une ligne CSV possède un `num poule` de Phase 2 (`M624400032`, `M624401002`, `M624402022`, `M624430022`, `M624430052`, `M624445042`, `M624445052`, `F624450012`, `F624450022`, `M624455002`, `M624455092`, `F624460052`, `F624460012`, `M624465082`, `M624465102`, `F624470042`, `Z624470032`, `Z624470072` ou `Z624470062`)
- **THEN** le système résout le libellé court correspondant (`SM-2`, `SM-3`, `SM-4`, `U19M-1`, `U19M-2`, `U16M-1`, `U16M-2`, `U15F-1`, `U15F-2`, `U14M-1`, `U14M-2`, `U13F-1`, `U13F-2`, `U12M-1`, `U12M-2`, `U11F-1`, `U11M-1`, `U11M-2` ou `U11M-Porterie`)

#### Scenario: Poule partagée par deux équipes du club
- **WHEN** une ligne CSV possède un `num poule` partagé entre La Chapelaine et Porterie (ex. `Z624470051`)
- **THEN** le nom de collectif affiché distingue chaque équipe selon le nom de notre équipe dans la rencontre (`U11M-2` ou `U11M-Porterie`)

## ADDED Requirements

### Requirement: Résolution des tournois École de hand
Lorsqu'une ligne CSV appartient à une compétition `ecole de hand feminine - 44` ou `ecole de hand mixte - 44` (y compris les codes `F624485*` et `Z624485*`), le système SHALL résoudre le collectif respectivement vers `Ecole-F` ou `Ecole-M`.

#### Scenario: Tournoi École de hand féminine ou mixte
- **WHEN** une rencontre appartient à la compétition `ecole de hand feminine - 44` (ex. `F62448512P`) ou `ecole de hand mixte - 44` (ex. `Z62448549P`)
- **THEN** le nom de collectif résolu est respectivement `Ecole-F` ou `Ecole-M`

# Proposition

## Pourquoi

Aujourd'hui, le club suit la planification saisonnière et la conclusion des matchs à domicile dans un fichier Excel manuel (`calendrier 26_27.xlsx`), déconnecté des exports GestHand et du classeur Google Sheets utilisé pour le *kifekoi*. Cela rend pénibles l'équilibrage des salles entre les clubs de l'Alliance, le respect des contraintes horaires/kilométriques par catégorie et la proposition cohérente des créneaux de matchs encore non conclus.

## Modifications

- Ajouter un nouveau module SPA **Planification** (`#module-planification` dans `index.html`, code dans `js/planification/`) alimenté par défaut exclusivement par les 6 exports `assets/csv/2026-12-21_export-0.csv` à `assets/csv/2026-12-21_export-5.csv` (avec import CSV manuel complémentaire).
- Générer et afficher une matrice calendrier saisonnière (septembre à juin) reproduisant la structure et le code visuel de `calendrier 26_27.xlsx` (lignes 1 à 3 et légende lignes 47–48 : couleurs d'alliance, fond gris extérieur `#D8D8D8`, fond blanc domicile équipe propre Chapelaine, `#00B050` Alliance La Chapelle, `#8DB3E2` / `#4F81BD` Alliance Porterie, `#B2A1C7` Alliance Treillières, `#FBD4B4` vacances scolaires, bordure noire épaisse sur les conclusions envoyées, préfixe `[V]` si maillot visiteur vert, texte rouge + `d ` le dimanche, texte bleu `#548DD4` pour la Coupe, texte barré pour les reports).
- Offrir une configuration éditable de la ligne 3 par catégorie/collectif (taille de ballon, format de match, durée de créneau salle, plages horaires samedi/dimanche, règles selon la distance kilométrique `<= 50 km`, `50–120 km`, `> 120 km`, et salles partenaires autorisées) ainsi qu'une configuration des week-ends spéciaux (Coupe, Report/Relâche `R`, `C/R`, `C*/R`, Vacances, Finale) déclinable par catégorie (cas des week-ends mixtes type lignes 33, 37 et 38) et des indisponibilités ponctuelles de salle (`Volley`, `BAD`…).
- Intégrer un moteur évolutif de proposition de conclusions pour les matchs à domicile non conclus, **exécuté automatiquement par défaut dès le chargement** :
  - verrouillage strict des matchs déjà conclus ;
  - exclusivité de `Jean Jahan` pour les équipes et plateaux propres à Porterie (`U11 Mixte Porterie`, plateaux reçus par Porterie) ;
  - restriction stricte du solveur automatique aux seules salles `La Coutancière` et `Jean Jahan` (jamais `Olympie` ni `Mazaire` automatiquement), en **favorisant `La Coutancière` dès qu'elle est disponible** pour les autres collectifs, avec arbitrage d'équité des salles Alliance lors du débordement vers `Jean Jahan` ;
  - interdiction de planifier automatiquement les plateaux `École de hand` le samedi après-midi (`ecole_hand_hors_samedi_apres_midi`, contrainte dure forçable avec commentaire) ;
  - priorité au samedi (`13h30` jusqu'à `21h00` dernier coup d'envoi), ordre du plus jeune au plus âgé (`U11` à `U19`), regroupement de deux matchs Séniors consécutifs lorsque possible (paire féminine, paire masculine, ou mixte à défaut) ;
  - dimanche à partir de `10h00` jusqu'à `17h00` (avec pause méridienne configurable), et demande explicite de confirmation à l'utilisateur avant d'avancer le début du dimanche à `09h00` en cas de débordement ;
  - replanification forcée par contrainte avec saisie obligatoire d'un commentaire justificatif affiché dans l'interface et exporté en note de cellule Google Sheets, **interdisant tout forçage sur un créneau déjà occupé** tant que celui-ci n'a pas été explicitement libéré au préalable ;
  - architecture modulaire par registre de règles permettant de faire évoluer, pondérer ou désactiver les contraintes au fil des tests.
- Mettre en place une synchronisation bidirectionnelle avec le même classeur Google Sheets que le *kifekoi* (`GOOGLE_CONFIG.spreadsheetId`) via un onglet visuel `Calendrier 26-27` et un onglet technique `_Config_Planification`, complétée par un repli hors-ligne (`localStorage` + import/export JSON).
- Compléter le référentiel `js/com-hebdo/competitions.js` avec les codes de poules Phase 2 (janvier–mai 2027) et les compétitions `École de hand` présents dans `assets/csv/2026-12-21_export-*.csv`.

## Capacités

### Nouvelles capacités

- `planification/calendrier-annuel-sheets` : chargement par défaut des CSV `2026-12-21_export-*.csv`, affichage matriciel fidèle au code visuel de la ligne 48, configuration éditable de la ligne 3 et des week-ends spéciaux par catégorie, et synchronisation bidirectionnelle avec le classeur Google Sheets partagé (avec repli hors-ligne).
- `planification/moteur-conclusions` : proposition automatique et évolutive de conclusions (salle, jour, horaire) pour les matchs à domicile non conclus avec verrouillage des conclus, équité des salles Alliance, règles d'ordonnancement jeunes/Séniors, gestion du débordement dominical (`10h00` puis confirmation `09h00`) et forçage manuel avec commentaire obligatoire.

### Capacités modifiées

- `plateforme/navigation-spa` : ajout de l'onglet et du conteneur `#module-planification` dans la barre de navigation principale et initialisation indépendante du module `Planification`.
- `com-hebdo/resolution-equipes` : ajout des codes de poules de Phase 2 (championnats 2027) et des règles de résolution des tournois `École de hand` (`Ecole-F`, `Ecole-M`).

## Impact

- `index.html`, `css/style.css`, `js/app.js` : ajout de l'onglet `Planification`, de son conteneur `#module-planification`, de ses styles (matrice, codes couleurs ligne 48, éditeurs, modales) et de son initialisation.
- `js/planification/` *(nouveau dossier)* : `planification-app.js`, `config-defaut.js`, `modele-calendrier.js`, `regles-contraintes.js`, `moteur-planification.js`, `rendu-calendrier.js`, `sheets-planification.js`.
- `js/com-hebdo/competitions.js` : ajout des `num poule` Phase 2 et des règles `École de hand`.
- `js/com-hebdo/google-sheets.js` : exposition/partage du jeton OAuth2 pour éviter une double authentification lors de la synchronisation du calendrier.
- `js/frais-km/distances-clubs.js` : réutilisation en lecture seule pour estimer la distance des adversaires (`<= 50 km`, `50–120 km`, `> 120 km`).
- `docs/planification.md` *(nouveau)*, `docs/architecture.md`, `README.md`, `AGENTS.md` : mise à jour de la documentation.
- Aucun backend, aucun bundler ni dépendance `npm` supplémentaire ; l'architecture 100 % côté client (Vanilla ES Modules + CDN existants) est intégralement préservée.

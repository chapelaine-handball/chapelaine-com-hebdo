# Conception

## Contexte

Voir `proposal.md` pour la motivation fonctionnelle. Actuellement dans `js/com-hebdo/visuel-renderer.js` :
- `renderAnnonce(matchs)` regroupe les rencontres par `m.dateISO` et déclenche `telecharger('annonce-card-' + dateISO, 'annonce_' + dateISO)`, mais n'écarte pas les rencontres sans date (`dateISO === ''`) issues des matchs non conclus et suppose `DataCleaner.toISO` déjà normalisé.
- `renderResultats(resultats)` ne reçoit pas l'identifiant de semaine (`YYYY-SS`) et appelle `telecharger('carte-resultats', 'resultats')`, générant systématiquement `resultats.png`.

Le projet fonctionne à 100 % côté client en JavaScript ES Modules natifs sans bundler ni backend, avec export PNG assuré par `html2canvas` (chargé via CDN) et contrôle qualité par Biome (`biome lint`).

## Objectifs et hors-périmètre

**Objectifs :**
- Proposer par défaut `resultats_<AAAA-MM-JJ>.png` avec la date ISO du samedi de la semaine sélectionnée dans `Visuel Résultats`.
- Garantir `annonce_<AAAA-MM-JJ>.png` avec la date ISO du jour concerné dans `Visuel Annonce` tout en ignorant proprement les matchs sans date définie.
- Préserver un comportement fiable quel que soit le fuseau horaire local du navigateur (UTC+1 / UTC+2 en France métropolitaine).

**Hors-périmètre :**
- Modification de la mise en page graphique ou des titres des cartes `Game DAY` et `Les résultats`.
- Ajout d'un champ de renommage manuel dans l'interface ou modification des règles de nommage de l'export Google Sheets.

## Décisions

### 1. Transmission explicite de la semaine à `VisuelRenderer.renderResultats`
- **Choix retenu** : étendre la signature en `VisuelRenderer.renderResultats(resultats, semaine = '')` et passer `semaine` depuis `js/com-hebdo/com-hebdo-app.js` lors du changement de semaine (`semaineSelect.value`).
- **Justification** : une semaine GestHand `YYYY-SS` peut ne contenir de résultats que le dimanche, ou comporter un match avancé/reporté ; utiliser la semaine sélectionnée garantit de calculer exactement le samedi de cette semaine ISO.
- **Repli défensif** : ajouter `VisuelRenderer.dateSamediISO(semaine, resultats = [])`. Si `semaine` est absente ou invalide (appel direct sans argument), déduire le samedi de la semaine à partir du premier `r.dateISO` disponible dans `resultats` (`d.setDate(d.getDate() + (6 - (d.getDay() || 7)))`) ; en dernier recours, conserver `'resultats'` sans suffixe pour éviter un nom de fichier invalide (`resultats_.png`).
- **Alternative écartée** : déduire la date uniquement depuis `resultats[0].dateISO` (échouerait à nommer avec le samedi si le premier résultat a eu lieu un dimanche ou en semaine).

### 2. Calcul ISO 8601 du samedi et formatage en heure locale
- **Choix retenu** : calculer le samedi de la semaine `YYYY-SS` via la référence ISO 8601 du 4 janvier en heure locale (`new Date(annee, 0, 4)`, `jourIso = date.getDay() || 7`, `date.setDate(date.getDate() - (jourIso - 1) + (numSemaine - 1) * 7 + 5)`), puis formater avec `getFullYear()`, `String(getMonth() + 1).padStart(2, '0')` et `String(getDate()).padStart(2, '0')`.
- **Justification** : cohérence exacte avec `getSamediDate` (`com-hebdo-app.js`) et `getSamediSemaine` (`data-extractor.js`), tout en évitant le décalage d'un jour provoqué par `date.toISOString().slice(0, 10)` sur une date locale à minuit en UTC+1/+2.

### 3. Filtrage des matchs sans date dans `Visuel Annonce` et normalisation `toISO`
- **Choix retenu** : dans `VisuelRenderer.renderAnnonce(matchs)`, filtrer d'entrée `const matchsDates = (matchs || []).filter((m) => Boolean(m.dateISO));` avant le test d'état vide et le regroupement par `dateISO`. Parallèlement, normaliser `DataCleaner.toISO(dateStr)` dans `js/com-hebdo/data-cleaner.js` (`trim()`, vérification de 3 segments et `padStart(2, '0')` sur jour et mois).
- **Justification** : évite de générer une fausse carte `annonce_.png` lorsqu'un fichier programme contient des matchs non définis (`le` vide) et garantit un format `AAAA-MM-JJ` homogène même si un CSV contient des dates sans zéro initial.
- **Alternative écartée** : filtrer uniquement au niveau du clic de téléchargement (laisserait une carte vide/incorrecte visible dans l'onglet).

### 4. Repli hors-ligne / CDN `html2canvas`
- Le mécanisme existant `VisuelRenderer.telecharger` continue d'alerter proprement si `html2canvas` (CDN externe) n'est pas chargé, sans changement d'architecture réseau.

## Risques et compromis

- **[Risque] Appel à `renderResultats(resultats)` sans le paramètre `semaine`** → Mitigé par la valeur par défaut `semaine = ''` et la déduction automatique du samedi depuis `resultats[].dateISO`, puis repli sur `'resultats'`.
- **[Risque] Décalage de fuseau horaire lors de la conversion en `AAAA-MM-JJ`** → Mitigé en formatant explicitement les composantes locales (`getFullYear`, `getMonth`, `getDate`) au lieu de `toISOString()`.
- **[Risque] Semaine de programme ne contenant que des matchs sans date** → Mitigé en appliquant le filtre `Boolean(m.dateISO)` avant l'affichage de `#empty-annonce`.

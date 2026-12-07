# Journal des mesures de fiabilité — Périmètre Oumayma

## 1. Informations générales

- Projet : PFE Tracker Backend
- Phase DMAIC : MEASURE
- Référence initiale : tag `v0-baseline`, commit `df92883`
- Branche de travail : `feature/oumayma-measure`
- HEAD observé : `f62ae2a196d1353f50edf987312fdcd91042968e`
- Date de consolidation : 05/12/2026
- Backend : Node.js / Express
- Base de données : MongoDB 7
- Port : 5000
- Environnement : local, avec MongoDB sous Docker
- Données : données de test

**Règle de lecture :** les résultats de la branche de travail ne doivent pas être présentés comme des résultats du baseline initial.

## 2. Démarrage et disponibilité

| ID | Contrôle | Baseline df92883 | Branche de travail | Observation |
|---|---|---|---|---|
| F-01 | Démarrage du backend | Échec sous Linux | Démarrage réussi | Le baseline présente une différence de casse dans l'import `sprint.js` / `Sprint.js` |
| F-02 | Disponibilité HTTP GET / | Non consolidé | HTTP 200 lors de 3 essais sur 3 | Réponse `{"message":"YES!"}` |
| F-03 | Disponibilité Swagger | Non consolidé | Accessible | Interface disponible sur `/api-docs` |
| F-04 | Route `/health` | Absence de route signalée | HTTP 404 | Aucun endpoint de santé `/health` disponible |
| F-05 | Route inexistante | Non consolidé | HTTP 404 | Réponse attendue pour une route inconnue |

## 3. Gestion des erreurs et authentification

Contrôles effectués sur la branche `feature/oumayma-measure`.

| Scénario | Résultat observé | Interprétation |
|---|---|---|
| Requête protégée sans JWT | HTTP 401 | Rejet contrôlé |
| JWT malformé | HTTP 500 | Erreur interne au lieu d'une erreur d'authentification contrôlée |
| JWT expiré | HTTP 500 | Erreur interne au lieu d'une erreur d'authentification contrôlée |
| JWT valide associé à un utilisateur inexistant | HTTP 404 | Utilisateur introuvable |
| Route inexistante | HTTP 404 | Ressource ou route non trouvée |

Deux réponses HTTP 500 évitables ont donc été observées pour les cas de JWT malformé et expiré.

Cause technique suspectée : `jwt.verify()` dans `middlewares/auth.js` transmet les erreurs au gestionnaire global, qui les traite comme des erreurs internes.

Cette cause reste une hypothèse à analyser pendant la phase ANALYZE. Aucun correctif n'est appliqué pendant MEASURE.

Preuves :
- `tests/api/fiabilite.postman_collection.json`
- `docs/mesures/branche-travail/fiabilite/newman/collection-newman.json`

## 4. Tests API avec Newman

- Outil : Newman 6.2.3
- Requêtes exécutées : 5
- Assertions réussies : 5
- Assertions échouées : 0
- Durée totale : 454 ms
- Temps moyen : 18 ms
- Minimum : 9 ms
- Maximum : 26 ms

Attention : les assertions Newman vérifient les comportements définis dans la collection. Le fait que les assertions soient réussies ne signifie pas que le comportement métier est correct. Le HTTP 500 sur JWT malformé reste une anomalie observée.

Rapport brut : `docs/mesures/branche-travail/fiabilite/newman/collection-newman.json`

## 5. Récupération après redémarrage

Campagne réalisée sur la branche de travail.

- Service arrêté puis redémarré manuellement.
- GET `/` vérifié avant et après redémarrage.
- Service accessible après redémarrage.
- Temps de récupération observé : 2,09 secondes.
- Nombre d'essais : 1.

Cette valeur est une observation locale sur un seul essai. Elle ne constitue pas une mesure statistiquement représentative du MTTR.

## 6. Persistance après redémarrage

Vérification réalisée sur la base MongoDB de test.

- Base : `pfe_tracker_measure`
- Conteneur : `pfe-tracker-mongodb`
- Version MongoDB : 7
- Collections observées avant redémarrage : 9
- Collections observées après redémarrage : 9
- Documents observés : 0 avant et après.

Conclusion : la présence des collections a été vérifiée après redémarrage. La persistance de documents métier n'a pas été testée, car aucun document n'était présent lors de ce contrôle.

## 7. Performance — campagne complémentaire k6

Campagne réalisée sur la branche de travail, et non sur le baseline initial.

- Outil : k6 2.4.0
- Utilisateurs virtuels : 5
- Durée configurée : 1 minute
- Requêtes HTTP : 1 376
- Débit estimé : 23,17 requêtes/s
- Latence p50 : 15,94 ms
- Latence p95 : 43,64 ms
- Taux d'erreur : 0 %
- Seuil configuré : taux d'erreur inférieur à 1 %
- Seuil respecté : oui

Le débit est estimé à partir du nombre de requêtes et de l'intervalle observé de 59,39 secondes. Les latences décrivent uniquement les conditions locales de cette campagne.

Preuve : `docs/mesures/branche-travail/performance/k6-resultats.json`

## 8. Synthèse des anomalies observées

| ID | Anomalie ou limite | Constat | Suite prévue |
|---|---|---|---|
| A-01 | Démarrage du baseline sous Linux | Échec lié à la casse d'un import | Documenter et analyser |
| A-02 | JWT malformé | HTTP 500 au lieu de 401 | Analyser la gestion des erreurs |
| A-03 | JWT expiré | HTTP 500 au lieu de 401 | Analyser la gestion des erreurs |
| A-04 | Endpoint de santé | `/health` retourne 404 | Évaluer le besoin d'un endpoint de santé |
| A-05 | Persistance métier | Aucun document testé | Réaliser un scénario avec données fictives |
| A-06 | Récupération | Un seul essai de 2,09 s | Répéter les essais si nécessaire |

## 9. Limites et précautions

- Les mesures de la branche de travail ne remplacent pas les mesures du baseline.
- Les campagnes locales dépendent de la machine, de Docker, de MongoDB et des données utilisées.
- Le temps de récupération est issu d'un seul essai.
- La persistance des documents métier reste à vérifier.
- Les mesures de performance k6 n'ont pas encore été confirmées sur le baseline.
- Les anomalies observées sont conservées sans correction pendant la phase MEASURE.
- Aucun jeton, mot de passe ou secret ne doit être ajouté à ce journal.

## 10. État de consolidation

- [x] Disponibilité HTTP sur la branche de travail
- [x] Accès Swagger sur la branche de travail
- [x] Contrôles d'authentification
- [x] Scénarios Newman
- [x] Récupération après redémarrage
- [x] Vérification de la présence des collections MongoDB
- [x] Campagne k6 sur la branche de travail
- [ ] Reproduction complète des mesures sur le baseline initial
- [ ] Vérification de la persistance de documents métier
- [ ] Consolidation finale V0



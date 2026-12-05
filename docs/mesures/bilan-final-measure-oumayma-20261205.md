# Bilan final — Phase MEASURE
## Contribution : Oumayma Jouini
Projet : PFE Tracker Backend
Méthodologie : DMAIC

## 1. Objectif

La phase Measure vise à établir un état initial mesurable du backend PFE Tracker et à documenter les résultats des campagnes réalisées sur la branche de travail.

Les résultats V0 et ceux de la branche de travail sont présentés séparément afin d'éviter toute comparaison non valide.

## 2. Mesures de référence V0

### 2.1 Fiabilité et authentification

- Inscription valide : HTTP 201.
- Connexion valide : HTTP 200.
- Mot de passe incorrect : HTTP 401.
- Accès protégé sans JWT : HTTP 401.
- JWT malformé : HTTP 500 observé, anomalie candidate.
- Connexion après redémarrage : vérifiée.
- Base MongoDB isolée : 9 collections, 0 document avant et après le redémarrage.

La persistance métier complète n'a pas été évaluée.

### 2.2 Performance API

Campagne locale séquentielle : 30 requêtes mesurées par endpoint.

| Endpoint | Moyenne | P95 |
|---|---:|---:|
| GET / | 54,80 ms | 74,98 ms |
| GET /meetings | 65,55 ms | 81,80 ms |
| GET /tasks | 65,06 ms | 86,71 ms |
| GET /api/dashboard | 68,78 ms | 98,15 ms |
| GET /api/project/supervisor/all | 64,69 ms | 90,33 ms |

150 réponses sur 150 ont retourné le statut HTTP attendu.

La moyenne arithmétique des cinq moyennes est de 63,78 ms.

Ces mesures sont locales et séquentielles. Elles ne constituent pas un test de charge ni un SLA de production.

### 2.3 Couverture V0

Aucun framework de test ni fichier de test automatisé n'était présent dans la version de référence.

Conclusion : couverture V0 non mesurable. Cela ne signifie pas que la couverture est de 0 %.

## 3. Résultats sur la branche de travail

Ces résultats concernent la branche feature/oumayma-measure et ne doivent pas être présentés comme des résultats V0.

### 3.1 Tests automatisés et couverture

- 10 suites Jest.
- 107 tests réussis sur 107.
- Couverture statements : 41,14 %.
- Couverture branches : 97,87 %.
- Couverture functions : 40,90 %.
- Couverture lines : 41,14 %.

Le périmètre de couverture est limité à utils/**/*.js et validations/**/*.js. Il ne représente pas la couverture de tout le backend.

### 3.2 Tests API Newman

- 5 requêtes exécutées.
- 5 assertions réussies.
- 0 assertion échouée.
- Temps moyen : 18,2 ms.
- Minimum : 9 ms.
- Maximum : 26 ms.

Le test du JWT malformé attendait HTTP 500. L'assertion réussie ne signifie donc pas que le comportement est conforme à l'objectif de fiabilité HTTP 401.

### 3.3 Performance k6

Campagne locale avec 5 utilisateurs virtuels pendant une minute.

- 1 376 requêtes HTTP rapportées par k6.
- 1 375 points de mesure http_req_duration.
- Moyenne : 18,41 ms.
- Médiane : 15,94 ms.
- P95 : 43,64 ms.
- Maximum : 75,19 ms.
- 1 375 points http_req_failed, dont 0 échec.

Ces résultats ne sont pas directement comparables à la campagne V0, qui utilisait 30 requêtes séquentielles par endpoint.

## 4. Indicateur DORA — proxy exploratoire

En l'absence d'horodatages de déploiement en production, le Lead Time for Changes DORA réel n'est pas calculable.

Une mesure proxy commit → merge a été réalisée sur trois commits :

- 29 min 37 s.
- 13 min 11 s.
- 5 min 27 s.

Moyenne : 16 min 05 s.
Médiane : 13 min 11 s.

Cette mesure représente un délai d'intégration Git, et non le délai entre commit et mise en production.

## 5. Qualité en utilisation

Un questionnaire post-utilisation a recueilli 6 réponses :

- 3 développeurs.
- 1 étudiant PFE.
- 1 encadrant universitaire.
- 1 encadrant entreprise.

Les difficultés les plus citées sont :
- Messages d'erreur peu clairs : 6 réponses.
- Documentation insuffisante : 5 réponses.
- Perte de données : 5 réponses.
- Lenteur : 4 réponses.

L'échantillon est exploratoire et déclaratif. Il ne permet pas de généraliser les résultats à tous les utilisateurs.

Les simulations SUS disponibles sont des données synthétiques et ne sont pas des réponses réelles de participants. Elles ne doivent pas être utilisées comme score réel de satisfaction.

## 6. Limites de la phase Measure

- Les mesures sont effectuées dans un environnement local.
- Les campagnes V0 et branche de travail n'utilisent pas toutes le même protocole.
- La couverture automatisée ne concerne qu'une partie du backend.
- Le Lead Time for Changes DORA réel n'est pas disponible sans données de déploiement.
- Le questionnaire comporte un échantillon réduit.
- Les résultats SUS simulés ne constituent pas une validation utilisateur.
- La disponibilité observée ne constitue pas une mesure de SLA de production.

## 7. Anomalies et éléments à analyser

1. JWT malformé entraînant HTTP 500 au lieu d'une réponse contrôlée.
2. Contrôle d'accès à vérifier sur les routes Sprint et User Story.
3. Vérification de propriété du sprint à examiner dans les opérations de modification et suppression.
4. Couverture automatisée limitée à certains modules.
5. Comparabilité des mesures de performance à améliorer.
6. Absence de données de déploiement pour le DORA Lead Time for Changes.

Les constats de sécurité sont transmis au responsable Sécurité et DevSecOps.

## 8. Conclusion

La phase Measure a permis de constituer une référence V0, de mesurer plusieurs caractéristiques de fiabilité et de performance, et de documenter les premiers résultats de tests automatisés sur la branche de travail.

Les données collectées fournissent une base pour la phase Analyze, qui devra rechercher les causes des anomalies et prioriser les améliorations.

Les résultats V0, les résultats de branche et les données déclaratives sont conservés dans des catégories distinctes.

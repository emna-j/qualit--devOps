
# Plan de mesures — PFE Tracker Backend

## 1. Objectif

Ce document définit les mesures à réaliser pendant l'étape MEASURE de DMAIC afin d'établir une référence initiale (V0) de la qualité du PFE Tracker Backend.

Il précise les indicateurs, les méthodes de mesure, les outils envisagés, les preuves à conserver et les responsabilités des membres de l'équipe.

Aucun résultat n'est considéré comme mesuré avant l'exécution effective du protocole correspondant.

## 2. Périmètre et responsabilités

| Membre | Domaine | Responsabilités |
|---|---|---|
| Emna Jouini | Sécurité et DevSecOps | Vulnérabilités, contrôles de sécurité, analyse des dépendances et secrets |
| Oumayma Jouini | Tests et qualité en utilisation | Questionnaire, qualité en utilisation, fiabilité, tests unitaires et intégration, couverture |
| Mahran Ben Khamsa | Maintenabilité et industrialisation | Qualité du code, maintenabilité, industrialisation, CI/CD, infrastructure et indicateurs DevOps |

Les mesures communes sont coordonnées par l'équipe. Chaque membre conserve les preuves correspondant à son périmètre.

## 3. Mesures de qualité en utilisation

Référence : `docs/qualite-utilisation/protocole.md`

| Indicateur | Méthode de mesure | Preuve attendue | Responsable |
|---|---|---|---|
| Taux de réussite des tâches | Tâches réussies / tâches tentées × 100 | Fiches de collecte | Oumayma |
| Durée moyenne des tâches | Somme des durées / nombre de tâches réalisées | Temps relevés par scénario | Oumayma |
| Satisfaction | Moyenne des réponses à chaque question, échelle de 1 à 5 | Questionnaire et résultats | Oumayma |
| Difficultés rencontrées | Comptabilisation et classification des difficultés | Journal d'observation | Oumayma |
| Couverture du contexte | Profils et scénarios effectivement représentés | Tableau de participation | Oumayma |

Les scénarios sont définis dans le protocole de qualité en utilisation. Les scénarios non applicables sont justifiés et exclus du calcul des taux de réussite.

## 4. Mesures de fiabilité

Référence : `docs/fiabilite/modele-qualite.md`

| Sous-caractéristique | Indicateur | Méthode de mesure | Preuve attendue |
|---|---|---|---|
| Absence de défauts | Taux de réponses HTTP 5xx | Réponses 5xx / requêtes totales × 100 | Rapport de tests API |
| Absence de défauts | Nombre d'anomalies reproductibles | Comptabilisation des anomalies | Journal des anomalies |
| Disponibilité | Taux de contrôles réussis | Contrôles réussis / contrôles totaux × 100 | Journal des contrôles |
| Disponibilité | Taux de démarrages réussis | Démarrages réussis / tentatives × 100 | Journal de démarrage |
| Tolérance aux fautes | Taux de gestion correcte des erreurs | Cas correctement gérés / cas testés × 100 | Résultats des tests |
| Récupérabilité | Temps de rétablissement | Temps entre interruption et retour opérationnel | Journal de récupération |
| Récupérabilité | État après redémarrage | Vérification du service et des données | Résultats des contrôles |

Les tests de défaillance sont réalisés uniquement dans un environnement contrôlé, avec des données de test.

## 5. Tests logiciels et couverture

| Indicateur | Méthode | Outil envisagé | Preuve attendue |
|---|---|---|---|
| Résultats des tests unitaires | Tests des fonctions et composants isolés | Jest | Rapport de tests |
| Résultats des tests d'intégration | Vérification des interactions entre API, contrôleurs et base de données | Jest + Supertest | Rapport de tests |
| Couverture des lignes | Pourcentage de lignes exécutées | c8 ou outil compatible | Rapport de couverture |
| Couverture des branches | Pourcentage de branches exécutées | c8 ou outil compatible | Rapport de couverture |

Les outils et leurs versions seront confirmés avant l'exécution. Aucun outil ne sera installé ou configuré sans vérifier au préalable l'environnement du projet.

## 6. Mesures complémentaires de performance

Les mesures de performance peuvent compléter l'évaluation de la fiabilité.

| Indicateur | Méthode | Outil envisagé |
|---|---|---|
| Temps de réponse | Mesure des temps de réponse des endpoints | k6 |
| Latence p50 | Médiane des temps de réponse | k6 |
| Latence p95 | 95e percentile des temps de réponse | k6 |
| Taux d'erreur | Requêtes en erreur / requêtes totales × 100 | k6 |

Les endpoints sélectionnés, la charge appliquée et la durée des tests seront documentés afin de garantir la reproductibilité.

## 7. Organisation des preuves

Les preuves et protocoles sont organisés selon leur nature et leur version.

**Baseline V0 :**
- `docs/mesures/v0/bilan-auth-fiabilite-v0.txt`
- `docs/mesures/v0/diagnostic-couverture-v0.txt`
- `docs/mesures/v0/mesures-api-v0-20261205-150959.txt`
- docs/mesures/v0/patch-demarrage-casse-sprint.patch (correctif d'import utilisé uniquement pour démarrer le baseline lors de la mesure)

**Branche de travail :**
- `docs/mesures/bilan-measure-oumayma-20261205.md`
- `docs/mesures/branche-travail/tests/bilan-couverture.md`
- `docs/mesures/branche-travail/performance/k6-resultats.json`
- `docs/mesures/branche-travail/fiabilite/newman/collection-newman.json` (collection Postman)
- `docs/mesures/branche-travail/fiabilite/newman/rapport-execution-newman.json` (résultats d'exécution Newman)

**Contribution DORA :**
- `docs/mesures/branche-travail/dora/diagnostic-lead-time-20261205-155007.txt`
- `docs/mesures/branche-travail/dora/bilan-lead-time-proxy-20261205.md`

**Simulation SUS :**
- `docs/mesures/protocoles/qualite-utilisation/sus/sus-analyse.md`
- `docs/mesures/protocoles/qualite-utilisation/sus/simuler_analyser_sus.py`
- `docs/mesures/protocoles/qualite-utilisation/sus/sus-simulation-resultats.csv`
- `docs/mesures/protocoles/qualite-utilisation/sus/sus-simulation-rapport.md`
- `docs/mesures/protocoles/qualite-utilisation/sus/bilan-simulation-sus.md`

**Protocoles de collecte :**
- `docs/mesures/protocoles/qualite-utilisation/sus/`
- `docs/mesures/protocoles/qualite-utilisation/sus/collecte-taches.csv`
- `docs/mesures/protocoles/qualite-utilisation/sus/sus-analyse.md`

Les rapports générés par les outils, les journaux d'exécution et les fiches de collecte seront conservés avec leur date et les conditions d'exécution.

Les données personnelles, secrets, mots de passe et jetons ne doivent pas être enregistrés dans les preuves partagées.
## 8. Règles de mesure V0

1. La version V0 correspond à la référence initiale identifiée par le tag Git `v0-baseline`.
2. Les mesures sont réalisées dans un environnement documenté.
3. Les outils, versions, paramètres et conditions sont consignés.
4. Aucune correction fonctionnelle n'est intégrée avant la fin des mesures de référence.
5. Toute anomalie observée est documentée sans être corrigée pendant cette phase.
6. Une mesure non réalisée est indiquée N/A avec sa justification.
7. Les résultats doivent pouvoir être reproduits dans des conditions comparables.

## 9. État d'avancement

| Domaine | État | Preuve / Livrable |
|---|---|---|
| Questionnaire | Terminé | `docs/questionnaire/analyse.md` |
| Protocole de qualité en utilisation | Rédigé | `docs/qualite-utilisation/protocole.md` |
| Modèle de fiabilité | Rédigé | `docs/fiabilite/modele-qualite.md` |
| Plan de mesures | Défini | `docs/mesures/plan-mesures.md` |
| Préparation de l'environnement V0 | Opérationnelle | MongoDB 7, backend et Swagger vérifiés |
| Tests unitaires et d'intégration | 107/107 réussis sur feature/oumayma-measure ; aucun test automatisé réel sur le baseline | `docs/mesures/branche-travail/tests/bilan-couverture.md` |
| Couverture de code | Baseline : non mesurable ; branche de travail : 41,14 % sur utils/ et validations/ | `docs/mesures/branche-travail/tests/bilan-couverture.md` |
| Mesures de fiabilité | Contrôles réalisés sur la branche de travail ; baseline documenté | `docs/mesures/bilan-measure-oumayma-20261205.md` et `docs/mesures/v0/bilan-auth-fiabilite-v0.txt` |
| Scénarios de qualité en utilisation | Questionnaire préparé ; collecte réelle à effectuer | `docs/mesures/protocoles/qualite-utilisation/sus/` |
| Mesures de performance | V0 : 30 requêtes par endpoint en séquentiel ; branche : k6 avec 5 VUs pendant 1 minute | `docs/mesures/v0/mesures-api-v0-20261205-150959.txt` et `docs/mesures/branche-travail/performance/k6-resultats.json` |
| Consolidation des résultats V0 | À réaliser | Bilan global V0 |

Les statuts distinguent la préparation documentaire, l'exécution effective des mesures et la consolidation finale. Un protocole rédigé ne signifie pas que les résultats correspondants ont déjà été mesurés.










## Bilan consolidé de l'étape MEASURE
- `docs/mesures/bilan-measure-oumayma-20261205.md`


- Validation technique SUS : `docs/mesures/bilan-measure-oumayma-20261205.md`


- Bilan de simulation SUS : `docs/mesures/protocoles/qualite-utilisation/sus/bilan-simulation-sus.md`


## Contribution DORA — Lead Time proxy
- docs/mesures/branche-travail/dora/bilan-lead-time-proxy-20261205.md



# D2 — Catalogue des scénarios de mesure de fiabilité

## 1. Objectif

Définir les scénarios nécessaires à l'évaluation de la fiabilité du backend PFE Tracker dans le cadre de DMAIC.

Les scénarios permettent de mesurer la maturité, la disponibilité, la tolérance aux fautes et, si applicable, la récupérabilité.

## 2. Périmètre technique

| Module | Préfixe |
|---|---|
| Authentification | /api/auth |
| Meetings | /meetings |
| Reports | /reports |
| Projects | /api/project |
| Sprints | /api/project/:id/sprint |
| User Stories | /api/project/sprint/:id_sprint/userstory |
| Tasks | /tasks |
| Dashboard | /api/dashboard |
| Validations | /api/validations |

## 3. Scénarios API fonctionnels

| ID | Scénario | Endpoint | Résultat attendu | Indicateur |
|---|---|---|---|---|
| D2-01 | Vérifier l'accès au backend | GET / | HTTP 200 | REL-MAT-01 |
| D2-02 | Inscription valide | POST /api/auth/signup | HTTP 201 | REL-MAT-01 |
| D2-03 | Connexion valide | POST /api/auth/signin | HTTP 200 | REL-MAT-01 |
| D2-04 | Connexion avec mauvais mot de passe | POST /api/auth/signin | HTTP 401 | REL-TF-01 |
| D2-05 | Consulter les tâches | GET /tasks | HTTP 200 | REL-MAT-01 |
| D2-06 | Consulter une tâche existante | GET /tasks/:id_task | HTTP 200 | REL-MAT-01 |
| D2-07 | Consulter l'historique d'une tâche | GET /tasks/:id_task/history | HTTP 200 | REL-MAT-01 |
| D2-08 | Consulter les sprints | GET /api/project/:id/sprint | HTTP 200 | REL-MAT-01 |
| D2-09 | Créer un sprint valide | POST /api/project/:id/sprint | HTTP 201 | REL-MAT-01 |
| D2-10 | Consulter les User Stories | GET /api/project/sprint/:id_sprint/userstory | HTTP 200 | REL-MAT-01 |
| D2-11 | Créer une User Story valide | POST /api/project/sprint/:id_sprint/userstory | HTTP 201 | REL-MAT-01 |
| D2-12 | Consulter le dashboard entreprise | GET /api/dashboard | HTTP 200 | REL-MAT-01 |
| D2-13 | Consulter les validations d'une tâche | GET /api/validations/task/:taskId | HTTP 200 | REL-MAT-01 |

Les scénarios nécessitant des ressources existantes doivent être exécutés avec une base de test préparée.

## 4. Scénarios de gestion des erreurs

| ID | Scénario | Endpoint | Résultat attendu | Indicateur |
|---|---|---|---|---|
| ERR-01 | Requête sans JWT | GET /tasks | HTTP 401 | REL-TF-01 |
| ERR-02 | JWT malformé | GET /tasks | HTTP 401 attendu | REL-TF-01 |
| ERR-03 | Identifiant de tâche invalide | GET /tasks/:id_task | Erreur contrôlée à confirmer | REL-TF-01 |
| ERR-04 | Données invalides lors de la création d'un sprint | POST /api/project/:id/sprint | HTTP 400 selon Swagger | REL-TF-01 |
| ERR-05 | Requête après une erreur contrôlée | GET / | HTTP 200 | REL-TF-01 |

L'anomalie V0 observée pour le JWT malformé (HTTP 500) doit être conservée comme résultat initial et non corrigée avant la fin de la campagne V0.

## 5. Scénarios de démarrage et disponibilité

| ID | Scénario | Vérification | Indicateur |
|---|---|---|---|
| START-01 | Démarrage avec MongoDB disponible | Serveur démarré et endpoint de contrôle accessible | REL-MAT-02 |
| START-02 | Démarrage avec MongoDB indisponible | Absence de démarrage HTTP présenté comme réussi | REL-MAT-02 |
| AV-01 | Observation de disponibilité | Requêtes horodatées sur un endpoint de contrôle | REL-AV-01 |

## 6. Récupérabilité

| ID | Scénario | Vérification | Indicateur |
|---|---|---|---|
| REC-01 | Récupération après défaillance | Vérifier le mécanisme automatique de récupération, s'il existe | REL-RC-01 |

Si aucun mécanisme de récupération automatique testable n'existe, l'indicateur est déclaré non mesurable dans l'environnement actuel.

## 7. Conditions d'exécution

- Identifier la branche et le commit testés.
- Utiliser une base MongoDB isolée.
- Préparer les comptes et les données nécessaires.
- Conserver les journaux et les réponses HTTP.
- Distinguer les résultats V0 des résultats V1.
- Ne pas corriger le backend avant la fin des mesures V0.

## 8. Limites

Les résultats attendus issus de Swagger sont des références à vérifier par exécution. Un scénario non exécuté ne peut pas être déclaré réussi.

Les scénarios de sécurité détaillés restent dans le périmètre du responsable Sécurité et DevSecOps.

Les résultats de ce catalogue ne constituent pas des résultats de mesure : ils définissent le protocole à exécuter.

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

## 9. Résultats HTTP confirmés par les contrôleurs

| Scénario | Endpoint | Résultat confirmé |
|---|---|---|
| Consultation des sprints | GET /api/project/:id/sprint | 200, liste éventuellement vide |
| Consultation d'un sprint inexistant | GET /api/project/:id/sprint/:id_sprint | 404 |
| Création d'un sprint | POST /api/project/:id/sprint | 201 |
| Modification d'un sprint | PATCH /api/project/:id/sprint/:id_sprint | 200 |
| Suppression d'un sprint | DELETE /api/project/:id/sprint/:id_sprint | 204 |
| Création d'une User Story | POST /api/project/sprint/:id_sprint/userstory | 201 |
| Consultation des User Stories | GET /api/project/sprint/:id_sprint/userstory | 200 si présentes, 404 si aucune |
| Consultation d'une User Story inexistante | GET /api/project/sprint/:id_sprint/userstory/:id_userstory | 404 |
| Consultation des validations | GET /api/validations/task/:taskId | 200 |
| Création d'une validation | POST /api/validations | 201 |
| Décision de validation invalide | POST /api/validations | 400 |
| Validation d'une réunion | PATCH /api/validations/meeting/:id/validate | 200 |

## 10. Constats techniques à transmettre au responsable sécurité

Les constats suivants sont des observations statiques du code et doivent être vérifiés par des tests dédiés :

- Le routeur User Stories ne montre pas de middleware d'authentification.
- Les routes GET du routeur Sprint ne montrent pas de middleware d'authentification.
- Les contrôleurs updateSprint et deleteSprint récupèrent l'identifiant de l'étudiant sans vérifier la propriété du sprint ou du projet.
- Ces constats sont transmis au périmètre Sécurité et DevSecOps ; ils ne constituent pas des corrections réalisées.

## 11. Limites de validation

Les codes HTTP indiqués dans cette section sont ceux explicitement retournés par les contrôleurs pour les cas décrits. Les comportements des middlewares, des validations et des erreurs MongoDB doivent encore être confirmés par exécution.

Un résultat attendu dans ce catalogue ne signifie pas que le scénario a déjà été exécuté avec succès.

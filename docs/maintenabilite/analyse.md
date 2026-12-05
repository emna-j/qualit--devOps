# Analyse de maintenabilité (tache 1)


## Structure

Analysabilité | Comprend-on le code facilement ? | 8 | AN1 à AN8 |
| Modifiabilité | Peut-on changer le code sans tout casser ? | 9 | MO1 à MO9 |
| Modularité | Le code est-il bien découpé ? | 6 | MD1 à MD6 |
| Testabilité | Est-il facile d'écrire des tests ? | 7 | TE1 à TE7 |

## Analysabilité (comprendre le code)

| ID | Difficulté | Où (fichier / fonction) | Impact | Preuve / mesure prévue |

| AN1 | Fichier très long avec trop de responsabilités : statistiques, accès base de données, écriture de fichiers et deux gabarits HTML complets | `utils/report.js` : `calculateUserStoryStats`, `calculateSprintStats`, `calculateProjectStats`, `generateSprintHtml`, `generateProjectHtml`, `fetchSprintData`, `fetchProjectData`, `saveHtmlFile` | Il faut tout lire pour corriger un bug | Lizard (taille et CCN par fonction), SonarQube |

| AN2 | Nommage des champs mélangeant français et anglais | `models/userStory.js` (`nom`, `priorite`), `models/reportVersion.model.js` (`fichier`, `dateDepot`), `models/reportHTML.model.js` (`chemin`, `typeHTML`, `dateGeneration`) face à `title`, `status`, `datePlanned` ailleurs | Impossible de deviner le nom d'un champ | Revue de code (inventaire des champs) |

| AN3 | Casse incohérente d'un champ | `models/userStory.js` : champ `Tasks` (majuscule) alors que les autres sont en camelCase | Erreurs de frappe, confusion avec `userStory.tasks` utilisé dans `utils/report.js` et `controllers/ValidationController.js` | Revue de code |

| AN4 | Valeurs de statut différentes selon les modèles | UserStory : `todo / in_progress / done` ; Task : `ToDo / InProgress / Standby / Done` ; Sprint : `planned / in progress / completed / cancelled` ; TaskValidation : `VALIDATED / INVALIDATED` | Comparaisons de chaînes fausses, difficulté à raisonner sur les états | Revue de code (inventaire des enums) |

| AN5 | Noms de fichiers sans convention | `models/userStory.js` et `models/Project.js` ; `controllers/ValidationController.js`, `controllers/meetingController.js`, `controllers/reports.controller.js`, `controllers/task.js` ; `routes/meetingRoutes.js`, `routes/reports.routes.js` ; `validations/reports.validation.js` face à `validations/taskValidation.js` ; `models/TaskValidation.js` | Recherche de fichiers difficile, risque d'erreur de casse | Revue de code |

| AN6 | Formats de réponse de l'API différents selon les modules | Projet/Tâche : `{status, data}` ; Sprint : `{status, sprint}` ; UserStory : `{message, model}` ; Meeting : objet brut ; Rapports : `{status, message, data}` ; Dashboard : `{status, role, data}` | Le front doit gérer plusieurs formats | Revue de code (tableau des réponses) + tests API |

| AN7 | Préfixes de routes non uniformes | `app.js` : `/api/auth`, `/api/project`, `/api/dashboard`, `/api/validations` face à `/meetings`, `/reports`, `/tasks` | API peu prévisible, doc Swagger moins lisible | Revue de `app.js` |

| AN8 | Code mort, cassé, commenté ou de débogage ; messages incohérents | `models/Sprint.js` : hook `pre("save")` avec variable `error` non déclarée ; `controllers/ValidationController.js` : vérifications de la réunion commentées ; `controllers/task.js` : `console.log` de débogage, commentaire `// DELETE TASK` en double, `Sprint` importé mais inutilisé ; `routes/reports.routes.js` : commentaires « À ajouter dans controller si pas déjà » ; `validations/taskValidation.js` : message « 10 characters » pour `min(5)` ; messages d'erreur en français et en anglais | Fausses pistes pour le lecteur, comportement trompeur | SonarQube (code smells), ESLint, revue de code |

## Modifiabilité (changer sans casser)

| ID | Difficulté | Où (fichier / fonction) | Impact | Preuve / mesure prévue |

| MO1 | Contrôle d'autorisation copié-collé dans plusieurs contrôleurs, et absent à d'autres endroits (voir tableau 4.1) | `controllers/project.js`, `sprint.js`, `task.js`, `ValidationController.js`, `userStory.js`, `meetingController.js` | Si la règle change, il faut modifier chaque copie ; oublis déjà présents | Revue de code (tableau 4.1) ; jscpd peut manquer les blocs d'une ligne |

| MO2 | Validateur d'ID MongoDB défini 4 fois | `validations/projectValidation.js` (`mongoIdSchema`), `taskValidation.js` (`mongoIdSchema`), `sprintValidation.js` (`objectIdSchema`), `userStoryValidation.js` (`objectIdSchema`) | Correction à répéter 4 fois, messages différents | jscpd, `grep` |

| MO3 | Le code utilise des champs qui n'existent pas dans le modèle `Meeting` | `controllers/dashboard.js` : `Meeting.find({ project })`, `Meeting.find({ supervisor })`, `.sort({ date })`, `ReportHTML.find({ supervisor })` ; `controllers/ValidationController.js` : `populate("project")` et `validationComment` ; `models/Meeting.js` n'a ni `project`, ni `supervisor`, ni `date`, ni `validationComment` | Requêtes qui ne renvoient rien ou donnée non enregistrée, sans erreur visible | Revue de code + tests API (MEASURE) |

| MO4 | Relations parent/enfant jamais alimentées | `controllers/sprint.js` (`createSprint` n'ajoute pas le sprint à `Project.sprints`), `controllers/userStory.js` (n'ajoute pas à `Sprint.userStories`), `controllers/task.js` (`createTask` n'ajoute pas à `UserStory.Tasks`) ; pourtant lus par `utils/report.js` et `controllers/dashboard.js` | Rapports et dashboard probablement vides ou faux | Tests API (MEASURE) |
| MO5 | Champ utilisé mais absent du schéma | `controllers/reports.controller.js` (`project.reportVersions`) alors que `models/Project.js` ne le déclare pas | Donnée silencieusement ignorée par Mongoose | Revue de code + test API |

| MO6 | Le résultat de la validation Zod est jeté | `middlewares/validate.js` : `schema.parse(req[type])` sans réaffecter le résultat | `z.coerce.date()`, valeurs par défaut et nettoyage jamais appliqués ; `req.body` brut utilisé par les contrôleurs | Revue de code + tests API |

| MO7 | Gestion d'erreurs en double et idiomes Zod 3 avec Zod 4 installé | `middlewares/errorHandler.js` (format global) face à `middlewares/validateReport.js` (format propre, `err.errors`) ; `required_error` et `errorMap` dans `validations/*.js` ; `package.json` : `zod ^4.1.12` | Deux formats d'erreur ; options Zod 3 à vérifier dans Zod 4 | Tests API (cas d'entrées invalides) |

| MO8 | Valeurs de configuration et chemins écrits en dur | `utils/report.js` : `REPORTS_DIR = path.join(__dirname, "../..", "storage", "reports")` (remonte hors du dépôt, à vérifier) ; `middlewares/multer.js` : `"storage/uploads"` (relatif au dossier de lancement) ; `swagger.js` : `http://localhost:5000` ; `controllers/auth.js` : expiration `"1h"` | Comportement dépendant de l'endroit de lancement ; déploiement difficile | Revue de code, test de lancement (MEASURE) |

| MO9 | Chaînes de statut répétées en littéral (pas de constantes) | `"Done"`, `"InProgress"`, etc. dans `controllers/task.js`, `controllers/dashboard.js`, `controllers/ValidationController.js`, `utils/report.js`, `validations/taskValidation.js` | Un changement de nom de statut doit être fait partout | `grep`, jscpd |

### Détail de MO1 : contrôles d'autorisation

| Fichier | Fonction | Règle vérifiée | État |

| `controllers/project.js` | `updateProject` | `project.student` = utilisateur connecté | Copie 1 |
| `controllers/project.js` | `deleteProject` | `project.student` = utilisateur connecté | Copie 2 |
| `controllers/project.js` | `getProjectById` | utilisateur = superviseur université ou entreprise | Accès à `._id` sans test si un superviseur est absent (champ optionnel) |
| `controllers/sprint.js` | `createSprint` | `project.student` = utilisateur connecté | Copie 3 |
| `controllers/sprint.js` | `updateSprint`, `deleteSprint` | propriétaire du projet | **Absente** (`studentId` déclaré mais jamais utilisé) |
| `controllers/sprint.js` | `getProjectSprints`, `getSprintById` | accès au projet | Absente |
| `controllers/task.js` | `updateTask` | `task.assignedTo` = utilisateur connecté | Copie 4 |
| `controllers/task.js` | `deleteTask` | `task.assignedTo` = utilisateur connecté | Copie 5 |
| `controllers/task.js` | `changeTaskStatus` | `task.assignedTo` = utilisateur connecté | Copie 6 |
| `controllers/ValidationController.js` | `createTaskValidation` | deux blocs `if` (superviseur entreprise, puis université) | Copie 7 |
| `controllers/ValidationController.js` | `validateMeeting` | superviseur université du projet | Copie 8 |
| `controllers/reports.controller.js` | `checkProjectAccess` | utilisateur associé au projet | **Factorisée**, mais utilisée seulement dans ce fichier |
| `controllers/userStory.js` | toutes les fonctions | propriété du sprint ou du projet | **Absente** |
| `controllers/meetingController.js` | `updateMeeting`, `deleteMeeting`, `getMeetings`, `getMeetingById` | propriétaire ou projet | **Absente** |

## Modularité (découpage du code)

| ID | Difficulté | Où (fichier / fonction) | Impact | Preuve / mesure prévue |
|---|---|---|---|---|
| MD1 | Pas de couche service, sauf pour les rapports : les contrôleurs appellent directement Mongoose | `controllers/project.js`, `sprint.js`, `task.js`, `userStory.js`, `dashboard.js`, `meetingController.js`, `ValidationController.js` | Logique métier mélangée avec HTTP, réutilisation impossible | Revue de code, Madge (graphe de dépendances) |
| MD2 | Logique placée dans les routes | `routes/dashboard.js` (choix selon le rôle) ; `routes/reports.routes.js` (même contrôle de rôle écrit deux fois en ligne) | Règles dispersées | Revue de code, jscpd |
| MD3 | Documentation Swagger dispersée et incohérente | `swagger.js` (schémas `ReportVersion`, `ReportHTML`) ; schémas `Project`, `Sprint`, `Task`, `UserStory` dans les routes ; `securitySchemes` défini dans `swagger.js` et `routes/userStory.js` ; `TaskValidation` référencé dans `routes/validations.js` mais jamais défini | Doc fausse ou incomplète, `$ref` cassé | Revue de `/api-docs.json` (MEASURE) |
| MD4 | Imports fragiles | `utils/report.js` : `../models/sprint.js` alors que le fichier est `models/Sprint.js` (échec sous Linux, Docker, CI) ; `routes/reports.routes.js` : `AppError` utilisé sans import ; `models/Sprint.js` : contournement `mongoose.models.Sprint \|\|` | Plantage selon le système d'exploitation | Démarrage sous Linux/Docker (MEASURE), ESLint (`no-undef`) |
| MD5 | Styles d'export et de contrôleur mélangés | Exports nommés (`UserStory`, `ReportHTML`, `ReportVersion`) face aux exports par défaut ; `meetingController.js` (objet par défaut, sans `catchAsync`) face aux fonctions nommées ailleurs | Imports incohérents, conventions inconnues | Revue de code |
| MD6 | Dépendances circulaires : aucune repérée à la lecture | Ensemble du dépôt | À confirmer par outil | Madge `--circular` |

## Testabilité (écrire des tests)

| ID | Difficulté | Où (fichier / fonction) | Impact | Preuve / mesure prévue |

| TE1 | Aucun test ni framework de test | `package.json` : script `test` par défaut (`echo "Error: no test specified"`), seul `nodemon` en `devDependencies` | Régressions non détectées | c8 / SonarQube (couverture « à mesurer ») |
| TE2 | Pas de linter, formateur ni outil de couverture configurés | `package.json` (aucun script) | Pas de contrôle automatique de qualité | Présence de la configuration |
| TE3 | Contrôleurs fortement couplés aux modèles Mongoose et au middleware d'authentification qui interroge la base à chaque requête | tous les `controllers/*.js`, `middlewares/auth.js` | Test unitaire impossible sans base ou sans mock complet | Revue de code, tentative de test (MEASURE) |
| TE4 | Effets de bord à l'import | `utils/report.js` (création de dossiers au chargement) ; `dotenv.config()` appelé dans `app.js` et `server.js`, plus `import "dotenv/config"` | Tests moins isolés | Revue de code |
| TE5 | Pas de route de santé | `app.js` : seule la route `/` renvoie `{ message: "YES!" }` | Pas de smoke test de disponibilité | Test API (à coordonner avec Oumayma) |
| TE6 | Hygiène du dépôt et des dépendances | `package.json` : dépendance inutile `all` ; `mongodb ^7` en direct alors que `mongoose` utilise `mongodb 6.20` (`package-lock.json`, version en double) ; pas de `.env.example` ; `.gitignore` sans `storage/` ; `middlewares/multer.js` suppose que `storage/uploads` existe | Installation et exécution non reproductibles | `npm ls`, `npm audit`, revue du dépôt |
| TE7 | Point positif : `app.js` est séparé de `server.js` | `app.js` exporte l'application sans démarrer le serveur | Permet de tester l'API avec Supertest sans ouvrir de port | Mentionner dans le contrat qualité |

## Points positifs observés

| Point | Où | Bénéfice |

| Gestionnaire d'erreurs central et classe d'erreur unique | `middlewares/errorHandler.js`, `utils/appError.js` | Format d'erreur cohérent pour la majorité des routes |
| Enveloppe des fonctions asynchrones | `utils/catchAsync.js` | Moins de `try/catch` répétés |
| Validation des entrées avec Zod | `validations/*.js`, `middlewares/validate.js` | Contrôles centralisés (sous réserve de MO6) |
| Séparation `app.js` / `server.js` | racine | Testabilité (TE7) |
| Documentation Swagger présente | `swagger.js`, `routes/*.js` | Base de documentation exploitable |

## 8. Constats à transmettre aux autres membres

| Pour | Constat | Référence |

| Emna (sécurité) | Absence de contrôle de propriété sur `updateSprint`, `deleteSprint`, `userStory`, `meetingController` | MO1, tableau 4.1 |
| Emna (sécurité) | `req.body` brut passé à `findByIdAndUpdate` / `Object.assign` car la validation Zod ne remplace pas le corps de la requête | MO6 |
| Oumayma (fiabilité) | Pas de route `/health`, aucun test, dashboard et rapports possiblement vides | TE5, TE1, MO3, MO4 |
| Oumayma (couverture) | Définir avec Mahran un outil et une définition de couverture uniques | TE1 |
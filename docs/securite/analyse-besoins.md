# Analyse des besoins et des risques de sécurité — PFE Tracker Backend

> **Phase DMAIC :** DEFINE  
> **Responsable :** Emna Jouini (Sécurité / DevSecOps)  
> **Référence analysée :** baseline v0 — tag `v0-baseline`, commit `df92883`  
> **Méthode :** revue statique du code source (routes, middlewares, contrôleurs, modèles, validations).  
> **Statut :** les constats ci-dessous sont des risques identifiés par lecture du code. Ils seront confirmés ou infirmés par des mesures outillées pendant la phase MEASURE (tests d'autorisation, npm audit, Semgrep, Gitleaks, ZAP). Aucune correction n'est faite pendant DEFINE.

---

## 1. Contexte et périmètre

### 1.1 Description du produit

API REST Node.js / Express / MongoDB (Mongoose) de suivi des projets de fin d'études : projets, sprints, user stories, tâches, réunions, validations de tâches, rapports (fichiers PDF/Word téléversés et rapports HTML générés). L'authentification repose sur des jetons JWT.

### 1.2 Acteurs et rôles

| Rôle | Droits attendus |
|---|---|
| `student` | Gère **son** projet, ses sprints, user stories, tâches, réunions ; téléverse ses rapports. |
| `university_supervisor` | Consulte les projets qu'il encadre ; valide tâches et réunions de ces projets. |
| `company_supervisor` | Consulte les projets qu'il encadre ; valide les tâches de ces projets. |
| Anonyme | Uniquement `/api/auth/signup`, `/api/auth/signin` (et documentation). |

### 1.3 Actifs à protéger

| Actif | Localisation | Sensibilité |
|---|---|---|
| Comptes utilisateurs (email, hash du mot de passe, rôle) | Collection `users` | Élevée |
| Secret de signature JWT | Variable `JWT_SECRET` (`.env`) | Critique |
| Chaîne de connexion MongoDB | Variable `DATABASE_URL` (`.env`) | Critique |
| Données de projet (sprints, user stories, tâches, historique) | MongoDB | Moyenne |
| Validations et réunions (décisions des encadrants) | MongoDB | Élevée (valeur académique) |
| Rapports téléversés (PDF/Word) | `storage/uploads` | Moyenne à élevée |
| Rapports HTML générés | `storage/reports` | Moyenne |

### 1.4 Hors périmètre

Infrastructure d'hébergement, client front-end, configuration MongoDB Atlas (réseau, sauvegardes), sécurité physique.

---

## 2. Besoins (exigences) de sécurité

| ID | Exigence | Sous-caractéristique ISO/IEC 25010 visée |
|---|---|---|
| BS-01 | Toute route hors authentification exige un JWT valide. | Authenticité |
| BS-02 | Un utilisateur ne peut lire que les données des projets auxquels il est associé. | Confidentialité |
| BS-03 | Un utilisateur ne peut modifier ou supprimer que les ressources qui lui appartiennent ou relèvent de son rôle. | Intégrité |
| BS-04 | Un utilisateur ne peut pas s'attribuer lui-même un rôle privilégié (encadrant). | Authenticité / Intégrité |
| BS-05 | Les champs sensibles (propriétaire, historique, statut de validation) ne sont pas modifiables via le corps de la requête. | Intégrité |
| BS-06 | Les mots de passe sont stockés hachés ; l'authentification résiste à la force brute. | Authenticité |
| BS-07 | Les secrets (`JWT_SECRET`, `DATABASE_URL`) ne sont jamais versionnés et sont suffisamment robustes. | Confidentialité / Authenticité |
| BS-08 | Les fichiers téléversés sont contrôlés (type réel, taille, accès réservé au projet). | Intégrité / Résistance |
| BS-09 | Les contenus générés (rapports HTML) n'exécutent pas de code injecté par un utilisateur. | Intégrité / Résistance |
| BS-10 | Les erreurs renvoyées au client ne divulguent pas d'informations internes. | Confidentialité |
| BS-11 | Les actions sensibles (connexion, refus d'accès, validation, suppression) sont tracées. | Responsabilité |
| BS-12 | Les dépendances ne contiennent pas de vulnérabilités connues de gravité élevée ou critique. | Résistance |

---

## 3. Risques identifiés dans la baseline v0

Échelle de gravité : **Critique** / **Élevée** / **Moyenne** / **Faible**, estimée selon l'impact et la facilité d'exploitation.

### 3.1 Authentification

| ID | Risque | Preuve (code v0) | Gravité | Besoin |
|---|---|---|---|---|
| R-01 | **Auto-attribution de rôle privilégié** : l'inscription accepte le champ `role`, donc n'importe qui peut créer un compte `university_supervisor` ou `company_supervisor`. | `validations/userValidation.js` (`signupSchema.role`), `controllers/auth.js` (`signup`) | Critique | BS-04 |
| R-02 | Aucune limitation du nombre de tentatives de connexion, ce qui permet la force brute. | `routes/auth.js` (pas de rate limiting), `app.js` | Élevée | BS-06 |
| R-03 | Politique de mot de passe faible : 6 caractères minimum, sans exigence de complexité. | `validations/userValidation.js`, `models/User.js` | Moyenne | BS-06 |
| R-04 | Les erreurs JWT (jeton expiré ou invalide) ne sont pas traitées par le gestionnaire d'erreurs, ce qui renvoie un code 500 au lieu de 401. | `middlewares/auth.js` (`jwt.verify`), `middlewares/errorHandler.js` | Moyenne | BS-01, BS-10 |
| R-05 | Aucun mécanisme de révocation ou de déconnexion (jeton valide 1 h même après changement de rôle ou de mot de passe). | `controllers/auth.js` (`expiresIn: "1h"`) | Faible | BS-01 |
| R-06 | Regex d'email du modèle `User` potentiellement vulnérable au ReDoS (groupes répétés imbriqués). | `models/User.js` (`match`) | Moyenne | BS-12 |

### 3.2 Autorisation et contrôle d'accès

| ID | Risque | Preuve (code v0) | Gravité | Besoin |
|---|---|---|---|---|
| R-07 | **Routes User Stories accessibles sans authentification** : aucun `loggedMiddleware` n'est appliqué (création, lecture, modification, suppression anonymes). | `routes/userStory.js`, `app.js` | Critique | BS-01, BS-03 |
| R-08 | Sprints : modification et suppression sans vérification que le sprint appartient au projet de l'étudiant. Lecture possible par tout utilisateur authentifié. | `controllers/sprint.js` (`updateSprint`, `deleteSprint`, `getProjectSprints`, `getSprintById`) | Élevée | BS-02, BS-03 |
| R-09 | Réunions : tout utilisateur authentifié lit **toutes** les réunions. Tout étudiant modifie ou supprime n'importe quelle réunion. | `controllers/meetingController.js` | Élevée | BS-02, BS-03 |
| R-10 | Tâches : `getAllTasks`, `getTaskById` et `getTaskHistory` ne filtrent pas par propriétaire ou projet. `createTask` ne vérifie pas que la user story appartient au projet de l'étudiant. | `controllers/task.js` | Élevée | BS-02, BS-03 |
| R-11 | Validations : `getTaskValidations` ne vérifie pas que l'encadrant est associé au projet de la tâche. | `controllers/ValidationController.js` | Moyenne | BS-02 |
| R-12 | Rapports : routes combinées étudiant/encadrant qui utilisent `AppError` sans import, ce qui produit une erreur 500 au lieu de 403 pour un rôle non autorisé. | `routes/reports.routes.js` | Faible | BS-10 |

### 3.3 Intégrité des données

| ID | Risque | Preuve (code v0) | Gravité | Besoin |
|---|---|---|---|---|
| R-13 | **Affectation de masse** : le middleware `validate` vérifie le schéma Zod mais ne remplace pas `req.body` par la version filtrée. Les champs non déclarés passent donc aux contrôleurs (`Object.assign(task, req.body)`, `findByIdAndUpdate(..., req.body)`). Un étudiant peut ainsi modifier `assignedTo`, `history`, `student`, `sprint`, etc. | `middlewares/validate.js`, `controllers/task.js`, `controllers/project.js`, `controllers/sprint.js`, `controllers/userStory.js` | Élevée | BS-05 |
| R-14 | Réunions : `updateMeeting` applique `req.body` sans validation, ce qui rend modifiables `isValidated`, `validatedBy` et `createdBy` (falsification d'une validation). | `controllers/meetingController.js` | Élevée | BS-05 |
| R-15 | Validation de réunion non fonctionnelle : `validateMeeting` utilise `meeting.project`, absent du modèle `Meeting`, ce qui provoque une erreur 500. | `controllers/ValidationController.js`, `models/Meeting.js` | Moyenne | BS-03 |

### 3.4 Fichiers et contenus générés

| ID | Risque | Preuve (code v0) | Gravité | Besoin |
|---|---|---|---|---|
| R-16 | **XSS stocké** dans les rapports HTML : titres et descriptions saisis par l'utilisateur sont insérés sans échappement, puis servis par l'API (`res.sendFile`). | `utils/report.js` (`generateSprintHtml`, `generateProjectHtml`), `controllers/reports.controller.js` (`getHTMLReportContent`) | Élevée | BS-09 |
| R-17 | Le contrôle de type de fichier repose uniquement sur le MIME déclaré par le client (falsifiable). L'extension et le contenu réel ne sont pas vérifiés. | `middlewares/multer.js` (`fileFilter`) | Moyenne | BS-08 |
| R-18 | Multer enregistre le fichier **avant** la validation et le contrôle d'accès au projet. Les requêtes refusées laissent donc des fichiers orphelins (remplissage du disque). | `routes/reports.routes.js` (ordre des middlewares) | Moyenne | BS-08 |

### 3.5 Divulgation d'informations et configuration

| ID | Risque | Preuve (code v0) | Gravité | Besoin |
|---|---|---|---|---|
| R-19 | Le gestionnaire global renvoie `err.message` pour toutes les erreurs, y compris les 500 (messages internes Mongoose/Node exposés), et journalise l'erreur complète sur la console. | `middlewares/errorHandler.js` | Moyenne | BS-10 |
| R-20 | Absence d'en-têtes de sécurité HTTP (pas de `helmet`), de politique CORS explicite et de rate limiting global. | `app.js` | Moyenne | BS-12 |
| R-21 | Documentation Swagger (`/api-docs`, `/api-docs.json`) exposée publiquement, ce qui fournit la cartographie complète de l'API. | `swagger.js` | Faible | BS-10 |
| R-22 | Un utilisateur supprimé avec un jeton encore valide reçoit un 404, ce qui révèle l'état du compte. | `middlewares/auth.js` | Faible | BS-10 |

### 3.6 Secrets et dépendances

| ID | Risque | Preuve | Gravité | Besoin |
|---|---|---|---|---|
| R-23 | Aucune exigence de robustesse du `JWT_SECRET`. Le README propose un exemple générique (`ANY_RANDOM_SECRET_KEY`). | `README.md`, `middlewares/auth.js` | Élevée | BS-07 |
| R-24 | `.env` est bien ignoré (`.gitignore`), mais l'historique Git n'a pas encore été analysé pour détecter d'éventuels secrets commités. | `.gitignore` — **à mesurer (Gitleaks)** | À mesurer | BS-07 |
| R-25 | Vulnérabilités connues dans les dépendances npm. | `package.json` — **à mesurer (npm audit)** | À mesurer | BS-12 |

### 3.7 Traçabilité (responsabilité)

| ID | Risque | Preuve (code v0) | Gravité | Besoin |
|---|---|---|---|---|
| R-26 | Aucune journalisation des événements de sécurité : échecs de connexion, refus d'accès (401/403), suppressions. Seuls des `console.log` non structurés existent. | `middlewares/errorHandler.js`, contrôleurs | Moyenne | BS-11 |
| R-27 | La traçabilité est partielle : l'historique des tâches (`history`), `createdBy` des réunions et `validator` des validations existent, mais ces champs restent falsifiables (voir R-13, R-14). | `models/Task.js`, `models/Meeting.js`, `models/TaskValidation.js` | Moyenne | BS-11 |

---

## 4. Synthèse et priorisation

| Gravité | Nombre | Risques |
|---|---|---|
| Critique | 2 | R-01, R-07 |
| Élevée | 9 | R-02, R-08, R-09, R-10, R-13, R-14, R-16, R-23 (+ R-24/R-25 selon mesure) |
| Moyenne | 11 | R-03, R-04, R-06, R-11, R-15, R-17, R-18, R-19, R-20, R-26, R-27 |
| Faible | 4 | R-05, R-12, R-21, R-22 |
| À mesurer | 2 | R-24, R-25 |

**Constats principaux :**

1. **Le contrôle d'accès est le point faible majeur** : une route entière est sans authentification, l'inscription permet d'obtenir un rôle d'encadrant, et la vérification de propriété manque sur plusieurs ressources.
2. **L'intégrité des données n'est pas garantie** : la validation Zod ne filtre pas réellement le corps des requêtes, ce qui permet l'affectation de masse.
3. **Les surfaces fichiers et HTML** (téléversement, rapports générés) présentent des risques d'injection et de saturation.
4. **La traçabilité de sécurité est quasi absente.**

Ces constats orientent le choix des sous-caractéristiques et des métriques détaillées dans `modele-qualite.md`.

---

## 5. Hypothèses et limites

- Analyse fondée sur la lecture du code v0. Certains fichiers (`package.json`, `routes/` complets, configuration de déploiement) seront vérifiés outillés en MEASURE.
- La gravité est une estimation qualitative. Elle pourra être recalculée (par exemple avec CVSS ou OWASP Risk Rating) en phase ANALYZE.
- Les correspondances avec ISO/IEC 25010 sont des liens d'objectif : un outil ne mesure pas directement une sous-caractéristique, il fournit un indicateur relié à celle-ci.
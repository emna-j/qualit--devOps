# Contrat qualité — PFE Tracker Backend

## 1. Objectif et périmètre

Ce contrat qualité définit les critères, indicateurs, outils et règles qui s’appliquent au backend Node.js/Express/MongoDB du projet PFE Tracker (API de gestion de projets, sprints, user stories, tâches, réunions et rapports).

Sa finalité est de rendre explicite ce que l’équipe s’engage à garantir avant une livraison ou une merge sur la branche de destination, sans supposer que ces critères sont déjà atteints.

**Périmètre couvert**
- Backend API REST exposé sur `http://localhost:5000` par défaut (`server.js`, `app.js`).
- Modules fonctionnels présents dans le dépôt :
  - Authentification (inscription / connexion avec JWT).
  - Projets.
  - Sprints.
  - User stories.
  - Tâches.
  - Réunions.
  - Rapports (upload PDF/Word, listes de versions, téléchargement, génération HTML sprint/global).
  - Validations de tâches et validation de réunions.
  - Tableaux de bord.
  - Documentation Swagger exposée sur `/api-docs`.

**Périmètre exclu de ce contrat**
- Frontend, mobile ou tout client consommant l’API.
- Les résultats d’indicateurs non encore mesurés : ce document fixe des objectifs et des seuils, sans affirmer que le projet les a déjà atteints.

---

## 2. Critères de qualité

### 2.1 Fiabilité

La API doit rester prévisible face aux données reçues et aux dépendances externes.

Objectifs visés :
- Toute erreur inattendue est captée par un error handler global et ne provoque pas de réponse brute `500` sans format.
- Les erreurs de validation sont détectées dès la couche entrée et signalées avec un format cohérent.
- Les erreurs MongoDB (par exemple doublons sur un champ unique) sont traitées de façon explicite plutôt que transmises telles quelles.

Concrètement, le dépôt utilise pour l’instant :
- Un global error handler (`middlewares/errorHandler.js`) qui normalise les erreurs, dont les erreurs Zod, les erreurs de validation Mongoose et les codes d’erreur MongoDB `11000`.
- Des contrôleurs structurés via `catchAsync` pour que la gestion d’erreur `next()` soit centralisée.
- `AppError` (`utils/appError.js`) comme format d’erreur opérationnelle.

### 2.2 Sécurité

La API doit protéger l’accès aux données et limiter les attaques courantes au niveau application.

Objectifs visés :
- Authentification stateless par JWT.
- Autorisations fonctionnelles par rôle : étudiant, supervisors entreprise et université.
- Vérification d’appartenance au projet pour les ressources sensibles (projets, sprints, rapports, etc.).
- Validation stricte des données entrantes avant traitement.
- Bonnes pratiques sur les endpoints critiques (mot de passe haché avec bcrypt, token signé avec `process.env.JWT_SECRET`, durée de vie limitée, etc.).

Concrètement, le dépôt met en œuvre pour l’instant :
- `middlewares/auth.js` :
  - Extraction du token Bearer.
  - Vérification avec `jwt.verify(token, process.env.JWT_SECRET)`.
  - Chargement de l’utilisateur en base pour vérifier que le token est toujours valide.
  - Mise en place de `req.auth = { userId, role }`.
  - Middlewares `isStudent`, `isSupervisor`, `isUniversitySupervisor`.
- `middlewares/validate.js` et `middlewares/validateReport.js` pour la validation Zod en entrée.
- `bcrypt` pour le hachage des mots de passe.

### 2.3 Maintenabilité

Le code doit rester lisible, cohérent et évolutif sans dépendre de fonctionnalités implicites.

Objectifs visés :
- Architecture par couches cohérente : routes → middlewares → contrôleurs → modèles.
- Validation centralisée et réutilisable.
- Gestion d’erreur centralisée.
- Documentation de l’API maintenue à jour via Swagger.
- Conventions d’import/export ESM cohérentes avec `\"type\": \"module\"` (`package.json`) et `.js` dans le code.

Concrètement, le dépôt met en œuvre pour l’instant :
- Une couche de validation Zod rédigée par module (`validations/*.js`).
- Une documentation Swagger générée automatiquement depuis les commentaires JSDoc des routes et contrôleurs (`swagger.js`).
- Des middlewares réutilisables (`auth.js`, `validate.js`, `validateReport.js`, `errorHandler.js`).

### 2.4 Performance

Le backend doit rester réactif dans le cadre de son usage visé.

Objectifs visés :
- Éviter les allers-retours inutiles avec MongoDB.
- Limiter les payloads exposés dans les réponses.
- Maîtriser les opérations potentiellement coûteuses (listes, filtres, populate).

Concrètement, le dépôt démontre pour l’instant :
- Des requêtes filtrees par owner/project/sprint quand c’est possible.
- Des `.populate(...)` ciblés dans plusieurs contrôleurs.
- Une limite de taille de fichier uploadée dans `middlewares/multer.js` (`fileSize: 10 * 1024 * 1024`).

Remarque : aucun indicateur de performance mesuré n’est affirmé ici. Les objectifs ci-dessus décrivent ce que l’on cherche à garantir, pas ce qui a été prouvé par des mesures.

### 2.5 Testabilité

Le système doit pouvoir être vérifié de façon reproductible.

Objectifs visés :
- Exposer des comportements API testables : validateurs, contrôleurs, middlewares, error handler.
- Disposer d’une collection Postman ou d’un autre moyen de vérifier les scénarios d’usage.
- Être en mesure de documenter les scénarios validés.

Concrètement, le dépôt fait état pour l’instant de :
- Tests manuels / fonctionnels dans Postman, comme indiqué dans `README.md`.
- Une commande de test encore non spécifiée : `npm test` affiche actuellement `\"Error: no test specified\" && exit 1` (`package.json`).

---

## 3. Indicateurs mesurables et seuils de validation

### 3.1 Indicateurs de fiabilité

- Taux de routes couvertes par un plan de test Postman (ou équivalent) défini : objectif à définir avant livraison, sans valeur cible fixée ici.
- Comportement de l’error handler sur les erreurs Zod, Mongoose et MongoDB documenté et vérifié sur un jeu de cas de test.

Objectif : avant une merge ou une livraison, les scénarios d’erreur critique d’un module font l’objet d’au moins un test fonctionnel reproductible.

### 3.2 Indicateurs de sécurité

- Chaque endpoint sensible fait l’objet d’une vérification manuelle ou automatisée des rôles requis.
- Chaque point d’entrée de données est protégé par Zod (ou méthode équivalente) avant traitement.

Objectif : aucun endpoint ne doit pouvoir être invoqué avec un corps ou paramètre non validé lorsque la route prévoit une validation.

### 3.3 Indicateurs de maintenabilité

- Respect de la couche validation sur l’ensemble des routes qui en ont besoin.
- Documentation Swagger cohérente avec les routes réelles.

Objectif : les changements sur les routes doivent être accompagnés de la mise à jour des validateurs et/ou des annotations Swagger concernées.

### 3.4 Indicateurs de performance

- Tailles de payload et de fichier upload raisonnables et documentées.
- Aucun endpoint ne doit exécuter de requête MongoDB non maîtrisée sur un jeu de données non limité.

Objectif : l’upload de rapport est limité à 10 Mo (`middlewares/multer.js`) ; les autres limites sont à définir selon les besoins futurs.

### 3.5 Indicateurs de testabilité

- Existence d’une collection de tests reproductible pour les scénarios essentiels.
- Clarification du statut du pipeline de test automatisé : aujourd’hui `npm test` n’est pas encore implémenté (`package.json`).

Objectif : avant livraison finale, définir et exécuter un jeu de tests automatisés ou documentés, selon l’outil retenu par l’équipe.

---

## 4. Outils de contrôle qualité utilisés dans le projet

### 4.1 Stack technique principale

- Backend : Node.js, Express (`express ^5.1.0`), MongoDB, Mongoose (`mongoose ^8.19.1`).
- Authentification : JWT (`jsonwebtoken ^9.0.2`), bcrypt (`bcrypt ^6.0.0`).
- Validation : Zod (`zod ^4.1.12`).
- Gestion des fichiers : Multer (`multer ^2.0.2`).
- Documentation API : swagger-jsdoc (`swagger-jsdoc ^6.2.8`), swagger-ui-express (`swagger-ui-express ^5.0.1`).
- Environnement : dotenv (`dotenv ^17.2.3`).
- Développement : nodemon (`nodemon ^3.1.10`).

### 4.2 Outils de vérification présents ou attendus

- Validation Zod : modules `validations/*.js` et middlewares associés.
- Swagger : documentation générée depuis les routes et contrôleurs.
- Tests Postman : utilisés pour la vérification fonctionnelle (README.md).
- Error handling centralisé : `middlewares/errorHandler.js`.

### 4.3 État des outils de qualification automatique

- À ce stade, le projet ne dispose pas encore de suite de tests automatisés exécutable via `npm test` ; la cible est d’en définir un avant la livraison finale.
- Ce document ne prétend pas que cette suite existe ni qu’elle a déjà couvert le code.

---

## 5. Règles de validation avant merge ou livraison

### 5.1 Cohérence fonctionnelle

- Toute nouvelle route ou modification de comportement doit passer par la couche de validation appropriée.
- Toute modification d’une règle métier dans un contrôleur doit être accompagnée de la vérification de ses impacts sur les endpoints connexes.
- Toute modification de schéma ou de logique d’authentification/autorisation doit être revue au regard des rôles existants.

### 5.2 Sécurité

- Aucune modification ne doit retirer une vérification d’accès existante sans en ajouter une équivalente explicite.
- Toute route exposant une opération sensible (upload, téléchargement, génération de rapport, validation, modification/suppression d’entité) doit conserver une vérification de contexte (projet, rôle, ownership si applicable).

### 5.3 Documentation

- L’ajout ou la modification d’une route doit être reflété dans les annotations Swagger si l’endpoint est exposé dans l’API documentée.
- Toute modification de contrat d’erreur doit rester compatible avec le format attendu par le global error handler.

### 5.4 Tests et revue

- Avant livraison, les scénarios critiques doivent avoir été vérifiés au moins manuellement dans Postman ou par un autre moyen reproductible.
- Si l’équipe introduit des tests automatisés, ils doivent être exécutable via le script de test du projet.

---

## 6. Responsabilités de l’équipe

Ce projet est organisé en équipes fonctionnelles, comme indiqué dans `README.md` :

- Team A : Projets & Sprints.
- Team B : User Stories & Rapports.
- Team C : Tâches & Workflow.
- Team D : Validations & Réunions.

Responsabilités qualité associées (sans présumer de qui fait quoi en pratique) :

- Chaque équipe est responsable de la cohérence de ses propres routes, validateurs et contrôleurs.
- L’ensemble de l’équipe partage la responsabilité de la cohérence globale : format d’erreur, gestion des accès, documentation Swagger et revue des règles de sécurité.
- La définition et le suivi des indicateurs de qualité sont collectifs, avec un propriétaire par thème si nécessaire (fiabilité, sécurité, maintenabilité, performance, testabilité).

---

## 7. Plan d’amélioration continue

### 7.1 Priorités actuelles

- Clarifier et industrialiser la vérification fonctionnelle (jeu Postman structuré ou équivalent).
- Définir un premier jeu de tests automatisés exécutable et l’intégrer au projet.
- Renforcer la cohérence des contrôles d’accès sur l’ensemble des modules.
- Poursuivre la fermeture des écarts entre les objectifs de ce contrat et la réalité mesurée.

### 7.2 Boucle de feedback

- À chaque livraison ou merge significatif :
  - revérifier les routes impactées,
  - mettre à jour les validateurs si nécessaire,
  - mettre à jour la documentation Swagger,
  - vérifier que l’error handler gère les nouveaux cas introduits.

### 7.3 Mesure de progression

- Suivre, module par module, la proportion de scénarios essentiels validés.
- Suivre les écarts entre objectifs fixés dans ce contrat et situation réelle.
- Faire évoluer ce document quand de nouveaux outils, seuils ou résultats sont disponibles.

### 7.4 Rythme

- Ce contrat est revu quand :
  - le jeu de tests automatisé est introduit,
  - un indicateur mesuré devient disponible,
  - une modification structurelle change les hypothèses de sécurité ou de fiabilité.

---

*Note : ce contrat décrit des objectifs et des règles. Il ne garantit pas que tous les critères sont déjà atteints ; les écarts entre objectifs et résultats mesurés doivent être documentés explicitement lors des revues.*

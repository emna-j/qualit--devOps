# Audit des pratiques DevOps — PFE Tracker Backend (tâche M4)

## 1. Cadre

| Élément | Détail |
|---|---|
| Phase DMAIC | DEFINE |
| Tâche | M4 — Coordonner l'audit des pratiques DevOps avec l'équipe |
| Coordination | Mahran Ben Khamsa |
| Contributeurs | Emna Jouini (secrets), Oumayma Jouini (tests, monitoring), toute l'équipe (documentation, revue CI/CD) |
| Référence auditée | `v0-baseline` (commit `df92883`) |
| Nature du document | État **actuel** des pratiques. L'audit ne signifie pas qu'il faut tout implémenter pendant DEFINE |
| Méthode | Lecture des fichiers du dépôt (`package.json`, `app.js`, `server.js`, `.gitignore`, `README.md`, etc.) puis vérification par commandes (section 5) |
| Légende « Statut » | **Présent** : constaté ; **Partiel** : existe mais incomplet ; **Absent** : aucun élément constaté dans les fichiers examinés ; **À confirmer** : à vérifier dans le dépôt ou sur GitHub avant de conclure |

Important : un fichier absent de la liste examinée n'est pas forcément absent du dépôt. Chaque « Absent » doit être confirmé par la commande indiquée avant d'être inscrit dans le rapport DEFINE.

## 2. Synthèse

| # | Domaine | Responsable (guide) | Statut | Constat principal |
|---|---|---|---|---|
| 1 | Git et workflow | Mahran | Partiel | Dépôt GitHub et workflow d'équipe décrits ; protection de branche et conventions de commit à confirmer |
| 2 | Tests automatisés | Oumayma | Absent | Script `test` par défaut ; tests Postman annoncés dans le README, collections non vues |
| 3 | Docker / Compose | Mahran | Absent  | Aucun `Dockerfile` ni `docker-compose.yml` dans les fichiers examinés |
| 4 | CI / CD | Mahran, revue équipe | Absent  | Aucun workflow (`.github/workflows`) examiné ; aucun script de lint ou de build |
| 5 | Déploiement | Mahran | Absent | Seul le lancement local est documenté |
| 6 | Monitoring et santé de l'API | Oumayma + Mahran | Partiel | Une route `/` renvoie un message ; pas de `/health`, journalisation par `console.log` uniquement |
| 7 | Documentation | Tous | Partiel | README et Swagger présents ; pas de `.env.example`, pas de documentation d'architecture |
| 8 | Gestion des secrets | Emna | Partiel | `.env` ignoré par Git ; pas de modèle `.env.example` ni de détection de secrets |
| 9 | Dépendances et reproductibilité (complément) | Mahran | Partiel | `package-lock.json` présent ; version de Node non fixée, dépendances superflues |

## 3. Détail par domaine

### 3.1 Git et workflow (Mahran)

| Rubrique | Constat |
|---|---|
| Existant | Dépôt GitHub de l'équipe (projet qualité / DevOps, à renseigner ici) ; équipes réparties par fonctionnalité ; tag `v0-baseline` sur `df92883` prévu par le guide ; `.gitignore` contient `node_modules/` et `.env` |
| Lacunes | `.gitignore` minimal : `storage/` (fichiers téléversés et rapports générés) et `coverage/` ne sont pas exclus ; aucun outil d'imposition des conventions de commit ou de hooks (`package.json` ne contient que `nodemon` en `devDependencies`) ; protection de `main` et existence de `develop` non vérifiées |
| Preuve vérifiable | `git branch -a`, `git log --oneline -10`, `git show v0-baseline`, `cat .gitignore` ; capture de GitHub › Settings › Branches (règles de protection) ; présence éventuelle de `.github/pull_request_template.md` |
| Impact | Risque d'ajouter des fichiers volumineux ou sensibles par erreur ; revues non garanties si `main` n'est pas protégée |

### 3.2 Tests automatisés (Oumayma)

| Rubrique | Constat |
|---|---|
| Existant | Le README indique « Testing : Postman » et prévoit des tests Postman pour toutes les équipes (échéance du 23 novembre) |
| Lacunes | `package.json` : script `test` = `echo "Error: no test specified" && exit 1` ; aucun framework de test, aucun outil de couverture ; collections Postman non fournies et non exécutables automatiquement en l'état |
| Preuve vérifiable | `cat package.json` (section `scripts`), `npm test` (doit échouer avec le message par défaut) ; recherche de fichiers `*.postman_collection.json` : `git ls-files \| grep -i postman` |
| Impact | Aucune détection automatique des régressions ; couverture v0 non mesurable sans tests (voir `modele-qualite.md`, TST-1 et TST-2) |

### 3.3 Docker / Compose (Mahran)

| Rubrique | Constat |
|---|---|
| Existant | Aucun `Dockerfile`, `.dockerignore` ou `docker-compose.yml` dans les fichiers examinés. Point favorable : la configuration passe par des variables d'environnement (`DATABASE_URL`, `JWT_SECRET`, `PORT`), ce qui faciliterait la conteneurisation |
| Lacunes | Pas d'image reproductible ; pas de base MongoDB locale en conteneur pour les tests ; version de Node non fixée ; l'import `../models/sprint.js` (fichier réel `Sprint.js`) échouerait dans une image Linux (voir `analyse.md`, MD4) |
| Preuve vérifiable | `git ls-files \| grep -iE "docker\|compose"` (résultat vide = absent) ; `docker --version` sur les postes |
| Impact | Environnements différents d'un poste à l'autre ; défauts propres à Linux non détectés tant que personne ne lance l'application sous Linux |

### 3.4 CI / CD (Mahran, avec revue de l'équipe)

| Rubrique | Constat |
|---|---|
| Existant | Scripts `dev`, `start` et `test` (par défaut) seulement |
| Lacunes | Aucun workflow GitHub Actions examiné ; aucun script de lint, de build ou de vérification de sécurité des dépendances ; aucune étape automatique avant fusion d'une Pull Request |
| Preuve vérifiable | `git ls-files .github` et `ls -a .github/workflows` ; onglet « Actions » du dépôt GitHub (historique d'exécutions) |
| Impact | Une fusion peut casser l'application sans alerte (par exemple le problème de casse sous Linux) ; aucun contrôle qualité continu |

### 3.5 Déploiement (Mahran)

| Rubrique | Constat |
|---|---|
| Existant | `npm start` lance `node server.js` ; le port est configurable (`PORT`, 5000 par défaut) ; la base est MongoDB Atlas d'après le README |
| Lacunes | Aucune procédure de déploiement documentée ; pas de séparation d'environnements (développement, test, production) ; URL `http://localhost:5000` écrite en dur dans `swagger.js` ; fichiers téléversés et rapports stockés sur le disque local (`storage/`), donc perdus dans un conteneur sans volume ; `REPORTS_DIR` calculé avec `../..` (voir `analyse.md`, MO8) |
| Preuve vérifiable | Lecture de `README.md`, `swagger.js`, `utils/report.js`, `middlewares/multer.js` ; tentative de démarrage depuis un autre dossier que la racine |
| Impact | Déploiement non reproductible, dépendant du poste de développement |

### 3.6 Monitoring et santé de l'API (Oumayma + Mahran)

| Rubrique | Constat |
|---|---|
| Existant | Route `/` renvoyant `{ "message": "YES!" }` ; documentation interactive sur `/api-docs` ; gestionnaire d'erreurs central qui écrit l'erreur avec `console.log` |
| Lacunes | Pas de route `/health` (ni de vérification de la connexion MongoDB) ; pas de journalisation structurée ni de journal des requêtes ; pas de métriques ni d'alertes |
| Preuve vérifiable | `app.js` (liste des routes) ; appel `curl -i http://localhost:5000/health` (réponse 404 attendue) ; `grep -rn "console.log" --include=*.js .` |
| Impact | La disponibilité ne peut pas être mesurée par un smoke test dédié (indicateur de fiabilité d'Oumayma) ; diagnostic des incidents difficile |

### 3.7 Documentation (tous)

| Rubrique | Constat |
|---|---|
| Existant | README avec stack, installation, variables `.env`, responsabilités des équipes, journal hebdomadaire et guide de validation ; documentation Swagger écrite dans les routes ; lien Notion pour le système de validation |
| Lacunes | Pas de `.env.example` ; variable `PORT` non documentée ; journal hebdomadaire arrêté à la semaine 2 ; pas de documentation d'architecture ni de guide de contribution ; documentation Swagger incomplète (par exemple `TaskValidation` référencé sans définition, voir `analyse.md`, MD3) |
| Preuve vérifiable | Lecture de `README.md` ; ouverture de `/api-docs` et de `/api-docs.json` ; liste de `docs/` dans le dépôt |
| Impact | Prise en main lente pour un nouveau développeur ; risque d'écart entre la documentation et le comportement réel de l'API |

### 3.8 Gestion des secrets (Emna)

| Rubrique | Constat |
|---|---|
| Existant | `.env` exclu par `.gitignore` ; secrets lus via `process.env` (`DATABASE_URL`, `JWT_SECRET`) ; README précise de créer son propre `.env` |
| Lacunes | Pas de `.env.example` ; aucun outil de détection de secrets configuré (Gitleaks est prévu dans le guide de sécurité) ; aucune consigne sur la robustesse de `JWT_SECRET` (le README suggère une valeur quelconque) ; historique Git non vérifié |
| Preuve vérifiable | `git log --all --full-history -- .env` (résultat vide attendu) ; `gitleaks detect` (rapport à archiver, après installation, voir `environnement-mesure.md`) ; `git ls-files \| grep -i "\.env"` |
| Impact | Risque de fuite de la chaîne de connexion MongoDB ou de la clé JWT ; mise en route d'un nouveau poste sans modèle de configuration |

### 3.9 Dépendances et reproductibilité (complément, Mahran)

| Rubrique | Constat |
|---|---|
| Existant | `package-lock.json` versionné (installation reproductible avec `npm ci`) |
| Lacunes | Pas de champ `engines` ni de fichier `.nvmrc` alors que `mongodb` 7 exige Node 20.19 ou plus (d'après `package-lock.json`) ; dépendance superflue `all` ; `mongodb` 7 déclaré en direct alors que `mongoose` embarque `mongodb` 6.20 ; aucun contrôle `npm audit` ni outil de mise à jour automatique (à confirmer : `.github/dependabot.yml`) |
| Preuve vérifiable | `npm ls mongodb`, `npm ls all`, `npm audit` (sortie à archiver) ; `node -v` sur chaque poste |
| Impact | Comportements différents selon la version de Node ; surface de vulnérabilités non connue |

## 4. Rôle de chaque membre dans l'audit

| Domaine | Responsable | À fournir pour finaliser |
|---|---|---|
| Git et workflow | Mahran | Sorties des commandes Git, capture des protections de branche |
| Tests automatisés | Oumayma | Présence et contenu des collections Postman, inventaire des scénarios existants |
| Docker / Compose | Mahran | Confirmation de l'absence ou liste des fichiers existants |
| CI / CD | Mahran, revue équipe | Confirmation de l'absence ou liste des workflows, historique des exécutions |
| Déploiement | Mahran | Procédure réellement utilisée (hébergement, variables, base) |
| Monitoring et santé | Oumayma + Mahran | Résultat de l'appel `/health`, pratiques de journalisation constatées |
| Documentation | Tous | Revue croisée du README et de Swagger |
| Gestion des secrets | Emna | Résultat de la recherche dans l'historique Git et de Gitleaks |

## 5. Commandes de vérification

À exécuter sur un clone **sans rien modifier** (voir `environnement-mesure.md`). Consigner chaque résultat comme preuve.

| Domaine | Commande | Résultat à consigner |
|---|---|---|
| Git | `git status`, `git remote -v`, `git branch -a`, `git log --oneline -10`, `git show v0-baseline` | Sorties complètes, confirmation que le tag pointe vers `df92883` |
| Git | `cat .gitignore` | Contenu du fichier |
| Tests | `cat package.json` puis `npm test` | Script `test` et message d'échec |
| Tests | `git ls-files \| grep -i postman` | Liste des collections (ou résultat vide) |
| Docker | `git ls-files \| grep -iE "docker\|compose"` | Liste (ou résultat vide) |
| CI / CD | `git ls-files .github` | Liste (ou résultat vide) |
| Monitoring | `curl -i http://localhost:5000/health` après démarrage | Code de réponse |
| Secrets | `git log --all --full-history -- .env` | Résultat (vide attendu) |
| Secrets | `gitleaks detect --source . --report-path ../mesures-v0/gitleaks.json` | Rapport JSON |
| Dépendances | `npm ls mongodb`, `npm ls all`, `npm audit` | Sorties complètes |

## 6. Hors périmètre de DEFINE

| Élément | Raison |
|---|---|
| Écriture d'un Dockerfile, d'un workflow CI ou d'une route `/health` | Aucune correction du produit avant la fin des mesures v0 |
| Correction des lacunes listées | Traitée en phase IMPROVE, après analyse |
| Ajout d'outils au `package.json` | Les outils de mesure restent dans l'environnement de mesure |

## 7. Lien avec la suite

| Étape | Utilisation de cet audit |
|---|---|
| Contrat qualité | Source des constats DevOps et des exigences d'industrialisation |
| MEASURE | Les commandes de la section 5 servent de protocole ; leurs sorties sont archivées avec les mesures v0 |
| IMPROVE | Les lacunes classées « Absent » ou « Partiel » alimentent le plan d'actions |
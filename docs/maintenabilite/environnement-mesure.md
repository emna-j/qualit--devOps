# Environnement de mesure reproductible — PFE Tracker Backend (tâche M5)

## 1. Cadre

| Élément | Détail |
|---|---|
| Phase DMAIC | DEFINE (utilisé en MEASURE) |
| Tâche | M5 — Spécifier l'environnement et les paramètres nécessaires aux mesures reproductibles |
| Auteur | Mahran Ben Khamsa |
| Objectif | Permettre à n'importe quel membre de refaire les mesures v0 et d'obtenir les mêmes résultats |
| Référence mesurée | Tag `v0-baseline`, commit `df92883` : ne jamais modifier ni recréer ce tag |
| Documents liés | `modele-qualite.md` (métriques et commandes), `audit-devops.md` (commandes de vérification) |

## 2. Prérequis matériels et logiciels

| Élément | Exigence | Source ou justification |
|---|---|---|
| Système d'exploitation de référence | Linux (natif, WSL2 ou conteneur) | Le code contient un import dont la casse ne correspond pas au fichier (`../models/sprint.js` pour `Sprint.js`) : cela ne se voit que sur un système sensible à la casse. Les mesures de démarrage et de tests se font donc sous Linux |
| Node.js | 22 LTS proposé (minimum technique : 20.19.0) | `mongodb` 7.0.0 exige Node ≥ 20.19.0 d'après `package-lock.json` ; `express` 5 et `bcrypt` 6 exigent Node ≥ 18. **Version exacte à figer par l'équipe et consigner** |
| npm | Version fournie avec Node | À relever avec `npm -v` |
| Git | Version récente | À relever avec `git --version` |
| Python 3 et pip | Python 3 | Nécessaire pour Lizard |
| Docker | Version récente | Nécessaire pour SonarQube (et éventuellement MongoDB local) |
| Mémoire pour SonarQube | Au moins 4 Go de RAM libres (à vérifier dans la documentation de la version retenue) | SonarQube embarque un moteur de recherche gourmand en mémoire |
| Paramètre noyau Linux pour SonarQube | `vm.max_map_count` ≥ 262144 (`sudo sysctl -w vm.max_map_count=262144`) | Exigence habituelle de SonarQube sous Linux et WSL2 ; à vérifier pour la version retenue |

## 3. Outils de mesure

| Outil | Usage | Installation | Commande de version | Version relevée |
|---|---|---|---|---|
| Lizard | CCN et taille des fonctions | `pip install lizard` | `pip show lizard` | À relever |
| jscpd | Recoupement de la duplication | `npx jscpd` (temporaire) | `npx jscpd --version` | À relever |
| Madge | Dépendances circulaires | `npx madge` (temporaire) | `npx madge --version` | À relever |
| c8 | Couverture | `npm install --no-save c8` dans la copie de travail | `npx c8 --version` | À relever |
| SonarQube Community | Dette, duplication, smells, complexité cognitive | `docker run -d --name sonarqube -p 9000:9000 sonarqube:community` : **figer le tag de version exact** au lieu de `community` | Interface web ou `curl http://localhost:9000/api/server/version` | À relever |
| Scanner SonarQube | Envoi de l'analyse | Image `sonarsource/sonar-scanner-cli` (évite d'installer Java) ou CLI locale | `sonar-scanner -v` ou version de l'image | À relever |
| Gitleaks | Recherche de secrets (domaine d'Emna) | Binaire ou image Docker | `gitleaks version` | À relever |

## 4. Variables d'environnement et paramètres

| Variable ou paramètre | Rôle | Valeur pour les mesures | Remarque |
|---|---|---|---|
| `DATABASE_URL` | Connexion MongoDB (lue par `server.js`) | MongoDB **local ou dédié aux tests**, par exemple un conteneur `mongo` : `mongodb://localhost:27017/pfe_mesure_v0` | Ne jamais utiliser la base partagée ni une chaîne de connexion réelle |
| `JWT_SECRET` | Signature des jetons (lue par `controllers/auth.js` et `middlewares/auth.js`) | Valeur aléatoire propre à l'environnement de mesure | Ne jamais commiter ; ne pas réutiliser le secret réel |
| `PORT` | Port d'écoute (5000 par défaut) | `5000` | Doit correspondre à l'URL des tests |
| `SONAR_TOKEN` | Jeton d'accès à SonarQube | Jeton généré dans l'interface SonarQube | À fournir par variable d'environnement, jamais écrit dans un fichier versionné |
| `MESURES_DIR` | Dossier de sortie des résultats bruts | `../mesures-v0` | Équivaut au dossier `reports/` cité dans `modele-qualite.md` ; hors du dépôt pour ne pas salir l'arbre de travail |

Le fichier `.env` de mesure reste local et n'est jamais ajouté à Git.

## 5. Paramètres communs des outils

| Paramètre | Valeur | Appliqué à |
|---|---|---|
| Fichiers analysés | `app.js`, `server.js`, `swagger.js`, `controllers/`, `middlewares/`, `models/`, `routes/`, `utils/`, `validations/` | Tous les outils |
| Exclusions | `node_modules/`, `storage/`, `docs/`, `coverage/`, `reports/`, fichiers de tests | Tous les outils |
| Langage | JavaScript (ES modules) | Lizard : `-l javascript` ; jscpd : format `javascript` |
| Seuils d'alerte Lizard | `-C 10 -L 50` | Liste des fonctions dépassant CCN 10 ou 50 lignes |
| Clé de projet Sonar | `pfe-tracker-backend-v0` | SonarQube |
| Rapport de couverture importé dans Sonar | `coverage/lcov.info` | Scanner (propriété `sonar.javascript.lcov.reportPaths`) |

## 6. Procédure de mise en place

| Étape | Action | Commande | Contrôle |
|---|---|---|---|
| 1 | Cloner le dépôt | `git clone URL_DU_DEPOT_DE_L_EQUIPE` (dépôt du projet qualité / DevOps, celui qui contient `v0-baseline`) puis `cd` dans le dossier cloné | Dépôt présent |
| 2 | Vérifier la référence | `git show v0-baseline` | Le tag existe et pointe vers `df92883` |
| 3 | Créer une copie de travail détachée, sans toucher aux branches | `git worktree add ../pfe-v0 v0-baseline` puis `cd ../pfe-v0` | `git rev-parse --short=7 HEAD` affiche `df92883` |
| 4 | Vérifier que l'arbre est propre | `git status` | Aucune modification |
| 5 | Vérifier Node | `node -v` | Version conforme à celle figée par l'équipe (≥ 20.19.0) |
| 6 | Installer les dépendances à l'identique du verrou | `npm ci` | Installation sans erreur ; consigner les avertissements |
| 7 | Créer le dossier de résultats | `mkdir -p ../mesures-v0` | Dossier présent |
| 8 | Créer le `.env` local de mesure | Fichier `.env` avec `DATABASE_URL`, `JWT_SECRET`, `PORT` (valeurs de la section 4) | `git status` ne le montre pas (ignoré) |
| 9 | Démarrer SonarQube (si nécessaire) | Commande Docker de la section 3 | Interface accessible sur `http://localhost:9000` |
| 10 | Relever les versions | Commandes de la section 3, plus `uname -a` (ou équivalent) | Tableau de versions rempli (section 9) |

## 6.1 Ordre d'exécution des mesures

| Ordre | Mesure | Métrique du modèle | Dépend de |
|---|---|---|---|
| 1 | Lizard | ANA-1, ANA-2 | Étape 4 |
| 2 | Madge | MDL-1 | Étape 6 |
| 3 | jscpd | MOD-1 (recoupement) | Étape 4 |
| 4 | Tests puis c8 | TST-1, TST-2 | Étapes 6 à 8 et existence de tests (point à trancher avec Oumayma) |
| 5 | Analyse SonarQube | ANA-3, MOD-1 à MOD-3 | Étape 9 et, si disponible, `coverage/lcov.info` |
| 6 | Vérifications DevOps | Audit (`audit-devops.md`, section 5) | Étapes 4 à 6 |

Les commandes exactes de chaque mesure sont dans `modele-qualite.md`, section 5, avec les sorties redirigées vers `../mesures-v0/`.

## 7. Règles de reproductibilité

| Règle | Détail |
|---|---|
| Aucune modification du produit | Les mesures se font sur la copie détachée du tag ; aucun commit n'est fait depuis cette copie |
| Installation fidèle | Utiliser `npm ci` (jamais `npm install`) pour respecter `package-lock.json` |
| Outils hors produit | `c8` s'installe avec `--no-save` ; aucun fichier de configuration d'outil n'est ajouté au dépôt (paramètres passés en ligne de commande ou conservés dans `../mesures-v0/`) |
| Versions consignées | Chaque mesure indique la date, la commande exacte et la version de l'outil |
| Données personnelles et secrets | Aucun secret, jeton ou chaîne de connexion réelle dans les résultats archivés ni dans le dépôt |
| Répétition | Pour les outils déterministes (Lizard, Madge, jscpd), une seconde exécution doit donner le même résultat ; toute différence est expliquée |
| Archivage | Résultats bruts conservés tels quels dans `../mesures-v0/`, puis versionnés ou joints au rapport selon la décision de l'équipe |

## 8. Résultats bruts à archiver

| Fichier | Produit par | Métrique associée |
|---|---|---|
| `lizard.csv` | Lizard (`--csv`) | ANA-1, ANA-2 |
| `lizard-warnings.txt` | Lizard (`-w -C 10 -L 50`) | ANA-1, ANA-2 |
| `jscpd/jscpd-report.json` | jscpd | MOD-1 (recoupement) |
| `madge.json` et sortie console | Madge | MDL-1 |
| `coverage/lcov.info` et rapport texte | c8 | TST-1, TST-2 |
| Export JSON des mesures SonarQube | API `api/measures/component` | ANA-3, MOD-1 à MOD-3 |
| `gitleaks.json` | Gitleaks | Audit secrets |
| Sorties des commandes de vérification | Section 5 de `audit-devops.md` | Audit DevOps |
| Fichier des versions | Section 9 ci-dessous | Reproductibilité |

## 9. Fiche de versions (à remplir au moment des mesures)

| Élément | Version ou valeur | Date |
|---|---|---|
| Système d'exploitation | | |
| Node.js | | |
| npm | | |
| Git | | |
| Python | | |
| Lizard | | |
| jscpd | | |
| Madge | | |
| c8 | | |
| Docker | | |
| SonarQube (serveur) | | |
| Scanner SonarQube | | |
| Gitleaks | | |
| Commit mesuré | `df92883` (à confirmer par `git rev-parse`) | |

## 10. Points à trancher avec l'équipe

| Point | Avec qui | Question |
|---|---|---|
| Version de Node | Équipe | Figer la version exacte (proposition : 22 LTS) pour tous les postes |
| Tests de mesure pour la couverture | Oumayma | Qui écrit les tests exécutés sur v0 et où ils sont stockés sans modifier le produit |
| Base de données de mesure | Équipe | MongoDB local en conteneur ou base de test dédiée |
| Archivage des résultats | Équipe | Dossier `docs/` du dépôt, pièces jointes de la Pull Request ou stockage externe |
| Système Linux | Équipe | WSL2 ou conteneur pour les membres sous Windows |
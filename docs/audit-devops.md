# Audit des pratiques DevOps (tâche M4)

## 1. Cadre

| Élément | Détail |
|---|---|
| Phase DMAIC | DEFINE, mis à jour avec les constats de MEASURE |
| Tâche | M4 — Coordonner l'audit des pratiques DevOps avec l'équipe |
| Coordination | Mahran Ben Khamsa |
| Contributeurs | Emna Jouini (secrets), Oumayma Jouini (tests, monitoring), toute l'équipe (documentation, revue CI/CD) |
| Référence auditée | `v0-baseline` (commit `df92883`), tag créé le 4 décembre 2026 |
| Environnement de vérification | Worktree `pfe-v0` sous Windows, Node 22.19.0 (`npm ci` réussi) |
| Nature du document | État **actuel** des pratiques ; aucune correction du produit |
| Légende « Statut » | **Présent** : constaté ; **Partiel** : existe mais incomplet ; **Absent** : commande de vérification sans résultat ; **À confirmer** : vérification restante |

Les preuves brutes sont dans `docs/mesures/v0/maintenabilite/` ou archivées par Mahran (`audit-commandes.txt`, `health-racine.txt`, `health-route.txt`). `gitleaks_1.json` n'est pas versionné.

## 2. Synthèse

| # | Domaine | Responsable | Statut | Constat principal | Preuve |
|---|---|---|---|---|---|
| 1 | Git et workflow | Mahran | Partiel | Tag `v0-baseline` sur `df92883` ; `.gitignore` minimal ; 10 PDF versionnés dans `storage/uploads/` ; protection de `main` à confirmer | `audit-commandes.txt`, capture GitHub à faire |
| 2 | Tests automatisés | Oumayma | Absent | `npm test` échoue (« no test specified ») ; aucune collection Postman versionnée | `audit-commandes.txt` |
| 3 | Docker / Compose | Mahran | Absent | Aucun fichier Docker ou compose suivi | `audit-commandes.txt` |
| 4 | CI / CD | Mahran, revue équipe | Absent | `git ls-files .github` vide : aucun workflow ni `dependabot.yml` | `audit-commandes.txt` |
| 5 | Déploiement | Mahran | Absent | Seul le lancement local est documenté | lecture du README |
| 6 | Monitoring et santé | Oumayma + Mahran | Partiel | `/` répond 200 `{"message":"YES!"}` ; `/health` répond 404 | `health-racine.txt`, `health-route.txt` |
| 7 | Documentation | Tous | Partiel | README et Swagger présents ; pas de `.env.example` | lecture du dépôt |
| 8 | Gestion des secrets | Emna | Partiel | `.env` ni suivi ni dans l'historique ; scan Gitleaks de `df92883` : 0 détection (rapport d'Emna) ; pas d'outil en continu | `audit-commandes.txt`, rapport Emna |
| 9 | Dépendances et reproductibilité | Mahran | Partiel | `package-lock.json` présent ; `npm audit` : 13 vulnérabilités ; `mongodb` 7.0.0 direct et 6.20.0 via mongoose ; `all@0.0.0` superflu | `audit-commandes.txt` |

## 3. Détail par domaine

### 3.1 Git et workflow
| Rubrique | Constat |
|---|---|
| Existant | Tag `v0-baseline` sur `df92883` ; `.gitignore` contient `node_modules/` et `.env` ; deux PR de DEFINE fusionnées (#10, #11) |
| Lacunes | `storage/` non ignoré et **10 PDF déjà versionnés dans `storage/uploads/`** (peuvent contenir des données personnelles, à signaler à Emna) ; `coverage/` non ignoré ; pas de hooks ni d'outil de convention de commit ; protection de `main` non vérifiée |
| Preuve | `git show v0-baseline`, `git ls-files storage`, capture GitHub › Settings › Branches (à faire) |
| Impact | Risque de fichiers volumineux ou sensibles versionnés ; revues non garanties si `main` n'est pas protégée |

### 3.2 Tests automatisés
| Rubrique | Constat |
|---|---|
| Existant | Le README annonce des tests Postman |
| Lacunes | Script `test` par défaut qui échoue ; aucun framework ni outil de couverture ; aucune collection Postman suivie par Git |
| Preuve | `npm test` et `git ls-files` filtré sur « postman » (résultat vide), dans `audit-commandes.txt` |
| Impact | Aucune détection de régression ; couverture non mesurable (Sonar : 0 %, aucun rapport importé) |

### 3.3 Docker / Compose
| Rubrique | Constat |
|---|---|
| Existant | Aucun `Dockerfile`, `.dockerignore` ni `docker-compose.yml`. Point favorable : configuration par variables d'environnement |
| Lacunes | Pas d'image reproductible ni de MongoDB local conteneurisé ; Node non fixé |
| Risque lié à la casse | `utils/report.js` importe `models/sprint.js` alors que le fichier est `models/Sprint.js`. Madge sous Windows les compte comme deux chemins (une paire). Windows accepte les deux, Linux probablement non. **Risque identifié, à confirmer sous Linux** (WSL ou conteneur) : l'application a démarré sous Windows et aucun plantage Linux n'a été observé |
| Preuve | `git ls-files` filtré sur « docker / compose » (vide) ; `madge-graph.json` |

### 3.4 CI / CD
| Rubrique | Constat |
|---|---|
| Existant | Scripts `dev`, `start`, `test` (par défaut) seulement |
| Lacunes | Aucun workflow, aucun lint, build ni contrôle de sécurité avant fusion |
| Preuve | `git ls-files .github` : vide |
| Impact | Une fusion peut casser l'application sans alerte |

### 3.5 Déploiement
| Rubrique | Constat |
|---|---|
| Existant | `npm start` lance `node server.js` ; port configurable (5000 par défaut) ; base MongoDB Atlas d'après le README |
| Lacunes | Aucune procédure documentée ni séparation d'environnements ; `http://localhost:5000` en dur dans `swagger.js` ; fichiers téléversés et rapports sur disque local (`storage/`) ; `REPORTS_DIR` calculé avec `../..` |
| Impact | Déploiement non reproductible |

### 3.6 Monitoring et santé de l'API
| Rubrique | Constat |
|---|---|
| Existant | `/` répond 200 ; `/api-docs` ; gestionnaire d'erreurs central qui écrit avec `console.log` |
| Lacunes | **`/health` répond 404** (`Cannot GET /health`) ; pas de vérification de la connexion MongoDB ; pas de journalisation structurée ni de métriques |
| Preuve | `health-racine.txt` (200), `health-route.txt` (404) |
| Impact | Disponibilité mesurable seulement via `/` |

### 3.7 Documentation
| Rubrique | Constat |
|---|---|
| Existant | README (stack, installation, `.env`, équipes, journal) ; Swagger dans les routes |
| Lacunes | Pas de `.env.example` ; `PORT` non documenté ; journal arrêté à la semaine 2 ; pas de documentation d'architecture ; Swagger incomplet (`TaskValidation` référencé sans définition) |
| Impact | Prise en main lente ; écarts possibles entre documentation et API |

### 3.8 Gestion des secrets (Emna)
| Rubrique | Constat |
|---|---|
| Existant | `.env` ignoré, ni suivi ni présent dans l'historique ; secrets lus via `process.env` ; scan Gitleaks de `df92883` par Emna : 0 détection |
| Lacunes | Pas de `.env.example` ; pas de `.gitleaksignore`, de pre-commit ni d'étape CI Gitleaks ; aucune consigne sur la robustesse de `JWT_SECRET` |
| Précision | Un scan de l'historique complet du dépôt d'équipe a produit des détections, toutes dans `docs/mesures/v0/` (clés d'issues SonarQube, probables faux positifs, et `admin:admin` dans des commandes de documentation). Décision d'Emna ; aucune ne concerne le code ni `df92883`. Un premier scan sur le worktree était invalide (0 commit analysé) et n'est pas retenu |
| Impact | Risque de fuite non surveillé dans la durée |

### 3.9 Dépendances et reproductibilité
| Rubrique | Constat |
|---|---|
| Existant | `package-lock.json` versionné (`npm ci` réussi) |
| Lacunes | **`npm audit` : 13 vulnérabilités (2 critiques, 8 élevées, 3 modérées)** ; pas de champ `engines` ni de `.nvmrc` alors que `mongodb` 7 exige Node ≥ 20.19 ; `mongodb` 7.0.0 direct et 6.20.0 via mongoose ; dépendance superflue `all@0.0.0` ; pas de `dependabot.yml` |
| Preuve | `npm ls mongodb`, `npm ls all`, `npm audit` dans `audit-commandes.txt` |
| Impact | Comportement dépendant de la version de Node ; surface de vulnérabilités connue mais non traitée |

## 4. Rôle de chaque membre

| Domaine | Responsable | Reste à faire |
|---|---|---|
| Git et workflow | Mahran | Capture des protections de branche ; prévenir Emna pour les PDF |
| Tests | Oumayma | Aucun (absence confirmée) |
| Docker, CI/CD, déploiement | Mahran | Aucun (absence confirmée) |
| Monitoring | Oumayma + Mahran | Aucun (404 confirmé) |
| Documentation | Tous | Revue croisée du README et de Swagger |
| Secrets | Emna | Décision sur les détections de l'historique étendu |

## 5. Commandes de vérification (PowerShell)

| Domaine | Commande |
|---|---|
| Git | `git status`, `git show --no-patch v0-baseline`, `git ls-files`, `Get-Content .gitignore` |
| Tests | `npm test` ; `git ls-files \| Select-String -Pattern "postman" -CaseSensitive:$false` |
| Docker | `git ls-files \| Select-String -Pattern "docker\|compose" -CaseSensitive:$false` |
| CI / CD | `git ls-files .github` |
| Monitoring | `curl.exe -i http://localhost:5000/` et `.../health` (MongoDB et serveur démarrés) |
| Secrets | `git log --all --full-history --oneline -- .env` ; Gitleaks sur le dépôt principal (pas sur le worktree) |
| Dépendances | `npm ls mongodb`, `npm ls all`, `npm audit` |

## 6. Hors périmètre
Écriture d'un Dockerfile, d'un workflow, d'une route `/health`, correction des lacunes ou ajout d'outils au `package.json` : traités en IMPROVE, après analyse.

## 7. Lien avec la suite
Les constats alimentent le contrat qualité et le plan d'actions IMPROVE ; les lacunes « Absent » ou « Partiel » en sont les entrées.

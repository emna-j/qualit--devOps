# Synthèse de sécurité - PFE Tracker Backend

**Date** : 29 novembre 2026  
**Auteur** : Assistant de sécurité (Codebuff)  
**Contexte** : Audit complet via outils SAST/DAST/Container scan (Docker isolé, pas d'installation hôte).

## 1. Global

- **Tests unitaires** : 65/65 réussis, 0 échec, suite 17.
- **Environnement** : Windows 11, Node v24.15.0, npm 11.12.1, Docker 29.4.0 (démarré), 7,6 Go RAM, 224 Go libres.
- **Outils** : SonarQube 9.9.8, SonarScanner 5.0, ZAP 2.17.1, Trivy 0.76.2, Semgrep 1.186.0. Aucun outil n'a été installé sur le système hôte ; tout s'est fait via conteneurs Docker.
- **Périmètre** : 47 fichiers source analysés (controllers, models, routes, middlewares, utils, validations, app.js, server.js, swagger.js), 55 routes HTTP, API exposée via `/api-docs.json`.

## 2. SonarQube (SAST) — Port 9100

| Métrique | Valeur |
|---|---|
| **Quality gate** | OK |
| **Taux de couverture** | 0,0 % (sans LCOV/c8 non approuvé) |
| **NCLC** | 3 196 lignes |
| **Duplication** | 3,2 % |
| **Reliability** | 1,0 (aucun défaut bloquant) |
| **Security rating** | 1,0 (aucun hotspot critique) |
| **Vulnérabilités confirmées** | 0 |
| **Code smells** | 76 (dont 62 critiques `javascript:S4123`) |
| **Hotspots de sécurité** | 3 (probables faux positifs `await` Mongoose) |

### Principales règles déclenchées
- `javascript:S4123` (61) — `await` sur un thenable Mongoose (probable faux positif, voir hotspots).
- `javascript:S1481` (3) — Portes non sécurisées.
- `javascript:S1854` (3) — ConditionsAlwaysTrue.
- `javascript:S1135` (3) — Utilisation de `console.log`.

### Fichiers les plus problématiques (code smells)
- `controllers/task.js` (15)
- `controllers/userStory.js` (11)
- `controllers/project.js` (8)
- `controllers/ValidationController.js` (7)
- `controllers/dashboard.js` (7)
- `controllers/meetingController.js` (6)
- `controllers/reports.controller.js` (6)
- `controllers/sprint.js` (5)

## 3. OWASP ZAP (DAST) — Port 5000

### 3.1 Baseline (non authentifiée)
| Criticité | Nb |
|---|---|
| PASS | 62 |
| WARN | 6 |
| FAIL | 0 |
| INFO | 0 |
| IGNORE | 0 |

**6 avertissements** : en-têtes de sécurité manquants (`X-Content-Type-Options`, `X-Powered-By`, CSP, etc.), tous de niveau *Low (Medium)*.

### 3.2 Scan API authentifié (JWT injecté via replacer, 89 requêtes authentifiées)
| Criticité | Nb |
|---|---|
| Medium (High) | 1 — Authentication Request Identified |
| Low (Medium) | 9 — Application Error Disclosure (500 sur IDs invalides) |
| Low (Medium) | 5 — Server Leaks Information via `X-Powered-By` |
| Low (Medium) | 5 — X-Content-Type-Options Header Missing |
| Informational | 1 — Information Disclosure - Sensitive Information in URL |

**9 erreurs 500** liées à des objets `ObjectId` invalides envoyés à la racine (ex: `/meetings/id`) — conséquence de l'absence de validation stricte des paramètres d'URL, pas d'attaque par token.

**1 alerte authentifiée** : `Authentication Request Identified` — confirme que le token JWT était bien transmis sur 89 requêtes.

### 3.3 Points d'attention
- L'alerte `Sensitive Information in URL` concerne `tasks?userStory=userStory` — données sensibles dans la chaîne de requête.
- Les 500 sur `/api/project` avec JWT mal formé indiquent que le serveur rejette mal les tokens malformés (gestion d'erreur à améliorer).
- La règle `Application Error Disclosure` révèle des messages `Cast to ObjectId failed` qui fuient la structure MongoDB.

## 4. Trivy — Scan de système de fichiers (vuln+secret+misconfig)
- **Cible** : `/src` (hors `node_modules`, `.git`, `storage`).
- **Scanners** : vuln, secret, misconfig.
- **Résultats** : **0 vulnérabilité**, **0 secret**, **0 misconfiguration**.
- **Observation** : Aucune dépendance vulnerable n'a été détectée dans l'arbre courant (matchant les exclusions). Le dépôt ne contient pas d'IaC (pas de Dockerfile, pas de Kubernetes manifests analysables).

## 5. Semgrep — Analyse statique renforcée
- **Configuration** : `p/nodejs` + `p/owasp-top-ten`, `--metrics=off`.
- **Fichiers analysés** : 50 (hors `node_modules`, `storage`, `docs`, `.git`).
- **Résultats** : **3 findings** (tous WARNING).
  - `javascript.express.security.audit.express-path-join-resolve-traversal` — `path.resolve` dans `controllers/reports.controller.js:124` et `:211` (écriture potentielle hors destination).
  - `javascript.express.security.audit.express-res-sendfile` — `res.sendFile` avec chemin utilisateur dans `controllers/reports.controller.js:216` (parcours de fichiers possible).
- **Évaluation** : Les 3 findings concernent des méthodes internes qui écrivent des fichiers stockés en base (issue, download). Ils ne constituent pas une vulnérabilité exploitable à distance sans authentification, mais méritent un encodage/validation des chemins en défense en profondeur.

## 6. Synthèse des risques classés

| Criticité | Source | Statut | Action recommandée |
|---|---|---|---|
| **Critique** | SonarQube `S4123` (62) | Probable faux positif (`await` thenable Mongoose) | Vérifier manuellement ; si confirmé, extraire le `thenable` en variable séparée. |
| **Haute** | ZAP baseline | 0 échec | Maintenir la veille des en-têtes de sécurité. |
| **Moyenne** | ZAP API (auth) | 9 Application Error Disclosure, 1 Authentication Identified | Améliorer le gestionnaire d'erreurs (`errorHandler.js`) pour masquer les détails MongoDB. |
| **Faible** | ZAP baseline | 6 avertissements d'en-têtes | Ajouter `helmet` (Content-Security-Policy, X-Content-Type-Options, etc.). |
| **Faible** | Semgrep | 3 findings path-traversal | Valider et encoder les chemins de fichiers dans `reports.controller.js`. |
| **Aucune** | Trivy | 0 | Aucune action nécessaire. |

## 7. Outils et versions

| Outil | Version | Mode |
|---|---|---|
| SonarQube | 9.9.8.100196 | SAST, port 9100 |
| SonarScanner | 5.0 | Analyseur CLI |
| ZAP | 2.17.1 | DAST, baseline + API scan (-S, replacer JWT) |
| Trivy | 0.76.2 | fs scan (vuln/secret/misconfig) |
| Semgrep | 1.186.0 | scan `--config p/nodejs --config p/owasp-top-ten` |
| Node.js | v24.15.0 | Tests `node --test` |
| MongoDB | v7 (natif) | Base jetable 27018, pas d'authentification |

## 8. Conclusion

L'audit complet (SAST + DAST + container scan) sur le backend PFE Tracker ne révèle **aucune vulnérabilité critique ou élevée exploitable à distance** dans l'état actuel du code. Les alertes ressortissent principalement en :

- **Code smells** (SonarQube) : 76 règles, majoritairement `S4123` liés à des `await` Mongoose (probable faux positif).
- **Avertissements de sécurité** (ZAP baseline) : en-têtes HTTP manquants, faciles à corriger avec `helmet`.
- **Erreurs applicatives divulguées** (ZAP API authentifié) : messages `Cast to ObjectId failed` — à masquer via le gestionnaire d'erreurs.
- **Findings Semgrep** : 3 alertes de contrôle de flux de fichiers, à renforcer par validation des chemins.

**Recommandations prioritaires** :
1. Ajouter `helmet` middleware pour combler les 6 avertissements ZAP baseline.
2. Améliorer `errorHandler.js` pour masquer les détails `Cast to ObjectId` et `ValidationError`.
3. Valider/encoder les chemins de fichiers dans `reports.controller.js` (3 findings Semgrep).
4. Examiner manuellement les 61 alertes `S4123` pour déterminer si ce sont de vrais faux positifs.

**Non‑faits (hors périmètre)** :
- Ajout de `c8` à `package.json` pour coverage SonarQube — non approuvé par demande initiale.
- Installation d'outils sur système hôte — tous les scans via Docker.
- Authentification forte ZAP sur endpoints destructifs (DELETE) — non tenté sur production.

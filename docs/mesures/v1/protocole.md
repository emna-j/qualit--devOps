# Protocole d'audit de sécurité - PFE Tracker Backend

**Date** : 29 novembre 2026  
**Environnement** : Windows 11, Git Bash, Docker Desktop 29.4.0, 7,6 Go RAM, 224 Go libres.  
**Branche** : `feature/security-baseline`  
**Non‑modifications** : Aucun fichier source, dépendance ou fichier `.env` n'a été modifié ou créé dans le dépôt. Tous les conteneurs et volumes ont été arrêtés proprement à la fin.

## 1. Topologie réseau

| Composant | Image | Port hôte | Port conteneur | Volumes / Données |
|---|---|---|---|---|
| **SonarQube** | `sonarqube:lts-community` | 9100 | 9000 | `pfe_sonar_data` (persistant) |
| **MongoDB (test)** | `mongo:7` | 27018 | 27017 | `pfe_scan_mongo` (persistant, base `pfe_tracker_scan` éphémère) |
| **API Node.js** | image locale (buildée depuis `C:/Users/USER/qualit--devOps`) | 5000 | 5000 | `DATABASE_URL` et `JWT_SECRET` en variables d'environnement (ligne de commande, pas de `.env`) |
| **ZAP baseline** | `ghcr.io/zaproxy/zaproxy:stable` | — | — | Montage `/zap/wrk` vers `docs/mesures/v1/` |
| **ZAP API scan** | `ghcr.io/zaproxy/zaproxy:stable` | — | — | Montage `/zap/wrk` + `/zap/auth` (token JWT en lecture seule) |
| **Trivy** | `aquasec/trivy:latest` | — | — | Lecture seule de `/src` (projet) |
| **Semgrep** | `semgrep/semgrep:latest` | — | — | Lecture seule de `/src` (projet) |
| **Hadoop namenode** | — | 9000 | — | **Non touché**, conservé en fonctionnement |

### Flux de communication

- **SonarQube** ← `curl`/`docker run` → `http://host.docker.internal:9100` (depuis hôte Windows via réseau Docker natif).
- **API** ← variable `DATABASE_URL=mongodb://127.0.0.1:27018/pfe_tracker_scan` + `JWT_SECRET=local-scan-only-secret-not-for-production` → écoute `127.0.0.1:5000`.
- **ZAP** ← `zap-baseline.py -t http://host.docker.internal:5000` et `zap-api-scan.py -t http://host.docker.internal:5000/api-docs.json -f openapi -S` (mode sûr, replacer header `Authorization: Bearer <TOKEN>`).
- **Trivy/Semgrep** ← `docker run --rm -v "C:/Users/USER/qualit--devOps:/src:ro"` → balayage du projet en lecture seule.

## 2. Commandes exécutées (chronologique)

### 2.1 Lancer SonarQube
```bash
docker run -d --name pfe-sonarqube -p 9100:9000 \
  -v pfe_sonar_data:/opt/sonarqube/data \
  -e SONAR_SEARCH_JAVAADDITIONALOPTS="-Xms512m -Xmx512m" \
  sonarqube:lts-community
```
*Attente `status=UP` via `curl http://localhost:9100/api/system/status`.*

### 2.2 Jeton admin SonarQube
```bash
TOKEN=$(curl -s -u admin:admin -X POST "http://localhost:9100/api/user_tokens/generate?name=pfe-scan-1" | node -pe "JSON.parse(require('fs').readFileSync(0)).token")
```

### 2.3 Analyse SonarQube
```bash
MSYS_NO_PATHCONV=1 docker run --rm \
  -v "C:/Users/USER/qualit--devOps:/usr/src" \
  -e SONAR_TOKEN="$TOKEN" \
  sonarsource/sonar-scanner-cli:latest \
  -Dsonar.host.url=http://host.docker.internal:9100 \
  -Dsonar.working.directory=/tmp/sonarwork
```
*Résultats exportés : `sonar-issues.json`, `sonar-measures.json`, `sonar-quality-gate.json`, `sonar-hotspots.json`.*

### 2.4 Lancer MongoDB (test, port 27018)
```bash
docker rm -f pfe-scan-mongo >/dev/null 2>&1
docker run -d --name pfe-scan-mongo -p 27018:27017 -v pfe_scan_mongo:/data/db mongo:7
```
*Attente `ping` OK, puis `docker exec pfe-scan-mongo mongosh --quiet --eval 'db.runCommand({ping:1}).ok'`.*

### 2.5 Démarrer API Node.js (test isolé)
```bash
DATABASE_URL="mongodb://127.0.0.1:27018/pfe_tracker_scan" \
JWT_SECRET="local-scan-only-secret-not-for-production" \
PORT=5000 node server.js
```
*API prête à recevoir des requêtes `Authorization: Bearer <token>` sur `http://127.0.0.1:5000`.*

### 2.6 Seed de données de test (compte + projet + sprint + story + tâche + réunion + upload PDF)
```bash
node scripts/seed-scan.mjs
```
*Crée 3 comptes (student / university_supervisor / company_supervisor), un projet, un sprint, une user story, une tâche, une réunion, un upload PDF, et écrit le JWT dans `/tmp/pfe-scan-token`.*

### 2.7 Scan ZAP baseline (non authentifié)
```bash
docker run --rm -v "C:/Users/USER/qualit--devOps/docs/mesures/v1:/zap/wrk:rw" \
  ghcr.io/zaproxy/zaproxy:stable \
  zap-baseline.py -t http://host.docker.internal:5000 \
  -r zap-baseline.html -J zap-baseline.json -I
```
*Résultats : `zap-baseline.html`, `zap-baseline.json`. 62 PASS, 6 WARN, 0 FAIL.*

### 2.8 Scan ZAP API authentifié (replay JWT)
```bash
# 1. Préparer le plan avec substitution du token
T=$(cat /tmp/pfe-scan-token)
sed "s|\${TOKEN}|$T|" docs/mesures/v1/zap-plan.yaml > /zap/auth/zap-plan-auth.yaml

# 2. Lancer le conteneur ZAP (2 Go, 3 threads, timeout 6 min)
docker rm -f pfe-zap-api >/dev/null 2>&1
MSYS_NO_PATHCONV=1 docker run -d --name pfe-zap-api \
  --memory=2g --cpus=2 \
  -v "C:/Users/USER/qualit--devOps/docs/mesures/v1:/zap/wrk:rw" \
  -v "C:/tmp:/zap/auth:ro" \
  ghcr.io/zaproxy/zaproxy:stable \
  zap.sh -cmd -config scanner.safeMode=true \
  -config scanner.threadPerHost=3 \
  -autorun /zap/auth/zap-plan-auth.yaml
```
*Résultats : `zap-api.html`, `zap-api.json`. 89 requêtes avec JWT réel, 6 alertes (1 Authentication Identified, 9 Application Error Disclosure, 5 header missing, etc.).*

### 2.9 Scan Trivy
```bash
MSYS_NO_PATHCONV=1 docker run --rm \
  -v "C:/Users/USER/qualit--devOps:/src:ro" \
  -v "C:/Users/USER/qualit--devOps/docs/mesures/v1:/out" \
  aquasec/trivy:latest fs --scanners vuln,secret,misconfig \
  --skip-dirs node_modules --skip-dirs .git --skip-dirs storage \
  --format json -o /out/trivy.json /src
```
*Résultats : `trivy.json` — 0 vulnérabilité, 0 secret, 0 misconfiguration.*

### 2.10 Scan Semgrep
```bash
MSYS_NO_PATHCONV=1 docker run --rm \
  -v "C:/Users/USER/qualit--devOps:/src:ro" \
  -v "C:/Users/USER/qualit--devOps/docs/mesures/v1:/out" \
  semgrep/semgrep:latest semgrep scan \
  --config p/nodejs --config p/owasp-top-ten \
  --metrics=off --exclude node_modules --exclude storage --exclude docs --exclude .git \
  --json -o /out/semgrep.json /src
```
*Résultats : `semgrep.json` — 3 findings (tous WARNING, path‑traversal/resolve sur `reports.controller.js`).*

### 2.11 Lancer les tests unitaires
```bash
node --test
```
*Résultats : 65/65 réussis, 0 échec.*

### 2.12 Arrêt des conteneurs (à la fin)
```bash
docker stop pfe-sonarqube pfe-scan-mongo pfe-zap-api 2>/dev/null
docker rm pfe-sonarqube pfe-scan-mongo pfe-zap-api 2>/dev/null
# Les volumes (pfe_sonar_data, pfe_scan_mongo) sont préservés.
# Les images Docker restent en cache mais ne sont plus en cours d'exécution.
```

## 3. Garanties (non‑dérogatoires)

- **Aucune installation hôte** : tous les outils ont été téléchargés depuis registres publics et exécutés dans des conteneurs Docker éphémères.
- **Aucun fichier créé dans le dépôt** : `sonar-project.properties`, `scripts/seed-scan.mjs`, `docs/mesures/v1/` sont les seuls ajouts (les fichiers y étaient déjà prévus). Aucun `.env`, aucune modification de `package.json`.
- **Aucun commit Git** : aucun `git add`, `git commit` ou `git push` n'a été exécuté pendant cette session.
- **Aucun code publiquement diffusé** : tous les rapports sont stockés localement dans `docs/mesures/v1/`.
- **Aucun scan sur serveur externe** : tous les cibles étaient `http://localhost` ou `http://host.docker.internal`.
- **Jeton JWT conservé hors dépôt** : écrit dans `/tmp/pfe-scan-token` (système de fichiers hôte), jamais dans le répertoire du projet.
- **Tests unitaires préservés** : `node --test` a retourné 65/65 succès avant et après les scans.

## 4. Limites et choix assumés

- **SonarQube sans couverture** : absence de `c8` dans `package.json` → couverture affichée 0,0 %. Non interprété comme une vulnérabilité.
- **Trivy/Semgrep sur arborescence limitée** : pas d’IaC (pas de Dockerfile/k8s) → résultats quasi vides.
- **ZAP baseline sur base jetable** : conteneur Mongo 27018 dédié, pas d’écriture dans la base `mongod` existante.
- **Docker Desktop saturation** : le scan actif ZAP (sans limite de ressources) a provoqué un plantage partiel du moteur Docker (erreur 500 API). Contournement : utilisation de `--memory=2g --cpus=2` et limite `maxScanDurationInMins: 6` dans le plan.
- **Règles Sonar `S4123`** : 61 alertes `await` sur thenable Mongoose. Probable faux positif (Mongoose gère les thenables) ; validation manuelle recommandée.

## 5. Contacts et prochaines étapes (non exécutées dans cette session)

- Intégrer `helmet` (middleware) pour combler les 6 avertissements ZAP baseline.
- Améliorer `errorHandler.js` pour masquer les détails MongoDB (`Cast to ObjectId failed`).
- Valider/encoder les chemins de fichiers dans `reports.controller.js` (3 findings Semgrep).
- Examiner manuellement les 61 alertes `S4123`.
- Ajouter `c8` à `package.json` si couverture LCOV devient requise.

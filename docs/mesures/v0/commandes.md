# Commandes — État initial de sécurité (v0)

**Commit de référence :** `df92883b4dcda14fa0e98e04ef31ef2eedebcd87`  
**Branche :** `feature/security-baseline`

> Toutes les mesures portent sur le commit df92883 (tag v0-baseline).

Ce document centralise les commandes utilisées pour établir et analyser l'état initial de sécurité du projet PFE Tracker Backend.

**Environnement :** Windows 11, Git Bash, Docker Desktop 29.4.0.

---

## 1. Identification du commit

**Version :** Git installé sur l'environnement (version non relevée).

```bash
git rev-parse HEAD
git status
```

Résultat :
- Commit : `df92883b4dcda14fa0e98e04ef31ef2eedebcd87`
- Branche : `feature/security-baseline`

## 2. Installation et audit des dépendances — npm

**Version :** npm non relevée.  
**Date :** 29 novembre 2026 (date du protocole).

### 2.1 Installation propre

```bash
npm ci
```

Résultat : 180 packages installés, 181 packages audités.

### 2.2 Audit JSON

```bash
npm audit --json > docs/mesures/v0/npm-audit-v0.json
```

Résultat :
- Code de sortie : 1.
- Rapport : `docs/mesures/v0/npm-audit-v0.json`.

### 2.3 Audit texte

```bash
npm audit > docs/mesures/v0/npm-audit-v0.txt
```

Résultat :
- Code de sortie : 1.
- Rapport : `docs/mesures/v0/npm-audit-v0.txt`.

### 2.4 Audit production uniquement

```bash
npm audit --omit=dev > docs\mesures\v0\npm-audit-prod-v0.txt
```

Résultat :
- 10 vulnérabilités : 1 modérée, 7 hautes et 2 critiques.
- La vulnérabilité liée à `picomatch`, provenant de `nodemon` (dépendance de développement), disparaît de cet audit.

**Remarque :** le code de sortie 1 de npm audit est attendu lorsque des vulnérabilités sont détectées.

## 3. Analyse des secrets — Gitleaks

**Version :** 8.30.1.  
**Date :** 29 novembre 2026 (date du protocole).

```bash
gitleaks detect --source . --redact --report-format json --report-path docs\mesures\v0\gitleaks-v0.json --verbose
```

Résultat :
- 1 commit scanné.
- Environ 490 Ko analysés.
- Aucune fuite détectée.
- Code de sortie : 0.
- Rapport : `docs/mesures/v0/gitleaks-v0.json`.

**Remarque :** une première tentative avec Docker n'a pas abouti, car le daemon Docker ne répondait pas et Gitleaks n'était pas installé à ce moment-là. Le scan a finalement été réalisé avec Gitleaks 8.30.1.

## 4. Analyse statique du code — Semgrep

**Version :** image Docker `semgrep/semgrep:latest` (numéro exact non relevé).  
**Date :** 29 novembre 2026 (date du protocole).

```bash
MSYS_NO_PATHCONV=1 docker run --rm \
  -v "C:/Users/USER/qualit--devOps:/src:ro" \
  -v "C:/Users/USER/qualit--devOps/docs/mesures/v1:/out" \
  semgrep/semgrep:latest semgrep scan \
  --config p/nodejs --config p/owasp-top-ten \
  --metrics=off --exclude node_modules --exclude storage --exclude docs --exclude .git \
  --json -o /out/semgrep.json /src
```

Résultat :
- 3 findings détectés.
- Tous de niveau WARNING.
- Findings liés au traitement des chemins dans `reports.controller.js`.
- Rapport : `docs/mesures/v1/semgrep.json`.

## 5. Analyse des dépendances et de la configuration — Trivy

**Version :** image Docker `aquasec/trivy:latest` (numéro exact non relevé).  
**Date :** 29 novembre 2026 (date du protocole).

```bash
MSYS_NO_PATHCONV=1 docker run --rm \
  -v "C:/Users/USER/qualit--devOps:/src:ro" \
  -v "C:/Users/USER/qualit--devOps/docs/mesures/v1:/out" \
  aquasec/trivy:latest fs --scanners vuln,secret,misconfig \
  --skip-dirs node_modules --skip-dirs .git --skip-dirs storage \
  --format json -o /out/trivy.json /src
```

Résultat :
- 0 vulnérabilité détectée.
- 0 secret détecté.
- 0 mauvaise configuration détectée.
- Rapport : `docs/mesures/v1/trivy.json`.

## 6. Analyse de la qualité et de la sécurité — SonarQube

**Version :** `sonarqube:lts-community` et `sonarsource/sonar-scanner-cli:latest` (versions exactes non relevées).  
**Date :** 29 novembre 2026 (date du protocole).

### 6.1 Lancement de SonarQube

```bash
docker run -d --name pfe-sonarqube -p 9100:9000 \
  -v pfe_sonar_data:/opt/sonarqube/data \
  -e SONAR_SEARCH_JAVAADDITIONALOPTS="-Xms512m -Xmx512m" \
  sonarqube:lts-community
```

Attendre que le statut de SonarQube soit `UP`.

### 6.2 Génération du jeton

```bash
TOKEN=$(curl -s -u admin:admin -X POST "http://localhost:9100/api/user_tokens/generate?name=pfe-scan-1" | node -pe "JSON.parse(require('fs').readFileSync(0)).token")
```

### 6.3 Analyse du projet

```bash
MSYS_NO_PATHCONV=1 docker run --rm \
  -v "C:/Users/USER/qualit--devOps:/usr/src" \
  -e SONAR_TOKEN="$TOKEN" \
  sonarsource/sonar-scanner-cli:latest \
  -Dsonar.host.url=http://host.docker.internal:9100 \
  -Dsonar.working.directory=/tmp/sonarwork
```

Résultats exportés :
- `sonar-issues.json`
- `sonar-measures.json`
- `sonar-quality-gate.json`
- `sonar-hotspots.json`

Observations :
- Couverture affichée : 0,0 % (absence de `c8`).
- 61 alertes `S4123` concernant `await` sur des thenables Mongoose, à examiner manuellement.

## 7. Tests de sécurité dynamique — OWASP ZAP

**Version :** image Docker `ghcr.io/zaproxy/zaproxy:stable` (numéro exact non relevé).  
**Date :** 29 novembre 2026 (date du protocole).

### 7.1 Scan baseline non authentifié

```bash
docker run --rm -v "C:/Users/USER/qualit--devOps/docs/mesures/v1:/zap/wrk:rw" \
  ghcr.io/zaproxy/zaproxy:stable \
  zap-baseline.py -t http://host.docker.internal:5000 \
  -r zap-baseline.html -J zap-baseline.json -I
```

Résultats :
- 62 PASS.
- 6 WARN.
- 0 FAIL.
- Rapports : `zap-baseline.html` et `zap-baseline.json`.

### 7.2 Préparation du plan authentifié

```bash
T=$(cat /tmp/pfe-scan-token)
sed "s|\${TOKEN}|$T|" docs/mesures/v1/zap-plan.yaml > /zap/auth/zap-plan-auth.yaml
```

### 7.3 Scan API authentifié

```bash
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

Résultats :
- 89 requêtes authentifiées avec JWT.
- 6 alertes signalées.
- Rapports : `zap-api.html` et `zap-api.json`.

## 8. Synthèse des commandes et outils

| Outil | Version / image | Résultat principal |
|---|---|---|
| Git | Non relevée | Identification du commit |
| npm audit | Non relevée | 11 vulnérabilités initiales |
| Gitleaks | 8.30.1 | 0 fuite |
| Semgrep | latest | 3 findings WARNING |
| Trivy | latest | 0 vulnérabilité, 0 secret, 0 misconfiguration |
| SonarQube | lts-community | 61 alertes S4123 à examiner |
| OWASP ZAP | stable | 6 WARN baseline, 6 alertes API |

**Précision :** les résultats Semgrep, Trivy, SonarQube et ZAP proviennent des analyses décrites dans le protocole et sont enregistrés dans `docs/mesures/v1/`. Ils ne doivent pas être présentés comme des résultats v0.

Les tags `latest`, `stable` et `lts-community` désignent les images utilisées ; les numéros de versions exacts ne sont pas disponibles dans les informations conservées.

---

## 9. Nettoyage de l'environnement

```bash
docker stop pfe-sonarqube pfe-scan-mongo pfe-zap-api 2>/dev/null
docker rm pfe-sonarqube pfe-scan-mongo pfe-zap-api 2>/dev/null
```

Les volumes persistants sont conservés.

## 10. Précautions et limites

- Aucun fichier source ni `package.json` n'a été modifié pendant les scans.
- Les analyses Docker ont utilisé des montages en lecture seule pour Semgrep et Trivy.
- Les scans ont ciblé l'environnement local de test.
- Le jeton JWT de test a été conservé hors du dépôt.
- La couverture SonarQube n'est pas interprétable comme une mesure de vulnérabilité.
- Les alertes doivent être validées manuellement avant toute correction.
- Les versions exactes des images Docker doivent être récupérées depuis les images utilisées si une traçabilité stricte est exigée.

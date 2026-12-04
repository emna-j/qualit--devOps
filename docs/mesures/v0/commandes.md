# Commandes ÔÇö ├ëtat initial de s├®curit├® (v0)

**Commit de r├®f├®rence :** `df92883b4dcda14fa0e98e04ef31ef2eedebcd87`  
**Branche :** `feature/security-baseline`

> Toutes les mesures portent sur le commit df92883 (tag v0-baseline).

Ce document centralise les commandes utilis├®es pour ├®tablir et analyser l'├®tat initial de s├®curit├® du projet PFE Tracker Backend.

**Environnement :** Windows 11, Git Bash, Docker Desktop 29.4.0.

---

## 1. Identification du commit

**Version :** Git install├® sur l'environnement (version non relev├®e).

```bash
git rev-parse HEAD
git status
```

R├®sultat :
- Commit : `df92883b4dcda14fa0e98e04ef31ef2eedebcd87`
- Branche : `feature/security-baseline`

## 2. Installation et audit des d├®pendances ÔÇö npm

**Version :** npm non relev├®e.  
**Date :** 29 novembre 2026 (date du protocole).

### 2.1 Installation propre

```bash
npm ci
```

R├®sultat : 180 packages install├®s, 181 packages audit├®s.

### 2.2 Audit JSON

```bash
npm audit --json > docs/mesures/v0/npm-audit-v0.json
```

R├®sultat :
- Code de sortie : 1.
- Rapport : `docs/mesures/v0/npm-audit-v0.json`.

### 2.3 Audit texte

```bash
npm audit > docs/mesures/v0/npm-audit-v0.txt
```

R├®sultat :
- Code de sortie : 1.
- Rapport : `docs/mesures/v0/npm-audit-v0.txt`.

### 2.4 Audit production uniquement

```bash
npm audit --omit=dev > docs\mesures\v0\npm-audit-prod-v0.txt
```

R├®sultat :
- 10 vuln├®rabilit├®s : 1 mod├®r├®e, 7 hautes et 2 critiques.
- La vuln├®rabilit├® li├®e ├á `picomatch`, provenant de `nodemon` (d├®pendance de d├®veloppement), dispara├«t de cet audit.

**Remarque :** le code de sortie 1 de npm audit est attendu lorsque des vuln├®rabilit├®s sont d├®tect├®es.

## 3. Analyse des secrets ÔÇö Gitleaks

**Version :** 8.30.1.  
**Date :** 29 novembre 2026 (date du protocole).

```bash
gitleaks detect --source . --redact --report-format json --report-path docs\mesures\v0\gitleaks-v0.json --verbose
```

R├®sultat :
- 1 commit scann├®.
- Environ 490 Ko analys├®s.
- Aucune fuite d├®tect├®e.
- Code de sortie : 0.
- Rapport : `docs/mesures/v0/gitleaks-v0.json`.

**Remarque :** une premi├¿re tentative avec Docker n'a pas abouti, car le daemon Docker ne r├®pondait pas et Gitleaks n'├®tait pas install├® ├á ce moment-l├á. Le scan a finalement ├®t├® r├®alis├® avec Gitleaks 8.30.1.

## 4. Analyse statique du code ÔÇö Semgrep

**Version :** image Docker `semgrep/semgrep:latest` (num├®ro exact non relev├®).  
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

R├®sultat :
- 3 findings d├®tect├®s.
- Tous de niveau WARNING.
- Findings li├®s au traitement des chemins dans `reports.controller.js`.
- Rapport : `docs/mesures/v1/semgrep.json`.

## 5. Analyse des d├®pendances et de la configuration ÔÇö Trivy

**Version :** image Docker `aquasec/trivy:latest` (num├®ro exact non relev├®).  
**Date :** 29 novembre 2026 (date du protocole).

```bash
MSYS_NO_PATHCONV=1 docker run --rm \
  -v "C:/Users/USER/qualit--devOps:/src:ro" \
  -v "C:/Users/USER/qualit--devOps/docs/mesures/v1:/out" \
  aquasec/trivy:latest fs --scanners vuln,secret,misconfig \
  --skip-dirs node_modules --skip-dirs .git --skip-dirs storage \
  --format json -o /out/trivy.json /src
```

R├®sultat :
- 0 vuln├®rabilit├® d├®tect├®e.
- 0 secret d├®tect├®.
- 0 mauvaise configuration d├®tect├®e.
- Rapport : `docs/mesures/v1/trivy.json`.

## 6. Analyse de la qualit├® et de la s├®curit├® ÔÇö SonarQube

**Version :** `sonarqube:lts-community` et `sonarsource/sonar-scanner-cli:latest` (versions exactes non relev├®es).  
**Date :** 29 novembre 2026 (date du protocole).

### 6.1 Lancement de SonarQube

```bash
docker run -d --name pfe-sonarqube -p 9100:9000 \
  -v pfe_sonar_data:/opt/sonarqube/data \
  -e SONAR_SEARCH_JAVAADDITIONALOPTS="-Xms512m -Xmx512m" \
  sonarqube:lts-community
```

Attendre que le statut de SonarQube soit `UP`.

### 6.2 G├®n├®ration du jeton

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

R├®sultats export├®s :
- `sonar-issues.json`
- `sonar-measures.json`
- `sonar-quality-gate.json`
- `sonar-hotspots.json`

Observations :
- Couverture affich├®e : 0,0 % (absence de `c8`).
- 61 alertes `S4123` concernant `await` sur des thenables Mongoose, ├á examiner manuellement.

## 7. Tests de s├®curit├® dynamique ÔÇö OWASP ZAP

**Version :** image Docker `ghcr.io/zaproxy/zaproxy:stable` (num├®ro exact non relev├®).  
**Date :** 29 novembre 2026 (date du protocole).

### 7.1 Scan baseline non authentifi├®

```bash
docker run --rm -v "C:/Users/USER/qualit--devOps/docs/mesures/v1:/zap/wrk:rw" \
  ghcr.io/zaproxy/zaproxy:stable \
  zap-baseline.py -t http://host.docker.internal:5000 \
  -r zap-baseline.html -J zap-baseline.json -I
```

R├®sultats :
- 62 PASS.
- 6 WARN.
- 0 FAIL.
- Rapports : `zap-baseline.html` et `zap-baseline.json`.

### 7.2 Pr├®paration du plan authentifi├®

```bash
T=$(cat /tmp/pfe-scan-token)
sed "s|\${TOKEN}|$T|" docs/mesures/v1/zap-plan.yaml > /zap/auth/zap-plan-auth.yaml
```

### 7.3 Scan API authentifi├®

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

R├®sultats :
- 89 requ├¬tes authentifi├®es avec JWT.
- 6 alertes signal├®es.
- Rapports : `zap-api.html` et `zap-api.json`.

## 8. Synth├¿se des commandes et outils

| Outil | Version / image | R├®sultat principal |
|---|---|---|
| Git | Non relev├®e | Identification du commit |
| npm audit | Non relev├®e | 11 vuln├®rabilit├®s initiales |
| Gitleaks | 8.30.1 | 0 fuite |
| Semgrep | latest | 3 findings WARNING |
| Trivy | latest | 0 vuln├®rabilit├®, 0 secret, 0 misconfiguration |
| SonarQube | lts-community | 61 alertes S4123 ├á examiner |
| OWASP ZAP | stable | 6 WARN baseline, 6 alertes API |

**Pr├®cision :** les r├®sultats Semgrep, Trivy, SonarQube et ZAP proviennent des analyses d├®crites dans le protocole et sont enregistr├®s dans `docs/mesures/v1/`. Ils ne doivent pas ├¬tre pr├®sent├®s comme des r├®sultats v0.

Les tags `latest`, `stable` et `lts-community` d├®signent les images utilis├®es ; les num├®ros de versions exacts ne sont pas disponibles dans les informations conserv├®es.

---

## 9. Nettoyage de l'environnement

```bash
docker stop pfe-sonarqube pfe-scan-mongo pfe-zap-api 2>/dev/null
docker rm pfe-sonarqube pfe-scan-mongo pfe-zap-api 2>/dev/null
```

Les volumes persistants sont conserv├®s.

## 10. Pr├®cautions et limites

- Aucun fichier source ni `package.json` n'a ├®t├® modifi├® pendant les scans.
- Les analyses Docker ont utilis├® des montages en lecture seule pour Semgrep et Trivy.
- Les scans ont cibl├® l'environnement local de test.
- Le jeton JWT de test a ├®t├® conserv├® hors du d├®p├┤t.
- La couverture SonarQube n'est pas interpr├®table comme une mesure de vuln├®rabilit├®.
- Les alertes doivent ├¬tre valid├®es manuellement avant toute correction.
- Les versions exactes des images Docker doivent ├¬tre r├®cup├®r├®es depuis les images utilis├®es si une tra├ºabilit├® stricte est exig├®e.

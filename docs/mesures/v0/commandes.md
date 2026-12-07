# Commandes de mesure — V0

Toutes les mesures doivent être exécutées sur le tag `v0-baseline`, sans modification du code.

## npm audit
npm audit --omit=dev --json > docs/mesures/v0/securite/npm-audit-v0.json

## Gitleaks — commit de référence
gitleaks git . --log-opts="df92883" --report-format json --report-path docs/mesures/v0/securite/gitleaks-baseline-v0.json --redact

## Gitleaks — historique étendu
gitleaks git . --report-format json --report-path docs/mesures/v0/securite/gitleaks-v0.json --redact

## Semgrep
semgrep scan --config p/security-audit --metrics=off --json --output docs/mesures/v0/securite/semgrep-v0.json .

## OWASP ZAP
docker run --rm -t --mount "type=bind,source=<DOSSIER_SECURITE>,target=/zap/wrk" ghcr.io/zaproxy/zaproxy:stable zap-baseline.py -t http://host.docker.internal:5000 -J zap-baseline-v0.json -r zap-baseline-v0.html

## SonarQube
Analyse non finalisée dans cette baseline. Ne pas déclarer de résultat sans rapport effectivement généré.

# Rapport de sécurité — Baseline V0

## Contexte
- Référence : tag `v0-baseline`
- Commit : `df92883`
- Périmètre : mesures de sécurité du backend, sans correction du code.

## 1. npm audit
- Commande : `npm audit --omit=dev --json`
- Résultat : 10 vulnérabilités.
- Détail : 1 modérée, 7 élevées, 2 critiques.
- Interprétation : présence de dépendances présentant des vulnérabilités à analyser.
- Preuve : `securite/npm-audit-v0.json`.

## 2. Gitleaks
- Version : 8.30.1.
- Scan du commit de référence : 0 détection.
- Scan étendu de l'historique : 82 détections.
- Attention : 76 détections du scan étendu sont des faux positifs liés aux artefacts de mesure ajoutés ultérieurement. Ce résultat ne doit pas être confondu avec le scan du commit de référence.
- Preuves : `securite/gitleaks-baseline-v0.json` et `securite/gitleaks-v0.json`.

## 3. Semgrep
- Version : 1.188.0.
- Configuration : `p/security-audit`.
- Résultat : 23 règles exécutées, 0 finding.
- Limite : 3 fichiers de plus de 1 Mo ont été ignorés.
- Preuve : `securite/semgrep-v0.json`.

## 4. OWASP ZAP
- Version : 2.17.1.
- Cible : `http://localhost:5000`.
- Résultat : 62 PASS, 6 WARN, 0 FAIL.
- Alertes : en-têtes CSP, CORP, Permissions-Policy, X-Powered-By, X-Content-Type-Options et contenu cacheable.
- Interprétation : les avertissements concernent principalement les en-têtes HTTP et les politiques de cache. Ils nécessitent une analyse avant toute correction.
- Preuves : `securite/zap-baseline-v0.json` et `securite/zap-baseline-v0.html`.

## 5. SonarQube
- Analyse non finalisée : authentification du scanner non résolue.
- Aucun résultat SonarQube n'est déclaré dans cette baseline.
- Cette mesure reste à compléter.

## 6. Contrôles d'autorisation
- Vérification des contrôles d'autorisation et des accès aux propriétés à compléter.
- Aucun résultat n'est inventé ou déclaré comme validé.

## Conclusion
Les mesures npm audit, Gitleaks, Semgrep et OWASP ZAP ont produit des rapports exploitables. SonarQube et les vérifications détaillées des autorisations restent à compléter. Aucune correction du code n'a été effectuée dans cette phase de mesure.

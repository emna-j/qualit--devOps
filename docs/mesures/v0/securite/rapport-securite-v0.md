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
## 6. Contrôles d'autorisation et accès aux propriétés

Une analyse statique manuelle des routes, middlewares, contrôleurs et modèles a été réalisée.

| ID | Constat | Risque indicatif |
|---|---|---|
| SEC-01 | La récupération des réunions utilise `Meeting.find()` sans filtrage par utilisateur ou projet. | Élevé |
| SEC-02 | La consultation, modification et suppression d'une réunion par identifiant ne vérifient pas systématiquement son propriétaire. | Élevé |
| SEC-03 | La validation de l'association entre une réunion et le projet de la tâche est incomplète ou commentée. | Moyen |
| SEC-04 | La récupération des validations d'une tâche ne vérifie pas systématiquement l'appartenance du superviseur au projet concerné. | Élevé |
| SEC-05 | L'inscription publique accepte des rôles de superviseur transmis dans le corps de la requête, sans mécanisme d'approbation observé dans le code examiné. | Élevé |
| SEC-06 | La route de consultation des versions de rapports impose le rôle superviseur alors que sa documentation annonce également les étudiants. | Moyen |
| SEC-07 | Le contrôleur utilise une propriété `project` sur le modèle Meeting, alors que cette propriété n'apparaît pas dans le schéma examiné. Ce point reste à confirmer en exécution. | À confirmer |

**Contrôles positifs observés :**
- Vérification du JWT et récupération de l'utilisateur dans le middleware d'authentification.
- Contrôle des rôles sur plusieurs routes.
- Vérification de l'accès au projet dans certaines opérations liées aux rapports.
- Vérification de l'association du superviseur au projet dans le processus de validation des tâches.

**Limites :**
- Analyse statique du code uniquement.
- Les constats n'ont pas tous été confirmés par des tests dynamiques.
- Les niveaux de risque sont indicatifs.

## Conclusion

Les mesures npm audit, Gitleaks, Semgrep et OWASP ZAP ont produit des rapports exploitables sur la baseline V0.

L'analyse statique manuelle des autorisations a également identifié sept points à examiner, dont plusieurs risques potentiels de contrôle d'accès.

L'analyse SonarQube n'a pas été finalisée en raison d'un problème d'authentification du scanner. Les tests dynamiques d'autorisation restent à réaliser.

Aucune correction du code source n'a été effectuée pendant cette phase de mesure. Les constats identifiés serviront de référence pour la phase IMPROVE.

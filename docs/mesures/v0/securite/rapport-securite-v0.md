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

- Version serveur : 9.9.8.100196.
- Projet : `PFE-Backend-V0`.
- Référence analysée : `v0-baseline` (`df92883`).
- Fichiers indexés : 51, dont 41 fichiers JavaScript analysés.
- Quality Gate : Passed.
- Bugs : 0.
- Vulnérabilités détectées : 0.
- Security Hotspots : 3, avec 0 % examinés.
- Security Review Rating : E.
- Security Rating : A.
- Reliability Rating : A.
- Maintainability Rating : A.
- Code Smells : 67.
- Dette technique estimée : 3 h 21 min.
- Duplication : 0 %.

**Couverture :** 0 % affiché par SonarQube, car aucun rapport de couverture n'a été importé. 653 lignes sont à couvrir.

**Interprétation :** le Quality Gate est passé et aucun bug ou vulnérabilité n'a été détecté par cette analyse. Toutefois, les trois Security Hotspots restent à examiner. Le résultat de couverture ne permet pas de conclure sur la couverture réelle des tests.

- Preuve : `securite/sonar-summary-v0.json`..
### 5.1. Détail des Security Hotspots

L'analyse SonarQube a identifié trois Security Hotspots. Ces alertes nécessitent une revue afin de déterminer si elles représentent effectivement un risque exploitable. Elles ne constituent pas automatiquement des vulnérabilités confirmées.

| ID | Fichier | Règle SonarQube | Constat | Risque potentiel |
|---|---|---|---|---|
| SH-01 | `middlewares/multer.js` | `javascript:S5693` | Limite de taille des contenus téléversés à vérifier. | Consommation excessive de mémoire, de stockage ou de ressources lors de l'envoi de fichiers volumineux. |
| SH-02 | `models/User.js` | `javascript:S5852` | Expression régulière utilisée pour valider les adresses e-mail. | Temps de traitement excessif sur certaines entrées malformées (risque ReDoS). |
| SH-03 | `middlewares/multer.js` | `javascript:S2245` | Utilisation de `Math.random()` pour générer une partie du nom du fichier. | Prévisibilité potentielle des noms de fichiers si ceux-ci sont accessibles ou devinables. |

**État de la revue :** les trois hotspots sont affichés avec le statut `To review` dans SonarQube. Leur exploitation réelle n'a pas encore été confirmée.

**Actions envisagées pour la phase IMPROVE :**
- SH-01 : vérifier et définir des limites explicites sur la taille et le nombre de fichiers téléversés.
- SH-02 : examiner et simplifier la validation des adresses e-mail afin d'éviter les expressions régulières coûteuses.
- SH-03 : envisager un générateur cryptographiquement sécurisé, tel que `crypto.randomUUID()`, pour générer les noms de fichiers.

**Preuve :** résultats des trois Security Hotspots dans SonarQube, projet `PFE-Backend-V0`, analyse `v0-baseline` du 5 décembre 2026.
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

Les mesures npm audit, Gitleaks, Semgrep, OWASP ZAP et SonarQube ont produit des résultats exploitables sur la baseline V0.

L'analyse statique manuelle des autorisations a également identifié sept points à examiner, dont plusieurs risques potentiels de contrôle d'accès.

Les résultats mettent notamment en évidence des dépendances vulnérables, des alertes sur les en-têtes HTTP, des Security Hotspots non examinés et des problèmes potentiels de contrôle d'accès.

Les tests dynamiques d'autorisation restent à réaliser. Les résultats de mesure constituent la référence pour la phase ANALYZE, puis pour la phase IMPROVE.

Aucune correction du code source n'a été effectuée pendant cette phase de mesure.

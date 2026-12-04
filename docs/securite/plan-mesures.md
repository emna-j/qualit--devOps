# Plan de mesures de sécurité — PFE Tracker Backend

> **Phase DMAIC :** DEFINE  
> **Responsable :** Emna Jouini (Sécurité / DevSecOps)  
> **Tâche :** E4 — Définition des outils et des commandes de mesure  
> **Référence v0 :** tag `v0-baseline` (commit `df92883`)  
> **Document associé :** `analyse-besoins.md`  
> **Modèle qualité associé :** `modele-qualite.md`  
> **Périmètre :** API Backend PFE Tracker

---

## 1. Objectif

Ce document définit les outils, les commandes et les procédures nécessaires pour mesurer les 18 métriques de sécurité définies dans `modele-qualite.md`.

Les mesures permettent d'évaluer les cinq sous-caractéristiques retenues de la sécurité selon ISO/IEC 25010:2023 :

- Confidentialité
- Intégrité
- Authenticité
- Responsabilité
- Résistance

L'objectif est de disposer de résultats reproductibles, vérifiables et comparables entre la version initiale v0 et la version finale v1.

Les outils automatisés complètent les tests fonctionnels et les tests d'autorisation. Aucun outil d'analyse statique ne remplace la vérification des contrôles d'accès métier.

## 2. Environnement de mesure

### 2.1 Environnement technique

Environnement de référence utilisé lors de la préparation des mesures :

| Élément | Environnement |
|---|---|
| Système | Windows 11 |
| Terminal | PowerShell |
| Runtime | Node.js |
| Gestionnaire de paquets | npm |
| Conteneurisation | Docker |
| Analyse des dépendances | npm audit |
| Analyse statique | Semgrep |
| Analyse dynamique | OWASP ZAP |
| Détection des secrets | Gitleaks |
| Scan complémentaire | Trivy |
| Tests API | Node.js test runner et Supertest |

Les versions exactes des outils doivent être enregistrées au moment de chaque campagne de mesure.

### 2.2 Préparation du projet

Les commandes suivantes doivent être exécutées dans un environnement de mesure propre.

Depuis la racine du dépôt :

```powershell
git status
git tag --list v0-baseline
git show v0-baseline --stat
```

Créer un espace de travail indépendant pour la mesure v0 :

```powershell
git worktree add ..\qualit-devops-v0 v0-baseline
cd ..\qualit-devops-v0
```

Installer les dépendances à partir du fichier de verrouillage :

```powershell
npm ci
```

Vérifier les versions :

```powershell
node --version
npm --version
docker --version
```

Les versions de Semgrep, Gitleaks, Trivy et OWASP ZAP doivent également être consignées.

**Important :** aucune correction du code ne doit être effectuée avant la fin de la campagne de mesure v0.

## 3. Organisation des résultats

Les résultats doivent être conservés dans le dépôt afin de permettre leur vérification.

Arborescence proposée :

```text
docs/
└── mesures/
    ├── v0/
    │   ├── npm-audit.json
    │   ├── gitleaks.json
    │   ├── semgrep.json
    │   ├── zap-baseline.html
    │   ├── zap-api.html
    │   ├── tests-securite.txt
    │   └── synthese.md
    │
    └── v1/
        ├── npm-audit.json
        ├── gitleaks.json
        ├── semgrep.json
        ├── zap-baseline.html
        ├── zap-api.html
        ├── tests-securite.txt
        └── synthese.md
```

Chaque résultat doit être associé à :

- La version du code mesurée.
- La date de mesure.
- La version de l'outil.
- La commande exécutée.
- Le résultat brut.
- La valeur de la métrique calculée.
- Les éventuels faux positifs et leurs justifications.

## 4. Outils et commandes

### 4.1 Tests d'intégration API

**Outils :** Node.js Test Runner et Supertest.

Objectif : vérifier les comportements de l'API en matière d'authentification, d'autorisation, d'intégrité des données et de validation des entrées.

Commande :

```powershell
node --test
```

Les tests doivent utiliser des comptes et des données de test isolés.

Les scénarios doivent notamment couvrir :

- Un utilisateur non authentifié.
- Un utilisateur authentifié sans autorisation.
- Un utilisateur propriétaire d'une ressource.
- Un utilisateur non propriétaire.
- Un utilisateur avec un rôle étudiant.
- Un utilisateur avec un rôle encadrant.
- Des requêtes contenant des champs non autorisés.
- Des fichiers non conformes.

Les réponses HTTP et les données persistées doivent être vérifiées.

### 4.2 Analyse des dépendances

**Outil :** npm audit.

Objectif : identifier les vulnérabilités connues dans les dépendances de production.

Commande :

```powershell
npm audit --omit=dev --json | Out-File docs/mesures/v0/npm-audit.json -Encoding utf8
```

La commande doit être exécutée sur l'état du projet mesuré.

Indicateur :

Nombre de vulnérabilités de niveau `high` et `critical`.

Les vulnérabilités doivent être classées par niveau de gravité.

### 4.3 Détection des secrets

**Outil :** Gitleaks.

Objectif : rechercher les secrets potentiellement exposés dans le dépôt et son historique Git.

Commande :

```powershell
gitleaks detect --source . --redact --report-format json --report-path docs/mesures/v0/gitleaks.json
```

L'analyse doit couvrir l'historique Git, et pas uniquement les fichiers présents dans le dernier commit.

Les résultats doivent être examinés sans exposer les valeurs sensibles.

Indicateur :

Nombre de secrets détectés.

### 4.4 Analyse statique de sécurité

**Outil :** Semgrep.

Objectif : détecter les problèmes de sécurité dans le code source.

Règles utilisées :

- `p/nodejs`
- `p/owasp-top-ten`

Commande :

```powershell
semgrep scan --config p/nodejs --config p/owasp-top-ten --json --output docs/mesures/v0/semgrep.json
```

Les alertes de niveau WARNING ou supérieur doivent être examinées.

Chaque faux positif doit être documenté avec :

- Le fichier concerné.
- La ligne concernée.
- La règle déclenchée.
- La justification de l'exclusion éventuelle.

Indicateur :

Nombre d'alertes Semgrep de niveau WARNING ou supérieur.

### 4.5 Analyse dynamique de sécurité

**Outil :** OWASP ZAP.

Objectif : détecter les problèmes de sécurité visibles depuis l'interface HTTP de l'API.

Deux analyses complémentaires sont prévues.

**A. ZAP Baseline**

Cette analyse recherche notamment les en-têtes HTTP de sécurité manquants.

Commande Docker :

```powershell
docker run --rm -t -v "${PWD}:/zap/wrk/:rw" ghcr.io/zaproxy/zaproxy:stable zap-baseline.py -t http://host.docker.internal:3000 -r zap-baseline.html
```

L'adresse et le port doivent correspondre à l'API de test réellement démarrée.

**B. Analyse API authentifiée**

L'analyse API doit utiliser une définition de l'API et une configuration d'authentification adaptées au projet.

Le jeton JWT de test doit être fourni à ZAP par une configuration sécurisée, sans être enregistré dans le dépôt.

Les routes nécessitant une authentification doivent être testées avec les autorisations appropriées.

Les rapports HTML et les alertes doivent être conservés.

Indicateurs :

- Nombre d'alertes Application Error Disclosure.
- Nombre d'avertissements ZAP Baseline.

### 4.6 Vérification complémentaire des dépendances et conteneurs

**Outil :** Trivy.

Objectif : effectuer une vérification complémentaire des vulnérabilités connues dans les composants analysés.

Commande indicative :

```powershell
trivy fs --scanners vuln .
```

Le rapport doit être conservé séparément.

Trivy constitue une vérification complémentaire. La métrique SEC-RS1 reste calculée à partir de `npm audit --omit=dev`.

Toute différence entre les deux outils doit être analysée et expliquée.

## 5. Procédure de mesure par sous-caractéristique

### 5.1 Confidentialité

| ID | Métrique | Méthode de mesure | Outil |
|---|---|---|---|
| SEC-C1 | Taux de lectures cloisonnées | Tester la lecture des ressources d'un autre projet et calculer le pourcentage de refus corrects. | Supertest |
| SEC-C2 | Divulgation d'erreurs applicatives | Examiner les alertes Application Error Disclosure. | OWASP ZAP |
| SEC-C3 | Réponses 500 contenant un message interne | Provoquer des erreurs contrôlées et inspecter le corps des réponses. | Supertest |
| SEC-C4 | Secrets dans le dépôt et l'historique | Analyser l'historique Git et compter les secrets détectés. | Gitleaks |

### 5.2 Intégrité

| ID | Métrique | Méthode de mesure | Outil |
|---|---|---|---|
| SEC-I1 | Taux d'écritures cloisonnées | Tester les opérations POST, PATCH, PUT et DELETE avec un utilisateur non propriétaire. | Supertest |
| SEC-I2 | Champs protégés modifiables par affectation de masse | Envoyer les champs protégés et vérifier les données persistées. | Supertest |
| SEC-I3 | Champs injectables dans les rapports HTML | Injecter des valeurs HTML de test et inspecter le rapport généré. | Supertest et inspection HTML |

### 5.3 Authenticité

| ID | Métrique | Méthode de mesure | Outil |
|---|---|---|---|
| SEC-A1 | Taux de rejet correct des requêtes non authentifiées | Tester chaque route protégée sans JWT, avec JWT invalide et JWT expiré. | Supertest |
| SEC-A2 | Rôles privilégiés auto-attribuables | Tenter de créer un compte avec un rôle d'encadrant. | Supertest |
| SEC-A3 | Résistance à la force brute | Effectuer des tentatives de connexion échouées depuis une même IP. | Supertest |
| SEC-A4 | Robustesse du secret JWT | Démarrer l'application avec un secret absent ou inférieur à 32 octets. | Test de démarrage |
| SEC-A5 | Politique de mot de passe | Tester l'inscription avec des mots de passe de différentes longueurs. | Supertest |

### 5.4 Responsabilité

| ID | Métrique | Méthode de mesure | Outil |
|---|---|---|---|
| SEC-R1 | Taux de journalisation des événements de sécurité | Déclencher les événements définis et vérifier les journaux produits. | Scénarios de test et lecture des logs |
| SEC-R2 | Intégrité des champs de traçabilité | Tenter de modifier les champs de traçabilité via l'API et vérifier les données persistées. | Supertest |

### 5.5 Résistance

| ID | Métrique | Méthode de mesure | Outil |
|---|---|---|---|
| SEC-RS1 | Vulnérabilités hautes et critiques des dépendances de production | Compter les vulnérabilités HIGH et CRITICAL. | npm audit |
| SEC-RS2 | Alertes d'analyse statique de sécurité | Compter les alertes WARNING ou supérieures. | Semgrep |
| SEC-RS3 | En-têtes HTTP de sécurité manquants | Examiner les avertissements du scan baseline. | OWASP ZAP |
| SEC-RS4 | Fichiers non conformes acceptés au téléversement | Tester les fichiers non conformes et compter ceux acceptés. | Supertest |

## 6. Calcul des métriques

Les résultats sont calculés selon les formules définies dans `modele-qualite.md`.

Pour les métriques exprimées en pourcentage :

```text
Taux = (Nombre de cas conformes / Nombre total de cas testés) × 100
```

Pour les métriques exprimées en nombre :

```text
Valeur = Nombre d'alertes ou de cas non conformes détectés
```

Pour les métriques binaires :

```text
Résultat = Oui / Non
```

Les seuils cibles v1 sont ceux définis dans `modele-qualite.md`. Ils ne doivent pas être modifiés sans justification et validation de l'équipe.

## 7. Conservation des preuves

Pour garantir la traçabilité des résultats, les éléments suivants doivent être archivés :

| Élément | Preuve attendue |
|---|---|
| Tests API | Sortie des tests et rapports |
| npm audit | Rapport JSON |
| Gitleaks | Rapport JSON expurgé |
| Semgrep | Rapport JSON |
| OWASP ZAP | Rapports HTML |
| Trivy | Sortie ou rapport de scan |
| Tests manuels | Résultats et scénarios exécutés |
| Environnement | Versions des outils et paramètres |

Les preuves doivent être classées dans `docs/mesures/v0/` ou `docs/mesures/v1/`.

Aucun mot de passe, token JWT, secret ou donnée personnelle ne doit être ajouté aux rapports versionnés.

## 8. Comparaison v0 et v1

La comparaison doit respecter les conditions suivantes :

1. Utiliser le tag `v0-baseline` pour la version initiale.
2. Utiliser le tag `v1-final` pour la version finale.
3. Employer les mêmes outils et versions.
4. Utiliser les mêmes paramètres de configuration.
5. Rejouer les mêmes scénarios de tests.
6. Archiver les résultats bruts.
7. Calculer les métriques avec les mêmes formules.

Les valeurs antérieures du 29/11/2026 restent indicatives tant que leur correspondance avec le commit `df92883` n'a pas été vérifiée.

Les valeurs non mesurées doivent rester indiquées « à mesurer ».

## 9. Quality Gate de sécurité

Les contrôles suivants sont considérés comme bloquants selon le modèle qualité :

| Contrôle | Condition attendue |
|---|---|
| SEC-RS1 | 0 vulnérabilité HIGH ou CRITICAL |
| SEC-RS2 | 0 alerte non justifiée |
| SEC-C4 | 0 secret détecté |
| SEC-A1 | 100 % de rejet correct |
| SEC-C1 | 100 % de lectures cloisonnées |
| SEC-I1 | 100 % d'écritures cloisonnées |

Les faux positifs doivent être justifiés par écrit et validés lors d'une revue.

## 10. Limites et précautions

Les outils automatisés ne détectent pas nécessairement toutes les failles de sécurité.

En particulier :

- Semgrep ne garantit pas l'absence de vulnérabilités métier.
- SonarQube ne remplace pas les tests d'autorisation.
- npm audit dépend des vulnérabilités connues dans les dépendances.
- OWASP ZAP ne couvre que les comportements accessibles pendant le scan.
- Gitleaks peut produire des alertes nécessitant une vérification.
- Trivy et npm audit peuvent produire des résultats différents selon leur périmètre.

Les tests d'intégration restent indispensables pour vérifier les droits d'accès, les rôles et la propriété des ressources.

## 11. Conclusion

Ce plan définit les outils et les procédures nécessaires pour mesurer les 18 métriques de sécurité du backend PFE Tracker.

Il assure la reproductibilité des campagnes de mesure, la conservation des preuves et la comparaison entre la baseline v0 et la version finale v1.

Il complète les documents `analyse-besoins.md` et `modele-qualite.md` et contribue à la préparation de la phase MEASURE de la méthodologie DMAIC.
# Contrat qualité — PFE Tracker Backend

> **Phase DMAIC :** DEFINE — verrou commun Qualité du Logiciel × DevOps & IaC
> **Version du contrat :** 1.0 (consolidation du 05/12/2026) — **statut : à valider par les trois membres** (voir §11)
> **Équipe :** Emna Jouini (Sécurité / DevSecOps) · Oumayma Jouini (Fiabilité, qualité en utilisation) · Mahran Ben Khamsa (Maintenabilité, industrialisation, chef de projet)
> **Référence mesurée :** tag `v0-baseline` → commit `df92883b4dcda14fa0e98e04ef31ef2eedebcd87` (tag annoté ; l'identifiant `fc5653b…` renvoyé par `git rev-parse v0-baseline` est celui de l'objet tag, pas du commit)
> **Cible de comparaison :** tag `v1-final`, mesuré avec les mêmes outils, versions et paramètres
> **Sources intégrées :** `docs/securite/*`, `docs/fiabilite/*`, `docs/maintenabilite/*`, `docs/questionnaire/analyse.md`, `docs/qualite-utilisation/protocole.md`, `docs/mesures/v0/*`

Ce fichier est la **référence unique** : ce qu'on mesure, avec quel outil, et à partir de quel seuil le résultat est jugé acceptable. Toute modification d'un seuil passe par la règle du §8 et apparaît dans l'historique Git.

**Légende des statuts de seuil**
- **Validé** : défini par le membre responsable dans son document.
- **Proposé †** : ajouté ou complété lors de la consolidation (le document du membre était muet ou incohérent). Le responsable indiqué doit le confirmer, l'ajuster ou le refuser avant la fin de Define (§10).

**Légende des valeurs v0**
- Un chiffre n'apparaît que s'il vient d'un fichier brut archivé dans `docs/mesures/v0/` ou d'une vérification reproductible indiquée. Sinon : **à mesurer**.
- **estimation revue** : déduit de la lecture du code, à confirmer par un test en MEASURE. Ce n'est pas une mesure.
- Les valeurs de la campagne du 29/11/2026 (liée à une branche, sans traçabilité vers `df92883`) ne sont **pas** reprises comme valeurs v0.

---

## 1. Périmètre du produit et contexte d'utilisation

| Élément | Contenu (vérifié sur `df92883`) |
|---|---|
| Produit | API REST Node.js (≥ 20.19) / Express 5 / MongoDB (Mongoose) de suivi de PFE : projets, sprints, user stories, tâches, réunions, validations des encadrants, rapports (PDF/Word téléversés et HTML générés) |
| Taille | 44 fichiers JavaScript, 5 112 lignes (`wc -l`), 43 routes déclarées, 9 schémas Mongoose, 1 seule classe (`AppError`) |
| Critère de taille de l'énoncé | Atteint par les **lignes** (5 112 ≥ 1 500), pas par les classes (1 < 15) : à écrire tel quel dans la fiche de cadrage |
| Acteurs | `student`, `university_supervisor`, `company_supervisor`, anonyme (inscription, connexion, documentation) |
| Contexte d'utilisation | Usage quotidien (4 répondants sur 6) ou hebdomadaire (2 sur 6) par des étudiants et leurs encadrants ; exécution actuelle en local, base MongoDB Atlas |
| État DevOps initial | Aucun test, aucun Dockerfile, aucune CI, aucun `/health`, aucun `.env.example` ; `.gitignore` limité à `node_modules/` et `.env` |
| Hors périmètre | Hébergement, client front-end, configuration Atlas. **Aucune fonctionnalité métier nouvelle** (interdiction de principe de l'énoncé) |

---

## 2. Référentiel normatif et justification

| Modèle | Référence retenue | Justification |
|---|---|---|
| Qualité du produit | **ISO/IEC 25010:2023** | Remplace la version 2011. Apporte la sous-caractéristique *Résistance* (Sécurité), qui correspond aux contrôles DevSecOps, et renomme *Maturité* en *Absence de défaillance* (Fiabilité) |
| Qualité du code source | ISO/IEC 5055 (via SonarQube) | Exigé par l'énoncé (famille « ISO 5055 ») |
| Qualité à l'utilisation | Caractéristiques de l'énoncé : efficacité, efficience, satisfaction, absence de risque, couverture du contexte | Voir la note ci-dessous |

**Note sur la qualité à l'utilisation.** `docs/qualite-utilisation/protocole.md` cite ISO/IEC 25019:2023 mais emploie les cinq caractéristiques du modèle d'utilisation de 2011 (celles de l'énoncé). D'après une synthèse secondaire (arc42), la norme 25019:2023 a restructuré ce modèle autour de *Beneficialness*, *Freedom from risk* et *Acceptability*. **Décision de consolidation :** conserver le vocabulaire de l'énoncé, qui sert de référence de notation, et citer « modèle de qualité à l'utilisation d'ISO/IEC 25010:2011, repris par l'énoncé ». La correspondance avec 25019:2023 est à vérifier dans le texte de la norme et à valider avec l'enseignante du module Qualité (§10, D6).

**Principe commun :** un outil ne mesure pas directement une sous-caractéristique ISO. Chaque métrique est un **indicateur** relié à une sous-caractéristique par un besoin et un défaut constaté. Les seuils sont **les nôtres**, pas ceux par défaut des outils.

---

## 3. Caractéristiques retenues et justification

Trois caractéristiques du produit (dans la fourchette de 2 à 4 de l'énoncé), chacune portée par un membre.

| Priorité | Caractéristique | Responsable | Sous-caractéristiques retenues | Sous-caractéristiques écartées |
|---|---|---|---|---|
| 1 | **Fiabilité** | Oumayma | Absence de défaillance, Disponibilité, Tolérance aux fautes ; Récupérabilité **conditionnelle** | — |
| 2 | **Sécurité** | Emna | Confidentialité, Intégrité, Authenticité, Responsabilité, Résistance | Non-répudiation : aucune exigence de preuve juridique pour un suivi de PFE |
| 3 | **Maintenabilité** | Mahran | Analysabilité, Modifiabilité, Modularité, Testabilité | Réutilisabilité : API à usage unique |

**Pourquoi ces trois, dans cet ordre (questionnaire, 6 répondants dont 3 développeurs, tendances exploratoires).**
- **Fiabilité en tête.** « Absence d'erreurs et de plantages » et « Disponibilité » obtiennent les moyennes les plus hautes (3,00/5) ; 5 répondants citent la perte de données, 4 l'indisponibilité. Le constat technique va dans le même sens : l'application ne démarre pas sous Linux (§9, E5).
- **Sécurité en deuxième.** Moyenne 2,83/5 seulement, et les 6 répondants n'ont jamais subi d'accès non autorisé dans d'autres outils. Le questionnaire **ne suffit donc pas** à la justifier : elle repose sur la revue de code (2 risques critiques : inscription avec rôle d'encadrant, routes User Stories sans authentification) et sur les 10 vulnérabilités de dépendances de `npm audit`.
- **Maintenabilité en troisième.** Elle n'est pas dans la grille d'importance (Q9). Elle repose sur les 3 développeurs : compréhension du code 5,00/5 et importance des tests/CI 5,00/5, mais modification sans régression 3,67/5 ; et sur la revue de code (fichier `utils/report.js` de 935 lignes, aucun test).
- **Non retenues :** *Efficacité de performance* (rapidité : 2,17/5, la plus basse) et *Capacité d'interaction* restent des **mesures d'appui** (PERF-1, §4.2 ; qualité à l'utilisation, §5), sans cible bloquante.

**Constats du questionnaire → effet sur le contrat**

| Constat (répondants) | Décision | Effet sur le contrat |
|---|---|---|
| Messages d'erreur peu clairs (6/6) | Vérifier précision et cohérence des erreurs | REL-TF-01, SEC-C2, SEC-C3, UTI-3 (clarté des erreurs ≥ 4/5) |
| Perte de données (5/6) | Tester l'enregistrement et la persistance | REL-MAT-01 : scénarios « créer puis relire, y compris après redémarrage » |
| Documentation insuffisante (5/6) | Vérifier la documentation de l'API | Règle de pérennisation (README) et question dédiée de UTI-3 ; pas de seuil bloquant |
| Lenteur (4/6) | Mesurer les temps de réponse | PERF-1 (appui), UTI-2 |
| Indisponibilité (4/6) | Tester démarrage et disponibilité | REL-MAT-02, REL-AV-01 |
| Accès refusé sans explication (4/6) | Contrôler le message des refus | SEC-C1 (réponse 403/404 explicite), UTI-3 |
| Tests/CI et Docker jugés essentiels par les développeurs (5,00/5) | Outiller le dépôt | TST-1 à TST-3, Quality Gate (§7), compose de bout en bout |

---

## 4. Mesures, outils et seuils

**Typage des familles de l'énoncé :** `ISO5055` (qualité du code source), `OO` (orientées objet), `WEB` (applications web / API), `PROC` (processus, DORA). `TEST` désigne les métriques obtenues par tests fonctionnels ou d'autorisation écrits par l'équipe, qui n'appartiennent à aucune des trois familles de produit de l'énoncé. Les commandes exactes sont au §6 ; la formule détaillée de chaque métrique est dans le document source du membre.

### 4.1 Sécurité — Emna (source : `docs/securite/modele-qualite.md`, `plan-mesures.md`)

| ID | Famille | Métrique (méthode) | v0 | Seuil v1 | Statut |
|---|---|---|---|---|---|
| SEC-C1 | TEST | Taux de lectures cloisonnées (GET refusés pour un non-associé au projet / GET renvoyant des données) | à mesurer (estimation revue : < 50 %) | **100 %** | Validé |
| SEC-C2 | WEB | Alertes ZAP « Application Error Disclosure » (scan API authentifié) | à mesurer (le scan authentifié n'a pas été fait ; 9 du 29/11 abandonné) | **0** | Validé |
| SEC-C3 | TEST | Réponses 500 contenant un message interne (%) | à mesurer | **0 %** | Validé |
| SEC-C4 | ISO5055 | Secrets détectés par Gitleaks sur l'historique | **0** au commit `df92883` ; historique étendu : 82 détections, toutes sous `docs/mesures/v0/` (voir E3) | **0**, ou faux positif justifié par écrit | Validé |
| SEC-C5 | ISO5055 | Fichiers téléversés suivis par Git (`git ls-files storage \| wc -l`) | **10** (PDF dans `storage/uploads`, vérifié sur `df92883`) | **0** | Proposé † Emna |
| SEC-I1 | TEST | Taux d'écritures cloisonnées (POST/PATCH/PUT/DELETE refusés à un non-propriétaire) | à mesurer (estimation revue : sprints, réunions, user stories non cloisonnés) | **100 %** | Validé |
| SEC-I2 | TEST | Champs protégés modifiables par affectation de masse | à mesurer (estimation revue : ≥ 7) | **0** | Validé |
| SEC-I3 | TEST | Champs injectables dans les rapports HTML | à mesurer (estimation revue : ≥ 6) | **0** | Validé |
| SEC-A1 | TEST | Rejet 401 des requêtes sans JWT / JWT invalide / JWT expiré | à mesurer (estimation revue : User Stories sans JWT ; erreurs JWT en 500) | **100 %**, 0 réponse 2xx, 0 réponse 500 | Validé |
| SEC-A2 | TEST | Rôles d'encadrant obtenus via `POST /api/auth/signup` | 2 (estimation revue ; schéma Zod `role` accepte les 3 rôles) | **0** | Validé |
| SEC-A3 | TEST | Échecs de connexion acceptés depuis une IP en 15 min avant 429 | illimité (estimation revue) | **≤ 10**, puis 429 | Validé |
| SEC-A4 | TEST | Démarrage refusé si `JWT_SECRET` absent ou < 32 octets | non (estimation revue) | **oui** | Validé |
| SEC-A5 | TEST | Longueur minimale du mot de passe | **6** (`validations/userValidation.js`, vérifié) | **≥ 8** | Validé |
| SEC-A6 | ISO5055 | Security Hotspots SonarQube examinés (%) | **0 %** : 3 hotspots, note de revue E (`sonar-summary-v0.json`) | **100 %** (note A) | Proposé † Emna |
| SEC-R1 | TEST | Événements de sécurité journalisés (horodatage, utilisateur, action) | 0 % (estimation revue : `console.log` seulement) | **100 %** des événements listés | Validé |
| SEC-R2 | TEST | Champs de traçabilité modifiables via l'API | à mesurer (estimation revue : ≥ 3) | **0** | Validé |
| SEC-RS1 | ISO5055 | Vulnérabilités high + critical des dépendances de production (`npm audit --omit=dev`) | **9** (2 critiques : `mongoose`, `proxy-addr` ; 7 hautes) ; 1 modérée en plus | **0** | Validé |
| SEC-RS2 | ISO5055 | Alertes Semgrep de niveau WARNING ou plus | `p/security-audit` seul : **0** ; configuration contractuelle (voir E2) : à mesurer | **0**, ou faux positif justifié | Validé, configuration † Emna |
| SEC-RS3 | WEB | Avertissements ZAP baseline | **6 WARN**, 0 FAIL (en-têtes CSP, CORP, Permissions-Policy, X-Powered-By, X-Content-Type-Options ; contenu cacheable) | **0**, ou exception justifiée | Validé |
| SEC-RS4 | TEST | Fichiers non conformes acceptés au téléversement | à mesurer (estimation revue : ≥ 2) | **0** | Validé |

Total : **20 métriques** (18 d'origine + SEC-C5 et SEC-A6). Interprétation à retenir : SonarQube annonce « Security rating A, 0 vulnérabilité, Quality Gate Passed » alors que la revue de code relève 2 risques critiques de contrôle d'accès. Les analyseurs statiques ne voient pas ces failles ; c'est pourquoi SEC-C1, I1, I2, A1 et A2 reposent sur des **tests d'autorisation**.

### 4.2 Fiabilité — Oumayma (source : `docs/fiabilite/modele-qualite.md`, `plan-mesures.md`)

Le document d'origine définit formules et preuves mais **aucun seuil, aucune commande, aucune valeur v0** : les seuils ci-dessous sont des propositions de consolidation à confirmer (D2).

| ID | Sous-caractéristique | Famille | Métrique (méthode) | v0 | Seuil v1 | Statut |
|---|---|---|---|---|---|---|
| REL-MAT-01 | Absence de défaillance | TEST | Taux de réussite des scénarios API valides (inclut persistance : créer puis relire) | à mesurer (nécessite le patch de démarrage, voir E5) | **100 %** | Proposé † Oumayma |
| REL-MAT-02 | Absence de défaillance | TEST | Taux de démarrage réussi sous Linux (≥ 10 tentatives ; v1 : `docker compose up` puis `/health`) | **échec constaté** : `ERR_MODULE_NOT_FOUND` (`../models/sprint.js`), vérifié sous Node 22 ; taux sur 10 tentatives à archiver | **100 %** | Proposé † Oumayma |
| REL-SQ-01 | Absence de défaillance | ISO5055 | Bugs SonarQube et note de fiabilité | **0 bug, note A** (`sonar-summary-v0.json`) | **0 bug, note A** (non-régression) | Proposé † Oumayma |
| REL-AV-01 | Disponibilité | TEST | Disponibilité observée : vérifications `/health` réussies / total, après déploiement | **non mesurable** : pas de `/health` (seule la route `/` existe) et pas de démarrage sous Linux | **100 %** | Proposé † Oumayma |
| REL-TF-01 | Tolérance aux fautes | TEST | Taux de gestion correcte des erreurs fonctionnelles (entrée invalide, identifiant inexistant ou mal formé, JSON incorrect) ; le serveur reste opérationnel | à mesurer | **100 %**, 0 réponse 500 évitable | Proposé † Oumayma |
| REL-RC-01 | Récupérabilité (conditionnelle) | TEST | Temps de reprise après arrêt du conteneur | N/A en v0 (aucun mécanisme de reprise) | **≤ 60 s** si `restart` Compose présent en v1 ; sinon N/A justifiée, sans effet sur le gate | Proposé † Oumayma |
| PERF-1 | (appui, hors caractéristiques retenues) | WEB | Latence p95 sur 5 endpoints (k6 ou autocannon) | à mesurer | **≤ 120 % de la valeur v0**, non bloquant | Proposé † Oumayma |

**Décisions de périmètre** (pour éviter les doublons demandés par le plan d'Oumayma) : les erreurs d'authentification JWT sont mesurées **uniquement** par SEC-A1 ; REL-TF-01 ne couvre que les erreurs fonctionnelles. La couverture de tests est mesurée **uniquement** par TST-1/TST-2 (Mahran).

**Interprétation à retenir :** SonarQube donne 0 bug et la note A alors que l'application ne démarre pas sous Linux. Cet écart justifie REL-MAT-02, qu'un analyseur statique ne peut pas remplacer.

### 4.3 Maintenabilité — Mahran (source : `docs/maintenabilite/modele-qualite.md`, `analyse.md`)

| ID | Sous-caractéristique | Famille | Métrique (méthode) | v0 | Seuil v1 | Statut |
|---|---|---|---|---|---|---|
| ANA-1 | Analysabilité | OO (module) | Complexité cyclomatique par fonction, Lizard (moyenne, max, % > 10) | à mesurer | aucune fonction > 15 **et** ≥ 90 % des fonctions ≤ 10 | Validé |
| ANA-2 | Analysabilité | OO (module) | Taille des fonctions en NLOC, Lizard | à mesurer | ≥ 90 % des fonctions ≤ 50 lignes | Validé (convention d'équipe) |
| ANA-3 | Analysabilité | ISO5055 | Complexité cognitive Sonar (totale, fonctions > 15) | à mesurer (absente de la synthèse Sonar) | aucune fonction > 15 | Validé |
| MOD-1 | Modifiabilité | ISO5055 | Densité de lignes dupliquées (SonarQube ; jscpd en recoupement) | **0 %**, 0 bloc | **≤ 3 %** | Validé |
| MOD-2 | Modifiabilité | ISO5055 | Dette technique (`sqale_index`, ratio, note) | **3 h 21 min (201 min)**, note A ; ratio à relever | ratio ≤ 5 % (note A) **et** dette ≤ 100 min (−50 % vs v0) | Validé ; second critère † Mahran |
| MOD-3 | Modifiabilité | ISO5055 | Code smells SonarQube | **67** | 0 smell bloquant ou critique ; total < 67 | Validé |
| MOD-4 | Modifiabilité | ISO5055 | Définitions dupliquées du validateur d'identifiant Mongo (`grep` sur `validations/`) | **4** (un par fichier de validation, vérifié) | **1** | Proposé † Mahran |
| MDL-1 | Modularité | OO (module) | Cycles de dépendances (`madge --circular`) | à mesurer | **0** | Validé |
| TST-1 | Testabilité | ISO5055 | Couverture de lignes (c8, source unique, importée dans Sonar) | **0 %** : aucun test au baseline ; 653 lignes à couvrir | **≥ 60 %** | Validé ; confirmation Oumayma attendue |
| TST-2 | Testabilité | ISO5055 | Couverture de branches (c8) | **0 %** (aucun test) | **≥ 50 %** | Validé ; confirmation Oumayma attendue |
| TST-3 | Testabilité | ISO5055 | Outillage : script `test`, framework, linter, couverture (oui/non dans `package.json`) | **non** (script `test` par défaut, seul `nodemon` en devDependencies, vérifié) | **oui** | Validé |
| OO-1 | Modularité | OO | Nombre de classes, DIT, LCOM | **1 classe** (`AppError`), DIT 2 (`AppError → Error → Object`), LCOM non informatif ; 9 schémas Mongoose | rapporté avant/après, **sans seuil** | Proposé † Mahran |

**Justification de la famille « orientées objet » (à valider avec les enseignants).** Le code est quasi sans classes (1 classe, 9 schémas déclaratifs) : LCOM et DIT sont rapportés avec leur valeur mais ne sont pas informatifs. Ils sont **complétés par des métriques de module** (CCN, taille, cycles, couplage `madge --json`), seul équivalent pertinent pour du JavaScript fonctionnel. Aucun outil du type CKJM n'existe pour JavaScript.

**Interprétations à retenir.**
- MOD-1 : le seuil ≤ 3 % est **déjà atteint** (0 %) alors que l'analyse relève des copier-coller (validateur d'identifiant ×4, contrôles d'autorisation ×8). Il sert de garde-fou de non-régression ; MOD-4 mesure la duplication réelle.
- MOD-2 : la note A est déjà atteinte, d'où le critère de réduction relative.
- TST-1 : `0 %` vaut « aucun test existe », pas « tests insuffisants ».

### 4.4 Famille « applications web / API » et mesures d'appui

L'application est une **API** : la famille « web » est adaptée en conséquence (adaptation à faire valider par les enseignants, D6).

| Mesure | Outil | Statut | Rôle |
|---|---|---|---|
| Alertes et en-têtes de sécurité | OWASP ZAP baseline (SEC-RS3) et scan API (SEC-C2) | dans le contrat | Alimente la Sécurité |
| Latence p50/p95, débit, taux d'erreur sur 5 endpoints | k6 (PERF-1) | dans le contrat | Appui (lenteur citée par 4/6) |
| Performance, accessibilité, bonnes pratiques de `/api-docs` | Lighthouse CLI | **informatif**, hors Quality Gate | Mesure l'interface Swagger tierce, valeur limitée |

---

## 5. Qualité à l'utilisation — Oumayma (source : `docs/qualite-utilisation/protocole.md`)

**Terrain de mesure :** l'environnement de *staging* livré en phase 4 (déploiement local reproductible `deploy.sh`). Sur v0, seules les mesures automatisables sont faites, avec le patch de démarrage (E5).

**Protocole (résumé).** Participants anonymes (P01, P02…), **au moins 5**, profils étudiant, encadrant universitaire, encadrant en entreprise ; 7 scénarios SC-01 à SC-07 (connexion et projet, sprints et user stories, tâches et historique, tableau de bord, projets de l'encadrant, rapports, validations) plus des vérifications d'accès non autorisé sur données fictives, sans action destructive. Aucune valeur n'est saisie avant exécution réelle ; un scénario inexécutable est « N/A » justifié, pas un échec.

| ID | Caractéristique | Métrique | Seuil v1 | Statut |
|---|---|---|---|---|
| UTI-1 | Efficacité | Taux de réussite des tâches sans assistance directe (réussies / tentées) | **≥ 90 %** | Proposé † Oumayma |
| UTI-2 | Efficience | Durée moyenne des tâches réussies (s) ; nombre de requêtes par scénario | **≤ valeur v0** (pas de dégradation : aucune action du plan ne cible l'efficience) | Proposé † Oumayma |
| UTI-3 | Satisfaction | Score **SUS** (0–100) ; question Likert 1–5 sur la clarté des messages d'erreur | **SUS ≥ 68** ; clarté des erreurs **≥ 4/5** | Proposé † Oumayma |
| UTI-4 | Absence de risque | Accès non autorisés et pertes de données observés pendant les scénarios | **0** | Proposé † Oumayma |
| UTI-5 | Couverture du contexte | Participants par profil, scénarios exécutés, scénarios N/A | **≥ 5 participants, les 3 profils représentés** (condition d'interprétation, non bloquante) | Proposé † Oumayma |

Valeurs v0 : **à mesurer** (aucune session réalisée). Le protocole d'origine utilise une échelle Likert 1–5 sans seuil ; l'ajout du SUS suit le plan de l'enseignant (seuil 68 puis 75). Limite à écrire dans le rapport : les testeurs utilisent une API via Swagger ou Postman, pas une interface finale, donc le SUS mesure surtout la documentation et les messages d'erreur.

---

## 6. Commandes et configuration des outils

Mêmes outils, versions et paramètres en v0 et en v1. Exclusions communes : `node_modules/`, `storage/`, `docs/`, `coverage/`, `reports/`, fichiers de tests.

| Outil (version figée) | Métriques | Commande de référence |
|---|---|---|
| SonarQube 9.9.8.100196 + scanner (clé `pfe-tracker-backend-v0`) | ANA-3, MOD-1 à MOD-3, REL-SQ-01, SEC-A6 | `sonar-scanner` avec `sonar-project.properties` versionné (exclusions ci-dessus) ; export `api/measures/component` avec `metricKeys=ncloc,complexity,cognitive_complexity,duplicated_lines_density,sqale_index,sqale_debt_ratio,code_smells,bugs,vulnerabilities,security_hotspots_reviewed,coverage` ; jeton dans `SONAR_TOKEN`, jamais dans le dépôt |
| Lizard (à figer) | ANA-1, ANA-2 | `lizard -l javascript -x "./node_modules/*" -x "./storage/*" -x "./docs/*" --csv .` ; alertes : `-C 10 -L 50 -w` |
| madge (à figer) | MDL-1, couplage | `npx madge --circular --extensions js .` ; `npx madge --json --extensions js .` |
| jscpd (à figer) | MOD-1 (recoupement) | `npx jscpd . --ignore "**/node_modules/**,**/storage/**,**/docs/**" --reporters console,json` |
| c8 (à figer) | TST-1, TST-2 | `npx c8 --all --exclude "node_modules/**" --reporter=text --reporter=lcov npm test` |
| Node test runner + Supertest | SEC-C1, C3, I1 à I3, A1 à A5, R1, R2, RS4 ; REL-MAT-01/02, REL-TF-01 | `node --test` sur une base MongoDB dédiée aux tests |
| npm audit | SEC-RS1 | `npm audit --omit=dev --json` (gate : `--audit-level=high`) |
| Gitleaks 8.30.1 | SEC-C4 | `gitleaks git . --report-format json --redact` (historique complet) ; commit de référence : `--log-opts="df92883"` |
| Semgrep 1.188.0 | SEC-RS2 | `semgrep scan --config p/security-audit --config p/nodejs --config p/owasp-top-ten --metrics=off --severity WARNING --json` |
| OWASP ZAP 2.17.1 | SEC-RS3, SEC-C2 | `zap-baseline.py -t http://host.docker.internal:5000 -J … -r …` ; scan API authentifié avec jeton fourni par variable d'environnement |
| k6 (à figer) | PERF-1, UTI-2 | script versionné sous `infra/measure/` |
| Git | SEC-C5, MOD-4, DORA | `git ls-files storage \| wc -l` ; `grep -rnE "(mongoIdSchema\|objectIdSchema)\s*=" validations` ; `scripts/dora.sh` |

Versions à relever au moment de chaque campagne et à consigner dans `docs/maintenabilite/environnement-mesure.md` (fiche de versions) : Node (22 LTS proposé, minimum 20.19.0), npm, Git, Python, Lizard, jscpd, madge, c8, Docker, k6. Environnement de mesure : Linux (natif, WSL2 ou conteneur), checkout propre du tag (`git worktree add ../pfe-v0 v0-baseline`), `npm ci`, base MongoDB locale dédiée, résultats bruts dans `docs/mesures/v0/` puis `docs/mesures/v1/`.

---

## 7. Métriques de processus (DORA) — Mahran, avec Oumayma pour le suivi des incidents

| ID | Indicateur | Méthode (script `scripts/dora.sh`) | v0 | Seuil v1 | Statut |
|---|---|---|---|---|---|
| DORA-DF | Fréquence de déploiement | Déploiements vers *staging* tracés par la CI ÷ durée | **non mesurable** : aucun déploiement tracé, aucun registre (`rapport-dora-v0.md`) | **1 déploiement par fusion vers `main`** (100 % des fusions déployées) | Proposé † Mahran |
| DORA-LT | Délai de mise en production | Médiane commit → fusion dans `main` (`git log --merges --first-parent main`, ou `gh pr list --state merged --json createdAt,mergedAt`), puis commit → *staging* | **à mesurer** sur l'historique du dépôt d'origine cloné avec son historique | **médiane ≤ 24 h** ; durée du pipeline ≤ 15 min | Proposé † Mahran |
| DORA-CFR | Taux de déploiements problématiques | Déploiements suivis d'un correctif (`fix:` ou `revert`) sur les mêmes fichiers sous 48 h ÷ total | **non mesurable** (aucun déploiement) | **≤ 20 %** (faible volume : 1 sur 5 toléré) | Proposé † Mahran |
| DORA-MTTR | Temps de rétablissement | Détection d'un défaut bloquant → correction effective en *staging* | **N/A justifié** : aucun incident daté ; le crash au démarrage sous Linux illustre l'absence de mesure | **médiane ≤ 4 h** | Proposé † Mahran |

Le rapport DORA de v0 ne couvre que 2 des 4 indicateurs. Les deux autres restent à produire en MEASURE (voir §9, E4).

---

## 8. Quality Gate (phase Control) et règles de modification

### 8.1 Seuils du futur Quality Gate bloquant

Conçu à partir **de ce contrat**, pas des valeurs par défaut de l'outil. Le gate « Sonar way » a d'ailleurs affiché *Passed* sur v0 avec 0 % de couverture et 3 hotspots non examinés. Le pipeline passe au rouge et la fusion est refusée dès qu'une condition bloquante échoue. Un gate en simple avertissement ne compte pas.

| Condition bloquante | Métrique | Contrôle |
|---|---|---|
| Tous les tests passent | REL-MAT-01, REL-TF-01, SEC-A1, SEC-C1, SEC-I1 = 100 % | `node --test` |
| Couverture | TST-1 ≥ 60 %, TST-2 ≥ 50 % | c8 puis Sonar |
| Sonar (conditions sur le code global) | REL-SQ-01 : 0 bug ; 0 vulnérabilité ; SEC-A6 : hotspots 100 % examinés ; MOD-1 ≤ 3 % ; MOD-2 note A ; MOD-3 : 0 smell bloquant ou critique | Gate Sonar personnalisé |
| Complexité | ANA-1 : aucune fonction > 15 | `lizard -C 15 -w` (code de sortie) |
| Cycles | MDL-1 = 0 | `madge --circular` (code de sortie) |
| Dépendances | SEC-RS1 = 0 high/critical | `npm audit --omit=dev --audit-level=high` |
| Secrets | SEC-C4 = 0 | Gitleaks |
| Analyse statique de sécurité | SEC-RS2 = 0 WARNING non justifié | Semgrep `--error` |
| Santé après déploiement | REL-AV-01 = 100 % | *smoke test* `/health` ; le pipeline échoue sinon |

**Mesurées, publiées dans le tableau de bord, non bloquantes :** SEC-RS3, SEC-C2 (ZAP), PERF-1, OO-1, ANA-2, DORA, UTI-1 à UTI-5, Lighthouse. La part « ≥ 90 % des fonctions ≤ 10 » d'ANA-1 est rapportée, la limite dure de 15 bloque.

**Démonstration attendue :** un pipeline vert sur le code conforme, un pipeline rouge provoqué par un commit qui dégrade volontairement une métrique bloquante (par exemple une fonction de complexité > 15).

**Activation :** le gate passe en mode bloquant en phase Control, une fois les cibles atteintes ; avant, les mêmes contrôles tournent en lecture seule pour alimenter le tableau de bord.

### 8.2 Règle de mesure

1. **Référence figée.** Mesures sur un checkout propre du tag, sans correction préalable du produit ; ne jamais déplacer ni recréer `v0-baseline`.
2. **Mêmes outils et paramètres** en v0 et en v1. Un changement d'outil, de version ou de règle invalide la comparaison.
3. **Preuve brute** archivée pour chaque valeur (JSON, HTML, CSV, sortie de tests) avec la commande, la date et la version de l'outil.
4. **Source unique par métrique** : couverture = c8 ; duplication = SonarQube ; vulnérabilités de dépendances = `npm audit`.
5. **Faux positifs :** une alerte écartée est justifiée par écrit (fichier, ligne, règle, raison) et son nombre est rapporté. On ne les marque pas dans Sonar avant la mesure de référence.
6. **Aucun secret, jeton, donnée personnelle** dans les résultats ni dans le dépôt.
7. **Aucune valeur inventée :** « à mesurer » tant que l'outil n'a pas tourné.

### 8.3 Règle de modification des seuils

Toute modification d'un seuil passe par :
1. un commit dédié `docs(quality): <seuil modifié>` dont le message contient la **justification** ;
2. une Pull Request vers `develop` **relue par un autre membre** ;
3. une ligne ajoutée à l'historique ci-dessous et au registre des décisions (`docs/maintenabilite/organisation-suivi.md`) ;
4. pour un **assouplissement** : accord écrit des trois membres. Un durcissement peut être fait par le responsable de la métrique.

Un seuil non atteint n'est pas une faute ; il doit être expliqué dans le tableau de bord (ce qui a manqué, ce qu'il aurait fallu).

| Version | Date | Modification | Justification | Auteur |
|---|---|---|---|---|
| 1.0 | 05/12/2026 | Création : consolidation des modèles de qualité des trois membres, ajouts marqués † | Clôture de Define | équipe |

---

## 9. Écarts relevés lors de la consolidation et décisions

| # | Écart constaté | Décision dans ce contrat | Responsable |
|---|---|---|---|
| E1 | `git rev-parse v0-baseline` renvoie `fc5653b…`, identifiant de l'**objet tag** ; le rapport DORA le présente comme « commit de référence ». Le commit est `df92883` (`git rev-parse 'v0-baseline^{commit}'`) | Référence = `df92883b4dcda14fa0e98e04ef31ef2eedebcd87` partout ; corriger `docs/mesures/v0/dora/rapport-dora-v0.md` | Emna |
| E2 | Le plan prévoit Semgrep avec `p/nodejs` + `p/owasp-top-ten` ; la mesure v0 a utilisé `p/security-audit` (23 règles, 0 résultat, 3 fichiers de plus de 1 Mo ignorés) | Configuration contractuelle = union des trois jeux de règles, version 1.188.0. La valeur v0 de `p/security-audit` est conservée comme sous-mesure ; l'union est à mesurer sur `v0-baseline` | Emna |
| E3 | Gitleaks sur l'historique complet : 82 détections, **toutes** dans des artefacts de mesure supprimés ou réécrits depuis (`docs/mesures/v0/`) : 79 clés internes SonarQube (`generic-api-key`) et 3 `curl -u` avec les identifiants **par défaut** d'une instance SonarQube locale. Le rapport de sécurité n'en classe que 76 comme faux positifs. Les valeurs restent dans l'historique Git et dans le champ `Match` de `gitleaks-v0.json` | Proposition de tri : 79 faux positifs + 3 identifiants par défaut non sensibles, tous à justifier par écrit ; ajouter un fichier d'exceptions pour que la condition « 0 secret » reste vérifiable ; ne plus committer d'identifiants, même par défaut | Emna |
| E4 | Le rapport DORA v0 ne traite que DF et CFR (« non mesurables ») ; délai de mise en production et temps de rétablissement ne sont pas couverts | Les quatre indicateurs sont définis au §7 ; DORA-LT se mesure sur l'historique du dépôt d'origine (énoncé §2.3) ; DORA-MTTR documenté en N/A justifié | Mahran, Oumayma |
| E5 | L'application ne démarre pas sous Linux : `utils/report.js` importe `../models/sprint.js` alors que le fichier est `models/Sprint.js` (échec reproduit sous Node 22 sur une extraction de `df92883`, `ERR_MODULE_NOT_FOUND`). SonarQube annonce pourtant 0 bug | Mesures statiques non affectées. Mesures dynamiques (REL-MAT-01, REL-TF-01, SEC-*, PERF-1, UTI-*) : patch d'une ligne stocké à part (`infra/measure/v0-boot.patch`), jamais appliqué à `v0-baseline`. L'échec est lui-même une donnée v0 de fiabilité (REL-MAT-02) et un incident pour DORA-MTTR | Oumayma, Mahran |
| E6 | Vocabulaire de la norme : « Maturité » (modèle de fiabilité) est le terme de 2011 ; protocole d'utilisation cité en 25019:2023 avec les caractéristiques de 2011 | « Absence de défaillance » partout (REL-MAT-xx conservé comme identifiant) ; note du §2 sur la qualité à l'utilisation | Oumayma |
| E7 | La fiabilité n'a ni seuils, ni commandes, ni valeurs v0 ; la qualité à l'utilisation n'a pas de seuils ; `docs/fiabilite/plan-tests.md` n'existe pas | Seuils proposés aux §4.2 et §5 (†), commandes au §6 ; plan de tests à écrire | Oumayma |
| E8 | Couverture : Mahran propose c8 comme source unique, sans confirmation d'Oumayma | c8 adopté, Sonar importe `lcov.info` ; confirmation à consigner | Oumayma |
| E9 | 10 PDF téléversés sont suivis par Git dans `storage/uploads` (contenu non examiné, possibles données de PFE) alors que l'audit écrit qu'ils « pourraient » l'être | SEC-C5 ajouté ; à intégrer à l'audit DevOps (gestion des secrets et du dépôt) | Emna, Mahran |
| E10 | Chemins : `audit-devops.md`, `environnement-mesure.md`, `organisation-suivi.md` sont sous `docs/maintenabilite/` alors que les documents des membres et le guide les citent à la racine de `docs/` | Ce contrat cite les chemins réels ; déplacer les trois fichiers avec `git mv docs/maintenabilite/<f> docs/<f>` et corriger les liens | Mahran |
| E11 | Fichiers prévus et absents de `develop` : `docs/fiche-cadrage.md`, `docs/questionnaire/formulaire.md`, `docs/questionnaire/resultats.csv`, `docs/fiabilite/plan-tests.md` | Voir §10 | Voir §10 |

---

## 10. Points ouverts avant validation

| # | Point | À décider par |
|---|---|---|
| D1 | **Éligibilité n°1** : l'auteur initial de l'application n'est écrit nulle part dans le dépôt (le README renvoie vers `inesCherif/pfe-backend-2026`). Au moins un membre doit en être auteur ou co-auteur ; sinon à clarifier avec les enseignants | Équipe, enseignants |
| D2 | Confirmer, ajuster ou refuser chaque seuil marqué † (SEC-C5, SEC-A6, REL-*, PERF-1, MOD-2 second critère, MOD-4, OO-1, UTI-*, DORA-*) | Emna, Oumayma, Mahran chacun pour son périmètre |
| D3 | Choisir le périmètre de la couverture sur v0 : aucun test n'existe ; proposition = même suite de scénarios exécutée **hors produit** sur v0 (avec le patch de démarrage) et sur v1 | Oumayma, Mahran |
| D4 | Fiche de cadrage d'une page à signer par les deux enseignants (le contenu est repris au §1 et dans `docs/rapport/define.md`) | Équipe |
| D5 | Questionnaire : ajouter au dépôt le formulaire et l'export anonymisé (6 réponses, aucun e-mail) ; l'énoncé demande les résultats bruts | Oumayma |
| D6 | Valider avec les enseignants : (a) l'adaptation « OO » et « web » à une API sans classes ; (b) le référentiel de qualité à l'utilisation (§2) | Équipe |
| D7 | Réutilisabilité écartée : confirmer auprès de l'enseignant | Mahran |
| D8 | Versions à figer et consigner : Node, Lizard, madge, jscpd, c8, k6, Docker | Mahran |

---

## 11. Validation

| Membre | Périmètre validé | Date | Validé |
|---|---|---|---|
| Emna Jouini | §4.1 (Sécurité), E1 à E3, E9 | | ☐ |
| Oumayma Jouini | §4.2 (Fiabilité), §5 (Qualité à l'utilisation), E5 à E8 | | ☐ |
| Mahran Ben Khamsa | §4.3 (Maintenabilité), §6, §7 (DORA), §8, E10 | | ☐ |
| Les trois | Contrat entier, y compris les seuils † | | ☐ |

La case se coche **après** relecture réelle du périmètre, dans la Pull Request de consolidation (`docs/define-quality-contract` → `develop`).
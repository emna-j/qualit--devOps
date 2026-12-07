# Chapitre 5 — Analyze : identifier les causes racines

> Projet de fin de module DevOps & Qualité du Logiciel — PFE Tracker Backend. Phase collective (Define et Analyze sont notées collectivement). Ce chapitre est généré par `scripts/analyse/build_analyze.py` à partir des fichiers de `docs/analyse/` ; relancer les scripts après toute mise à jour des données.

## 5.1 Démarche d'analyse

L'analyse exploite les mesures de la phase MEASURE (référence `v0-baseline`, commit `df92883`), le contrat qualité v1.0 et l'**historique Git complet du dépôt d'origine** `inesCherif/pfe-backend-2026` (clone complet, non superficiel ; HEAD `6686598`). Les volets Qualité et DevOps sont interprétés ensemble : chaque défaut est relié à une cause racine, puis à une action DevOps, puis à une condition du Quality Gate. Aucun correctif n'est appliqué au produit pendant cette phase. Les commandes et résultats bruts figurent dans `docs/analyse/historique-origine.md`.

**Concordance origine / baseline (vérifiée).** Le tag `v0-baseline` (objet de tag `fc5653b`, commit `df92883`) et le HEAD du dépôt d'origine (`6686598`) pointent vers **le même arbre Git** (`b4e3d58ef9d0d2725a3dae73d70665867e0236e1`) : `git diff --quiet v0-baseline^{tree} origin/main^{tree}` renvoie 0. Les mesures V0 portent donc sur le code dont l'historique est analysé ici. Les constats propres à l'origine (nombre de commits, auteurs, dates) sont ceux de l'application d'origine, pas ceux du dépôt de l'équipe, dont le premier commit date du 26/11/2026.

**Niveaux de confiance.** *mesuré* : produit par un outil (npm audit, Sonar, ZAP, jscpd, git) ; *vérifié code* : établi par lecture du code d'origine (`git grep`, numéro de ligne cité), sans exécution ; *estimé* : non vérifié (marqué comme tel dans le texte).

**Limites de données :**

- **L1 — Levée.** Historique d'origine exploité : 97 commits (66 hors fusions, 31 fusions) du 19/10/2025 au 07/12/2025, 58 fichiers suivis, 20 pull requests numérotées (#1 à #20). La fréquence de modification par fichier est calculée (`churn-origine.csv`). Restent hors d'atteinte : les approbations de PR (non stockées dans Git) et tout déploiement (aucun n'est tracé).
- **L2 — Levée.** Lizard 1.26.1 a été exécuté sur `v0-baseline` (101 fonctions, 1 912 NLOC de fonctions ; `docs/mesures/v0/maintenabilite/lizard.csv`, agrégé par `scripts/analyse/lizard_par_fichier.py`). Limite résiduelle : mesure faite sous Windows (PowerShell 5.1), le contrat prévoyant un environnement Linux.
- **L3 — Export Sonar par règle, sévérité et fichier non réalisé** : les 67 code smells sont exclus du Pareto (ligne D17), faute de sévérité.
- **L4 — Tests d'autorisation dynamiques non exécutés sur v0.** Les constats d'autorisation (SEC-A1, SEC-A2 et SEC-01 à SEC-05 du rapport de sécurité V0, §6) reposent sur une lecture du code, confirmée ligne par ligne dans le code d'origine (D12 à D22). SEC-06 (incohérence entre documentation et rôle) et SEC-07 (propriété `project` absente du schéma Meeting, à confirmer en exécution) ne sont pas comptés au Pareto. SEC-C1, SEC-I1 et SEC-I3 restent à tester.
- **L5 — Barème de gravité = convention d'équipe** (voir 5.2), à valider ; deux barèmes sont donc comparés.
- **L6 — Semgrep et ZAP partiellement couverts.** Semgrep a été exécuté (`p/security-audit`, 23 règles, 0 finding, 3 fichiers de plus de 1 Mo ignorés) : ces règles ne détectent pas les défauts d'autorisation métier relevés ici, donc « 0 finding » n'infirme aucun constat. ZAP baseline a été exécuté sans authentification (62 PASS, 6 WARN) ; un scan authentifié n'a pas été réalisé.
- **L7 — Identités d'auteurs Git** (10 adresses, 7 noms distincts hors fusions) non rapprochées des membres de l'équipe ; à confirmer pour le point D1 du contrat (voir 5.8).

## 5.2 Pareto des défauts

**Méthode.** Les défauts dénombrables relevés en MEASURE et vérifiés dans le code d'origine sont regroupés par motif récurrent (`docs/analyse/pareto-donnees.csv` : une ligne par défaut avec sa source, sa fréquence, sa sévérité et sa confiance). Score d'un motif = somme de (fréquence × poids de la sévérité). Deux barèmes testent la robustesse : **A** linéaire (low 1, medium 2, high 3, critical 4) et **B** géométrique (1, 3, 9, 27). Les défauts systémiques (aucun test, aucune CI, aucun Docker, aucun /health) n'ont pas de fréquence dénombrable : ils sont traités par les Ishikawa (5.3) et le cycle de vie DevOps (5.5). Calcul reproductible : `python3 scripts/analyse/pareto.py`.

**Résultat (mesuré + vérifié code ; code smells Sonar exclus).**

Les colonnes « Rang » classent les motifs par score dans chaque barème ; les courbes de cumul (seuil 80 %) figurent sur les graphiques.

| Motif | Fréq. | Score A | Part A | Rang A | Score B | Part B | Rang B |
|---|---|---|---|---|---|---|---|
| Contrôle d'accès et authentification | 14 | 43 | 29.7 % | 1 | 180 | 43.3 % | 1 |
| Dépendances vulnérables | 10 | 31 | 21.4 % | 2 | 120 | 28.8 % | 2 |
| Duplication | 23 | 23 | 15.9 % | 3 | 23 | 5.5 % | 5 |
| Hygiène du dépôt | 10 | 20 | 13.8 % | 4 | 30 | 7.2 % | 3 |
| Hotspots Sonar non examinés | 3 | 6 | 4.1 % | 5 | 9 | 2.2 % | 7 |
| Configuration HTTP (ZAP) | 6 | 6 | 4.1 % | 6 | 6 | 1.4 % | 9 |
| Taille et complexité des fonctions | 4 | 6 | 4.1 % | 7 | 12 | 2.9 % | 6 |
| Gestion d'erreurs (HTTP 500) | 2 | 4 | 2.8 % | 8 | 6 | 1.4 % | 8 |
| Démarrage cassé sous Linux | 1 | 4 | 2.8 % | 9 | 27 | 6.5 % | 4 |
| Traçabilité absente | 1 | 2 | 1.4 % | 10 | 3 | 0.7 % | 10 |

![Pareto](../analyse/pareto.png)

**Contrôle de robustesse : lignes produites par outil seules (lectures de code retirées).**

| Motif | Fréq. | Score A | Part A | Rang A | Score B | Part B | Rang B |
|---|---|---|---|---|---|---|---|
| Dépendances vulnérables | 10 | 31 | 35.2 % | 1 | 120 | 54.3 % | 1 |
| Hygiène du dépôt | 10 | 20 | 22.7 % | 2 | 30 | 13.6 % | 2 |
| Duplication | 11 | 11 | 12.5 % | 3 | 11 | 5.0 % | 5 |
| Hotspots Sonar non examinés | 3 | 6 | 6.8 % | 4 | 9 | 4.1 % | 6 |
| Configuration HTTP (ZAP) | 6 | 6 | 6.8 % | 5 | 6 | 2.7 % | 8 |
| Taille et complexité des fonctions | 4 | 6 | 6.8 % | 6 | 12 | 5.4 % | 4 |
| Gestion d'erreurs (HTTP 500) | 2 | 4 | 4.5 % | 7 | 6 | 2.7 % | 7 |
| Démarrage cassé sous Linux | 1 | 4 | 4.5 % | 8 | 27 | 12.2 % | 3 |

![Pareto, lignes mesurées par outil seules](../analyse/pareto-mesure-seule.png)

**Lecture.**

- **Motifs dominants** (dans les trois premiers rangs des deux barèmes) : Contrôle d'accès et authentification, Dépendances vulnérables. Il faut 4 motifs sur 10 (barème A) et 4 (barème B) pour atteindre 80 % du score : la concentration est moins forte qu'un 20/80 strict.
- **Dépendances vulnérables** : rang 2 (A) et 2 (B) ; rang 1 dans les deux calculs par outil seuls. Motif le plus robuste.
- **Contrôle d'accès et authentification** : rang 1 (A) et 1 (B). Son poids vient de lignes « vérifié code » : inscription avec rôle d'encadrant (userValidation.js:12), 5 routes User Stories sans JWT (routes/userStory.js, aucun JWT global dans app.js), 4 constats d'autorisation sur les réunions et les validations (SEC-01 à SEC-04 du rapport d'Emna, retrouvés ligne par ligne dans le code d'origine), mot de passe dès 6 caractères, aucune limitation des tentatives. Il n'apparaît pas dans le calcul par outil seuls, car aucun outil ne l'a mesuré : les tests d'autorisation (L4) confirmeront ou corrigeront le rang, mais les constats eux-mêmes sont lisibles dans le code.
- **Hygiène du dépôt** : rang 4 (A) et 3 (B) ; rang 2 (A) et 2 (B) par outil seuls. **Duplication** : rang 3 (A) et 5 (B) avec les 12 contrôles de propriété copiés.
- Le **démarrage cassé sous Linux** ne compte qu'une occurrence, mais son poids de gravité l'amène au rang 4 (barème B) : un défaut unique peut bloquer toute la chaîne (CI, Docker, déploiement).
- **Taille et complexité des fonctions** (Lizard) : rang 7 (A) et 6 (B). Le problème est la taille plus que la complexité : CCN moyenne 2,4, une seule fonction au-dessus de 15 (CCN 19, `controllers/ValidationController.js`, 104 lignes, créée le 07/12), tandis que deux gabarits HTML de `utils/report.js` (`generateProjectHtml` 352 NLOC, `generateSprintHtml` 287 NLOC) concentrent 639 des 852 NLOC de fonctions du fichier (75 %). Au sens du contrat, ANA-2 est respectée (97 % des fonctions ≤ 50 NLOC pour une cible de 90 %) ; seule la limite dure d'ANA-1 (aucune fonction > 15) est franchie.
- Les conclusions restent provisoires tant que les 67 code smells Sonar ne sont pas ventilés (L3).

## 5.3 Analyse causes-effets — Ishikawa

Trois défauts dominants ou structurants sont analysés (6 branches : méthodes, outils, personnes, environnement, mesure, code/architecture). **[V]** = cause vérifiée (preuve citée : historique Git d'origine, code d'origine, README, mesures V0). **[H]** = hypothèse non confirmable avec les données disponibles.

### Défaut 1 — Contrôle d'accès et authentification insuffisants

![Ishikawa 1](../analyse/ishikawa-1-controle-acces.png)

### Défaut 2 — Défauts de fiabilité non détectés avant livraison (A-01, A-02, A-03)

![Ishikawa 2](../analyse/ishikawa-2-fiabilite.png)

### Défaut 3 — Maintenabilité dégradée (duplication, module surdimensionné)

![Ishikawa 3](../analyse/ishikawa-3-maintenabilite.png)

**Causes racines retenues et lien avec Improve.** Les trois diagrammes convergent vers trois causes organisationnelles : (1) aucun contrôle automatique ni revue effective avant fusion (PR fusionnées en 2 min 10 s en médiane, aucune CI, seul test supprimé en 2 jours), (2) un travail par équipes de fonctionnalités parallèles sans composant partagé (README : un fichier de validation par équipe ; 4 copies du validateur par 4 auteurs), (3) une livraison concentrée en fin de période (76 des 97 commits, soit 78 %, entre le 1er et le 7 décembre). Elles se corrigent par des pratiques DevOps : PR relues et branche protégée, CI avec tests et analyses, Docker, modules communs.

**Statut des hypothèses après examen de l'historique d'origine.**

| Hypothèse | Statut | Preuve ou raison |
|---|---|---|
| Pression de la date de rendu | Confirmée | 76 des 97 commits (78 %) et les 20 PR entre le 04 et le 07/12 ; au plus 8 commits par semaine avant la dernière (W42 à W48), aucun en W45 |
| Absence de tests | Confirmée | Seul fichier de test (`tests/user-validation-test.js`) ajouté le 24/10 (f41852a), supprimé le 26/10 (dd13c1b) ; `npm test` placeholder |
| Erreur de jwt.verify() traitée en 500 (A-02, A-03) | Confirmée | auth.js:24 sous `catchAsync` transmet l'erreur ; errorHandler.js ne traite que ZodError, ValidationError et le code 11000, le reste prend le statut 500 par défaut |
| Pas de middleware d'autorisation de propriété | Confirmée, chiffre corrigé | 12 comparaisons de propriété dans 5 contrôleurs (et non ×8, estimation initiale) ; `meetingController.js` n'en contient aucune ; auth.js ne contrôle que le rôle |
| Pas de revue de code avant fusion | Non démontrable (indice fort) | 20 PR fusionnées, délai médian premier commit → fusion 2 min 10 s, 14 sur 20 en 10 min ou moins ; les approbations ne sont pas dans Git |
| Import `sprint.js` : développement sur système insensible à la casse (A-01) | Hypothèse | Import minuscule introduit le 02/12 (9541662) par un auteur différent de celui du fichier `Sprint.js` (63e670a, 16/11) ; les imports de controllers/sprint.js et task.js sont corrects ; l'environnement de l'auteur est inconnu |
| Pas de responsable transversal sécurité / authentification | Non vérifiable | Organisation de l'équipe d'origine absente de Git |
| Compétences sécurité inégales entre équipes | Non vérifiable | Aucune donnée sur les compétences |

## 5.4 Points chauds de dette technique

**Méthode** (énoncé 3.3) : croiser les fichiers mal notés par les outils avec les fichiers les plus modifiés dans Git. Historique analysé : `git log --no-merges --numstat` sur le dépôt d'origine, du 19/10/2025 au 07/12/2025 (`docs/analyse/churn-origine.csv`).

**Signaux** : S1 défaut de sécurité ou de fiabilité rattaché au fichier ; S2 duplication (jscpd, revue) ; S3 taille ou complexité (Lizard : fonction de CCN > 15 ou de plus de 50 NLOC) ; S4 couplage sortant ≥ 6 dépendances (Madge) ; S5 latence la plus élevée (p95). **Mal noté** : risque élevé = 2 signaux ou plus, ou un signal S1 de gravité critique ; moyen = 1 signal.

**Très modifié** (règle fixée avant le classement, appliquée aux 47 fichiers JavaScript touchés) : au moins **4 commits** (3e quartile = 4) **ou** au moins **244 lignes ajoutées + supprimées** (3e quartile = 244). Le critère en lignes compense le fait que 78 % des commits tombent en une semaine : un fichier créé le 02/12 n'a pas pu accumuler beaucoup de commits. **Décision** : mal noté et très modifié = **point chaud** ; mal noté et peu modifié = **peut attendre**, sauf défaut de sécurité de gravité élevée ou critique, que la stabilité ne dégrade pas. *Amendement* : l'exception ne couvrait d'abord que les défauts critiques ; elle couvre aussi les défauts élevés depuis l'intégration des constats SEC-01 à SEC-04, sans quoi les fichiers des réunions (créés les 06 et 07/12, donc sans ancienneté pour accumuler des commits) seraient classés « peut attendre » malgré un risque d'accès non autorisé.

| Fichier / module | Signaux relevés (source) | Modifications Git (origine) | Risque | Décision |
|---|---|---|---|---|
| utils/report.js | S1 : crash d'import A-01 ; injection HTML SEC-I3 (estimé). S3 mesuré (Lizard) : 17 fonctions, CCN moyen 2,4, max 7, mais `generateProjectHtml` 352 et `generateSprintHtml` 287 NLOC (75 % des NLOC de fonctions du fichier) ; aucun test | 3 commits, 1 auteur(s), 1135 lignes ; 02/12 → 07/12 | Élevé | **Point chaud** n°1 : tests unitaires puis extraction des gabarits HTML en fonctions courtes (P03, P15) ; la complexité n'est pas en cause, la taille oui |
| controllers/ValidationController.js | S1 : SEC-04 (validations lisibles sans contrôle du projet, l.120) ; SEC-03 (contrôle réunion / projet commenté, l.86-89). S3 mesuré : **seule fonction CCN > 15** (CCN 19, 81 NLOC, l.7-110) | 2 commits, 2 auteur(s), 479 lignes ; 07/12 → 07/12 | Élevé | **Point chaud** : tests d'autorisation, rétablissement du contrôle, découpage de la fonction (P01, P15) ; fichier créé le 07/12 |
| controllers/meetingController.js ; routes/meetingRoutes.js ; models/Meeting.js | S1 : SEC-01 (`Meeting.find()` sans filtre, l.20) ; SEC-02 (lecture, modification avec `req.body`, suppression par identifiant sans contrôle de propriété, l.25-37) | 3 commits, 2 auteur(s), 126 lignes ; 06/12 → 07/12 ; 3 commits, 1 auteur(s), 183 lignes ; 06/12 → 06/12 ; 2 commits, 1 auteur(s), 54 lignes ; 06/12 → 06/12 | Élevé | Peu modifiés selon la règle (3, 3 et 2 commits ; moins de 244 lignes) mais **correctif maintenu** (P01) au titre de l'exception : fichiers créés les 06 et 07/12, risque d'accès non autorisé |
| routes/userStory.js | S1 critique : 5 routes sans JWT (vérifié code) | 7 commits, 2 auteur(s), 932 lignes ; 17/11 → 07/12 | Élevé | **Point chaud** : correctif d'authentification et tests d'autorisation (P01) |
| routes/reports.routes.js | S2 : clones jscpd. S1 : téléversement, SEC-RS4 (estimé) | 4 commits, 1 auteur(s), 614 lignes ; 02/12 → 06/12 | Élevé | **Point chaud** (P14) ; tests de téléversement |
| controllers/reports.controller.js | S2 : clones jscpd. S4 : 6 dépendances | 4 commits, 2 auteur(s), 265 lignes ; 02/12 → 07/12 | Élevé | **Point chaud** (P14) |
| controllers/dashboard.js | S4 : 6 dépendances. S5 : p95 98,15 ms sur /api/dashboard | 5 commits, 1 auteur(s), 98 lignes ; 06/12 → 06/12 | Élevé | **Point chaud** : tests ; aucun refactoring de performance (PERF-1 non bloquant) ; 5 commits le même jour (06/12) |
| controllers/task.js | S2 : clones jscpd | 4 commits, 1 auteur(s), 608 lignes ; 05/12 → 07/12 | Moyen | **Point chaud** moyen : traité avec P14 |
| middlewares/auth.js | S1 : l'erreur de jwt.verify (ligne 24) part vers le gestionnaire d'erreurs | 7 commits, 4 auteur(s), 224 lignes ; 19/10 → 07/12 | Moyen | **Point chaud** moyen : P02 et tests ; 4 auteurs différents |
| validations/sprintValidation.js | S2 : validateur d'identifiant dupliqué (1 des 4) | 5 commits, 3 auteur(s), 244 lignes ; 16/11 → 07/12 | Moyen | **Point chaud** moyen : validateur commun (P14) |
| app.js | S4 : 11 dépendances (maximum) | 21 commits, 7 auteur(s), 91 lignes ; 19/10 → 07/12 | Moyen | **Point chaud** par la règle (21 commits, 7 auteurs) mais 91 lignes seulement : fichier de câblage des routes. Aucun refactoring ; couvert par les tests d'intégration (P03) |
| validations/userValidation.js ; controllers/auth.js | S1 critique : rôle d'encadrant accepté à l'inscription (userValidation.js:12 ; auth.js:8) | 1 commits, 1 auteur(s), 28 lignes ; 26/10 → 26/10 ; 3 commits, 1 auteur(s), 164 lignes ; 19/10 → 26/10 | Élevé | Stable depuis le 26/10 mais **correctif maintenu** (P01) : la stabilité n'atténue pas un défaut de sécurité critique |
| middlewares/errorHandler.js | S1 : erreurs JWT traitées en 500 (confirmé) | 2 commits, 2 auteur(s), 64 lignes ; 26/10 → 23/11 | Moyen | Peu modifié : **correctif ciblé P02**, pas de refactoring |
| controllers/project.js ; validations/projectValidation.js | S2 : clones jscpd ; validateur d'identifiant dupliqué | 1 commits, 1 auteur(s), 139 lignes ; 26/10 → 26/10 ; 1 commits, 1 auteur(s), 46 lignes ; 26/10 → 26/10 | Moyen | **Peut attendre** : un seul commit chacun, inchangés depuis le 26/10. Seul le remplacement du validateur par le module commun (P14) les touche. |

**Très modifiés sans signal d'outil** (aucune décision ; Lizard ne relève aucune fonction > 15 CCN ni > 50 NLOC dans ces fichiers ; à surveiller après l'export Sonar) : `routes/sprint.js` (10 commits, 2 auteur(s), 623 lignes ; 16/11 → 07/12) ; `models/userStory.js` (7 commits, 3 auteur(s), 192 lignes ; 17/11 → 06/12) ; `package-lock.json` (11 commits, fichier généré, hors analyse).

## 5.5 Analyse du cycle de vie DevOps

Seules des données observables sont utilisées ; aucune durée n'est inventée. Le temps entre l'introduction d'un défaut et sa détection n'est pas mesurable : aucun horodatage de détection n'existe. Sauf mention contraire, les chiffres viennent de l'historique Git d'origine (`docs/analyse/historique-origine.md`). Le délai commit → fusion de la PR #8 du dépôt de l'équipe (médiane 13 min 11 s sur 3 commits, `bilan-lead-time-proxy-20261205.md`) mesure le travail de mesure de l'équipe et non l'application : il n'est pas utilisé ici. DORA-DF, DORA-CFR et DORA-MTTR sont déclarés non mesurables par le rapport DORA V0 de l'équipe, ce qui est cohérent avec les constats ci-dessous.

| Étape | Constat observable en V0 | Où le feedback manque | Pratique corrective |
|---|---|---|---|
| Git et revue | 97 commits en 50 jours (19/10 → 07/12) : 66 hors fusions, 31 fusions ; 20 PR (#1 à #20, toutes du 04 au 07/12) ; 8 branches `feat/*` ; 3 commits sur 66 respectent le format conventionnel ; DORA-LT (commit → fusion) : médiane 2 min 10 s sur 20 PR (14 en 10 min ou moins, 3 au-delà de 24 h, maximum 928 h) ; 76 commits sur 97 entre le 1er et le 7/12 | Aucune approbation de revue visible ; fusions presque immédiates | Branches, PR relues, main protégée, commits conventionnels (P04) |
| Build | Aucun Dockerfile | Build non reproductible | Dockerfile multi-stage (P10) |
| Tests | Aucun test automatisé ; `npm test` = placeholder ; le seul fichier de test a été ajouté le 24/10 et supprimé le 26/10 ; tests Postman manuels (README) | Aucun filet de sécurité | Tests unitaires et d'intégration, c8 (P03) |
| Intégration continue | Aucun dossier `.github` ni pipeline dans l'historique ; le crash Linux n'a été détecté que lors des mesures | Aucun retour automatique après un commit | Pipeline en stages (P05) |
| Déploiement | Aucun déploiement documenté : DORA-DF et DORA-CFR non mesurables. Indice de reprise : 15 des 66 commits hors fusions contiennent « fix » (23 %), ce qui n'est pas un taux d'échec de déploiement | Aucun registre de déploiement | CD vers staging (P11) |
| Supervision | Aucun /health ; seules / et /api-docs répondent ; 7 appels `console.*` et aucune bibliothèque de journalisation | Disponibilité non mesurable | /health et smoke test (P13) |
| Secrets et dépôt | 82 détections historiques (artefacts de mesure) ; 10 PDF suivis par Git dans `storage/uploads` (ajoutés les 04 et 07/12) ; `.gitignore` limité à `node_modules/` et `.env` ; pas de `.env.example` | Aucun contrôle automatique | Gitleaks en CI, .gitignore, .env.example (P08) |
| Rétablissement | Aucun incident daté : DORA-MTTR non mesurable (N/A justifié) | Détection non tracée | Convention fix: / revert (0 revert dans l'historique), suivi des incidents |

**Cause d'échec de déploiement la plus nette** : l'import `../models/sprint.js` (fichier `Sprint.js`), introduit le 02/12 dans `utils/report.js` (9541662), empêche le démarrage sous Linux ; tout conteneur Linux échouerait dès le premier déploiement. Seule une CI sous Linux l'aurait détecté (P05, P06).

## 5.6 Plan d'action priorisé

Chaque action est reliée à un défaut mesuré ou vérifié en V0 et à une métrique témoin. **Priorité 1** : motifs dominants du Pareto et prérequis de la chaîne (tests, CI, démarrage) ; **2** : industrialisation et défauts secondaires ; **3** : verrouillage (Control) et défauts à faible poids. Les responsables sont proposés selon les spécialités du contrat et restent à valider par l'équipe.

| ID | Défaut | Métrique témoin (V0) | Cause racine | Action corrective | Cible V1 | Resp. | Prio. |
|---|---|---|---|---|---|---|---|
| P01 | Contrôle d'accès et rôles insuffisants | SEC-A2 : 2 rôles d'encadrant acceptés à l'inscription ; SEC-A1 : 5 routes User Stories sans JWT (code d'origine) ; réunions : 1 liste non filtrée et 3 opérations par identifiant sans contrôle de propriété (SEC-01, SEC-02) ; validations d'une tâche sans contrôle du projet (SEC-04) ; SEC-C1, I1 non testés | Autorisation écrite route par route : 12 contrôles de propriété copiés dans 5 contrôleurs, aucun dans meetingController.js, aucun test d'autorisation, aucune revue (Ishikawa 1) | Correctifs (rôle à l'inscription, routes User Stories sans JWT, cloisonnement des réunions et des validations par projet, contrôle réunion / projet rétabli) + tests d'autorisation Supertest ; vérifier SEC-06 et SEC-07 en exécution | SEC-A2 = 0 ; 0 route sans JWT hors /api/auth ; 0 opération de réunion ou de validation sans contrôle de propriété ou de projet ; SEC-C1 = SEC-I1 = SEC-A1 = 100 % | Emna | 1 |
| P02 | Erreurs HTTP 500 sur JWT invalide ou expiré | A-02 / A-03 : 500 observé au lieu de 401 (SEC-A1, REL-TF-01) | Vérifié : jwt.verify (auth.js:24) transmet l'erreur au errorHandler, qui ne traite que ZodError, ValidationError et le code 11000 ; le reste devient 500 (Ishikawa 2) | Mapper les erreurs JWT vers 401 avec un format d'erreur cohérent + tests | 0 réponse 500 évitable ; SEC-A1 = 100 % | Oumayma | 1 |
| P03 | Aucun test automatisé | TST-1 / TST-2 : 0 % (653 lignes à couvrir) ; TST-3 : non ; l'unique fichier de test (tests/user-validation-test.js) a été supprimé 2 jours après son ajout | Seul test supprimé le 26/10 (dd13c1b) ; ensuite Postman manuel ; aucun framework (Ishikawa 2) | ≥ 5 tests unitaires sur les points chauds + ≥ 2 d'intégration ; c8 publié par la CI | TST-1 ≥ 60 % ; TST-2 ≥ 50 % ; TST-3 = oui | Oumayma | 1 |
| P04 | Pas de workflow collaboratif tracé | 20 PR fusionnées (#1 à #20, 04-07/12), délai médian premier commit → fusion 2 min 10 s (14 sur 20 en 10 min ou moins) ; 3 commits conventionnels sur 66 ; aucune CI | PR fusionnées en quelques minutes, sans revue visible dans l'historique ; 76 des 97 commits dans la dernière semaine (Ishikawa 1) | main / develop / feature/* ; commits conventionnels ; main protégée ; ≥ 4 PR relues par un autre membre | 100 % des fusions via PR relue par un autre membre ; ≥ 4 PR vers develop ; commits conventionnels ≥ 90 % | Mahran | 1 |
| P05 | Aucune CI : défauts non détectés avant livraison | REL-MAT-02 : crash au démarrage non détecté ; aucun pipeline | Aucun contrôle automatique exécuté sur Linux (Ishikawa 2) | Pipeline GitHub Actions en stages (build / tests / analyse statique / artefact) sur push develop-main et PR | Pipeline vert sur code conforme ; échec réel sur test rouge ; durée ≤ 15 min (DORA-LT) | Mahran | 1 |
| P06 | Application non démarrable sous Linux | REL-MAT-02 : ERR_MODULE_NOT_FOUND ../models/sprint.js (A-01) | Import ../models/sprint.js introduit le 02/12 (9541662) alors que le fichier est Sprint.js (63e670a) ; les 2 autres imports utilisent la bonne casse ; jamais détecté faute de CI Linux | Corriger la casse d'import ; valider par docker compose up et test de démarrage en CI | REL-MAT-02 = 100 % | Oumayma | 1 |
| P07 | Dépendances vulnérables | SEC-RS1 : 9 high+critical (2 critiques) + 1 modérée | Aucune analyse de dépendances automatisée | Mise à jour des dépendances ; npm audit --omit=dev --audit-level=high en CI | SEC-RS1 = 0 | Emna | 1 |
| P08 | Secrets et hygiène du dépôt | SEC-C4 : 82 détections historiques (artefacts) ; SEC-C5 : 10 PDF suivis | Aucun contrôle automatisé ; .gitignore minimal | Gitleaks en CI + .gitleaksignore justifié ; retirer storage/uploads du suivi ; .gitignore ; .env.example | SEC-C4 = 0 ou faux positif justifié ; SEC-C5 = 0 | Emna | 2 |
| P09 | Security Hotspots non examinés | SEC-A6 : 3 hotspots To review (note E) | Aucune revue des hotspots | Examiner et statuer chaque hotspot Sonar | 100 % examinés (note A) | Emna | 2 |
| P10 | Aucun conteneur | Pas de Dockerfile ni de compose | Exécution locale uniquement (Atlas) | Dockerfile multi-stage + compose.yaml (app + MongoDB + volume) ; comparer la taille d'image | docker compose up OK sur poste vierge ; taille d'image consignée | Mahran | 2 |
| P11 | Aucun déploiement tracé | DORA-DF et DORA-CFR : non mesurables | Pas de livraison automatisée | CD sur fusion vers main : image taguée + registre + deploy.sh vers staging | 1 déploiement par fusion vers main (DORA-DF) | Mahran | 2 |
| P12 | Environnement de mesure non reconstruit par un tiers | infra/measure non exécuté sur poste vierge | Environnement décrit mais jamais rejoué | IaC : compose paramétré par environnement ; service d'analyse exécuté et validé sur poste vierge | Un tiers reconstruit l'environnement sans aide | Oumayma | 2 |
| P13 | Aucune supervision | REL-AV-01 : non mesurable (pas de /health) | Aucun endpoint de santé | Endpoint /health + smoke test après déploiement (pipeline en échec sinon) | REL-AV-01 = 100 % | Oumayma | 2 |
| P14 | Duplication (copier-coller) | MOD-4 : 4 définitions de l'identifiant (4 fichiers, 4 auteurs) ; jscpd : 8 clones ; 12 contrôles de propriété copiés dans 5 contrôleurs | Pattern de validation copié par équipe sans module commun (README : un fichier de validation par équipe) ; 4 auteurs distincts (Ishikawa 3) | Validateur d'identifiant unique + middleware d'autorisation commun | MOD-4 = 1 ; MOD-1 ≤ 3 % | Mahran | 2 |
| P15 | Fonctions trop longues et une fonction trop complexe | ANA-1 : 1 fonction CCN 19 > 15 (controllers/ValidationController.js:7-110), CCN moyen 2,4 ; ANA-2 : 3 fonctions > 50 NLOC (352, 287, 81), dont 2 gabarits HTML de utils/report.js (639 des 852 NLOC de fonctions du fichier) | Gabarits HTML écrits dans deux fonctions uniques (report.js, 935 lignes en 3 commits d'un seul auteur) ; fonction de validation créée le 07/12 (2 commits, 479 lignes) ; pas de revue ni de gate de complexité (Ishikawa 3) | Réduire la fonction de ValidationController.js (CCN ≤ 10) ; extraire les gabarits de report.js en fonctions courtes ; tests unitaires sur ces modules | ANA-1 : aucune fonction > 15 (visé ≤ 10) ; ANA-2 : ≥ 90 % des fonctions ≤ 50 NLOC (97 % en V0), avec plus aucune fonction de plus de 100 NLOC (cible interne proposée) | Mahran | 2 |
| P16 | Quality Gate par défaut non protecteur | Gate Sonar way Passed avec 0 % de couverture et 3 hotspots non examinés | Seuils par défaut de l'outil | Quality Gate bloquant issu du contrat (démonstration vert puis rouge) | Seuils du §8.1 du contrat respectés | Mahran | 3 |
| P17 | Configuration HTTP de sécurité | SEC-RS3 : 6 WARN ZAP | En-têtes de sécurité non configurés | Configurer les en-têtes (CSP, CORP, Permissions-Policy, X-Content-Type-Options) et retirer X-Powered-By | SEC-RS3 = 0 ou exception justifiée | Emna | 3 |
| P18 | Traçabilité de sécurité absente | SEC-R1 : 0 % (console.log seulement) | Aucune exigence de journalisation appliquée | Journalisation structurée des événements de sécurité | SEC-R1 = 100 % | Emna | 3 |

### Matrice de traçabilité : défaut → action → condition du Quality Gate

| Action | Défaut | Condition de contrôle | Bloquant ? |
|---|---|---|---|
| P01 | Contrôle d'accès et rôles insuffisants | Tests SEC-A1, SEC-C1, SEC-I1 = 100 % | oui |
| P02 | Erreurs HTTP 500 sur JWT invalide ou expiré | Tests REL-TF-01 et SEC-A1 | oui |
| P03 | Aucun test automatisé | Couverture ≥ 60 % lignes, ≥ 50 % branches (c8 puis Sonar) | oui |
| P04 | Pas de workflow collaboratif tracé | Règle de branche : main protégée, fusion par PR (énoncé 4.1) | règle Git |
| P05 | Aucune CI : défauts non détectés avant livraison | Pipeline en stages avec échec réel (énoncé 4.3) | oui (pipeline) |
| P06 | Application non démarrable sous Linux | REL-AV-01 : smoke test après déploiement ; REL-MAT-02 mesuré | oui (smoke test) |
| P07 | Dépendances vulnérables | npm audit --omit=dev --audit-level=high | oui |
| P08 | Secrets et hygiène du dépôt | Gitleaks : 0 secret non justifié | oui |
| P09 | Security Hotspots non examinés | Sonar : hotspots 100 % examinés (SEC-A6) | oui |
| P10 | Aucun conteneur | docker compose up sur poste vierge (énoncé 4.4) | démo |
| P11 | Aucun déploiement tracé | Déploiement staging automatisé (énoncé 4.5) | démo |
| P12 | Environnement de mesure non reconstruit par un tiers | Environnement reconstructible (énoncé 4.6) | démo |
| P13 | Aucune supervision | Smoke test /health : REL-AV-01 = 100 % | oui |
| P14 | Duplication (copier-coller) | Sonar MOD-1 ≤ 3 % ; MOD-4 mesuré | MOD-1 oui ; MOD-4 non |
| P15 | Fonctions trop longues et une fonction trop complexe | lizard -C 15 -w (ANA-1) | oui |
| P16 | Quality Gate par défaut non protecteur | Quality Gate Sonar personnalisé (§8.1) | oui |
| P17 | Configuration HTTP de sécurité | ZAP baseline (SEC-RS3) | non (mesuré) |
| P18 | Traçabilité de sécurité absente | SEC-R1 mesuré | non (mesuré) |

Toute modification d'une cible du contrat qualité suit la règle du §8.3 (commit `docs(quality): …` avec justification, PR relue, accord écrit des trois membres pour un assouplissement).

## 5.7 Décisions et éléments volontairement non corrigés

| Élément | Décision | Justification |
|---|---|---|
| OO-1 : LCOM, DIT | Rapportés avant/après, sans cible | Une seule classe (AppError), 9 schémas Mongoose déclaratifs : valeurs non informatives ; compensées par des métriques de modules (Lizard, Madge) |
| Lighthouse sur /api-docs | Non réalisé | API sans interface web : mesurerait Swagger UI |
| PERF-1 (latence) | Mesure d'appui non bloquante | Rapidité jugée la moins importante par les répondants (2,17/5) ; écart de latence V0 faible entre endpoints |
| DORA-MTTR | N/A justifié | Aucun incident daté ni correction associée dans l'historique disponible ; 0 revert |
| DORA-DF et DORA-CFR | N/A justifié | Aucun déploiement tracé dans l'historique d'origine ; mesurables seulement après P11 |
| Réutilisabilité (ISO 25010) | Écartée | API à usage unique (à confirmer avec l'enseignant, D7) |
| Documentation insuffisante (5/6 répondants) | Traitée par le README final, sans seuil bloquant | Règle de pérennisation de l'énoncé §5.4 |
| controllers/project.js et validations/projectValidation.js | Peut attendre | Mal notés (clones, validateur dupliqué) mais un seul commit chacun, inchangés depuis le 26/10 ; touchés seulement par P14 |
| routes/sprint.js, models/userStory.js | Aucune décision | Très modifiés mais sans défaut relevé par les outils, Lizard compris ; à recroiser après l'export Sonar |
| ANA-2 (taille des fonctions) | Seuil du contrat respecté, mesure rapportée | 97 % des fonctions ≤ 50 NLOC pour une cible de 90 % ; seules les deux fonctions extrêmes de `utils/report.js` et celle de `ValidationController.js` sont traitées (P15) |
| SEC-06 (documentation et rôle de la route des versions de rapports) et SEC-07 (propriété `project` du modèle Meeting) | Non comptés au Pareto | SEC-06 est une incohérence de documentation et non un défaut mesurable ; SEC-07 est « à confirmer en exécution » dans le rapport de sécurité V0. Tous deux sont repris par P01 pour vérification |
| Code smells Sonar (67) | Traitement différé | Ventilation par règle et sévérité à faire (L3) avant de décider de les corriger |
| Hébergement, client front-end, configuration Atlas | Hors périmètre | Contrat qualité §1 ; aucune fonctionnalité métier nouvelle |

## 5.8 Validation de la phase Analyze

**Contrôles automatiques** (exécutés par `build_analyze.py` sur `plan-action.csv`) :

- [x] Chaque motif du Pareto est couvert par au moins une action — aucun motif sans action
- [x] Les 7 manœuvres de la phase Improve figurent dans le plan — manquantes : aucune
- [x] Chaque action a un responsable nommé (un seul nom)
- [x] Chaque action a une métrique témoin, une cause racine et une cible
- [x] Répartition équilibrée des actions (écart max. ≤ 3) — Emna : 6, Oumayma : 5, Mahran : 7

**Vérifications déjà faites (preuves dans le dépôt) :**

- [x] Lizard exécuté et intégré (ANA-1 : 1 fonction CCN 19 ; ANA-2 : 3 fonctions > 50 NLOC) — `docs/analyse/lizard-par-fichier.csv`, `lizard-synthese.json` (L2 levée)
- [x] Concordance du tag et de l'origine : `v0-baseline` et `origin/main` pointent vers le même arbre `b4e3d58` (`git diff --quiet` = 0)
- [x] `v0-baseline` intact : objet de tag `fc5653b` → commit `df92883` (`Initial commit`, 26/11/2026)
- [x] Constats d'autorisation SEC-01 à SEC-04 retrouvés dans le code d'origine avec numéros de ligne (D19 à D22)
- [x] Semgrep et ZAP baseline pris en compte (L6 réduite)

**Points restant à confirmer par l'équipe avant de clore la phase :**

- [ ] Relire et valider la sévérité attribuée à chaque ligne de `pareto-donnees.csv` (convention d'équipe, L5), en particulier D23 (CCN > 15 : élevée) et D24 (> 50 NLOC : faible)
- [ ] Exécuter les tests d'autorisation dynamiques sur v0 (SEC-C1, I1, I2 et SEC-01 à SEC-05) et comparer aux lignes « vérifié code » D12 à D22 (L4)
- [ ] Exporter les issues Sonar par sévérité, compléter D17 et relancer le Pareto (L3) : possible seulement avec le serveur SonarQube de l'équipe
- [ ] Rapprocher les auteurs Git d'origine des membres de l'équipe (point D1 du contrat) ; l'historique d'origine contient 21 + 15 commits signés « Mahran » (L7)
- [ ] Faire valider le plan d'action (responsables, priorités) par les trois membres en PR relue
- [ ] Ajuster si besoin la fiche d'interprétation maintenabilité : elle compare ANA-2 à un seuil de 0 fonction > 50 lignes (colonne `length`), alors que le contrat vise ≥ 90 % des fonctions ≤ 50 NLOC

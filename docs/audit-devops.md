# Audit DevOps de l'existant

> Périmètre : PFE Tracker Backend, état initial.
> Référence : commit `df92883` (tag `v0-baseline`).
> Dépôt d'origine : `inesCherif/pfe-backend-2026`. Dépôt de l'équipe : `emna-j/qualit--devOps`.

Pour chaque point : ce qui existe, ce qui manque, ce que cela coûte concrètement à l'équipe, et l'action du plan qui y répond.

## 1. Tableau de synthèse

| # | Point | Ce qui existe | Ce qui manque | Ce que cela coûte à l'équipe | Réponse prévue (phase Improve) |
|---|---|---|---|---|---|
| 1 | Workflow Git | Dépôt d'origine : une dizaine de branches (oct.-déc. 2025). Dépôt de l'équipe : 1 seul commit (`df92883`). | Branche `develop`, pull requests relues, protection de `main`, convention de commits, tags. | Aucune traçabilité du travail par membre : l'historique est lu pour la note individuelle. Aucune revue avant fusion, donc des défauts passent sans contrôle. | Branches `main` / `develop` / `feature/*`, convention de commits, au moins 4 PR relues, `main` protégée. |
| 2 | Tests automatisés | Vérification manuelle avec Postman. | Aucun test (0 unitaire, 0 intégration), `npm test` non défini, aucune mesure de couverture. | Les régressions se détectent à la main. Le scan ZAP relève 9 erreurs HTTP 500 sur identifiants invalides que rien ne protège de revenir. Toute correction est risquée. | Au moins 5 tests unitaires et 2 d'intégration sur les points chauds, couverture publiée par la CI. |
| 3 | Conteneurisation | Rien. | `Dockerfile`, `compose.yaml` (API + MongoDB + volume). | L'environnement dépend de chaque machine (version de Node, MongoDB installé en local). Impossible de démarrer l'application complète avec une seule commande. | Dockerfile multi-stage, `compose.yaml` avec volume, `docker compose up` sur poste vierge. |
| 4 | Intégration continue | Rien. | Workflow GitHub Actions, build, tests, analyse statique, publication d'artefact. | Aucun contrôle automatique avant fusion : un commit qui casse l'application ou ajoute une vulnérabilité n'est signalé par personne. | Pipeline en stages déclenché sur push (`develop`, `main`) et sur PR. |
| 5 | Déploiement | `npm start` lancé à la main. | Script de déploiement, image versionnée, registre, environnement de staging. | Mise en service non reproductible. La qualité en utilisation (efficacité, SUS) ne peut pas être mesurée sans environnement qui tourne. | `scripts/deploy.sh`, image taguée publiée, staging piloté par le pipeline. |
| 6 | Supervision | `GET /` renvoie « YES! ». | Endpoint `/health` (état de l'API et de MongoDB), smoke test après déploiement. | Une panne (API arrêtée, base injoignable) n'est pas détectée : on l'apprend quand un utilisateur se plaint. | `/health` interrogé par le pipeline après déploiement, échec du pipeline si l'API ne répond pas. |
| 7 | Documentation | README et Swagger (`/api-docs`). | `.env.example`, procédure de contribution, règles de branche. Le README renvoie encore à l'ancien dépôt. | Un nouveau membre doit deviner les variables d'environnement et cloner le mauvais dépôt. Le démarrage prend plus longtemps que les 10 minutes visées. | README mis à jour, `docs/convention-travail.md`, `.env.example`. |
| 8 | Gestion des secrets | `.env` ignoré par Git. Gitleaks : 0 secret détecté sur le commit initial. | `.env.example`, contrôle automatique des secrets en CI. Présence de PDF d'utilisateurs dans `storage/uploads/` (voir note ci-dessous). | Risque de fuite de données personnelles. Un secret commité reste dans l'historique même après suppression. | Gitleaks en CI, `.env.example`, exclusion de `storage/uploads/` du suivi Git. |

## 2. Lecture de l'audit

- **Cause commune** : le projet d'origine a été développé sans filet (ni tests, ni CI, ni revue). Les défauts mesurés en phase Measure (9 erreurs 500, 0 % de couverture, 76 code smells Sonar) sont la conséquence de ces absences, pas des accidents isolés.
- **Priorité** : les points 2 (tests), 4 (CI) et 1 (workflow Git) conditionnent le Quality Gate bloquant. Les points 3, 5 et 6 conditionnent le staging, donc la mesure de la qualité en utilisation.
- **Lien avec le contrat qualité** : chaque ligne ci-dessus renvoie à une action Improve, elle-même rattachée à un seuil de `docs/contrat-qualite.md`.

## 3. Points à vérifier avant fusion

- [ ] **PDF dans `storage/uploads/`** : confirmer s'ils sont suivis par Git dans `df92883` (`git ls-tree -r df92883 --name-only | findstr storage/uploads`). Si oui, reporter leur nombre exact au point 8. Si non, retirer cette mention.
- [ ] Nombre exact de branches du dépôt d'origine (`git branch -r | wc -l` sur le clone d'origine) pour remplacer « une dizaine ».
- [ ] Les chiffres Sonar (76 code smells) et ZAP (9 erreurs 500) correspondent bien aux rapports de `docs/mesures/v0/`.


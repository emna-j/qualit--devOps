# Convention de travail

## 1. Branches
- `main` : version stable. Aucun push direct. Fusion uniquement par pull request, pipeline vert.
- `develop` : intégration. Toutes les branches de travail y sont fusionnées par PR.
- `feature/*`, `refactor/*`, `docs/*`, `test/*`, `ci/*` : une branche par action du plan.
- Nom de branche : `type/sujet-court` (ex. `test/unit-task-controller`).

## 2. Commits
Format : `type(portée): description courte à l'impératif`

| Type | Usage |
|---|---|
| feat | ajout d'un outil ou d'une configuration |
| fix | correction d'un défaut |
| refactor | restructuration sans changement de comportement |
| test | ajout ou modification de tests |
| ci | pipeline |
| docs | documentation |
| chore | tâche d'entretien (tags, dépendances) |

Chaque membre commite avec son propre compte GitHub. Pas de commit groupé de dernière minute.

## 3. Pull requests
- Une PR par action du plan, vers `develop`.
- Relue et commentée par un autre membre avant fusion. L'auteur ne fusionne pas sa propre PR sans relecture.
- La PR doit respecter la Definition of Done (voir `contrat-qualite.md`).
- Le relecteur lit, commente et approuve. Il ne réécrit pas le travail de l'auteur.

## 4. Rôles
| Membre | Domaine |
|---|---|
| Emna Jouini | Sécurité, DevSecOps (Gitleaks, npm audit, ZAP, Semgrep) |
| Oumayma Jouini | Fiabilité, tests, couverture, questionnaire, qualité en utilisation |
| Mahran Ben Khamsa (chef de projet) | Maintenabilité, Docker, CI/CD, déploiement, IaC, DORA |

## 5. Règles d'or
1. On ne modifie pas la version `v0-baseline`.
2. Aucune fonctionnalité métier nouvelle.
3. Aucun secret dans Git (voir `.env.example`).
4. Un seuil du contrat ne change que par un commit qui justifie le changement.
5. Toute utilisation de l'IA est déclarée dans `docs/IA.md`.
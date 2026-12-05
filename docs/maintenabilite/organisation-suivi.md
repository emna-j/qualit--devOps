# Organisation et suivi Git:  Phase DEFINE (tâche M6)


## Suivi des branches et des Pull Requests

Toutes les Pull Requests ciblent `develop`.

| # | Branche | Propriétaire | Livrables | N° PR | Relecteur proposé | Statut |

| 1 | `feature/emna-security-define` | Emna | `docs/securite/analyse-besoins.md`, `modele-qualite.md`, `plan-mesures.md` | | Mahran | À faire |
| 2 | `feature/oumayma-questionnaire` | Oumayma | `docs/questionnaire/formulaire.md`, `resultats.csv`, `analyse.md` | | Emna | À faire |
| 3 | `feature/oumayma-reliability-define` | Oumayma | `docs/fiabilite/modele-qualite.md`, `plan-tests.md` | | Emna | À faire |
| 4 | `feature/oumayma-quality-in-use` | Oumayma | `docs/qualite-utilisation/protocole.md` | | Emna | À faire |
| 5 | `feature/mahran-maintainability-define` | Mahran | `docs/maintenabilite/analyse.md`, `modele-qualite.md`, `docs/environnement-mesure.md` | | Oumayma | À faire |
| 6 | `feature/mahran-devops-audit` | Mahran | `docs/audit-devops.md` | | Emna et Oumayma (contributions de leurs domaines) | À faire |
| 7 | `docs/define-quality-contract` | Équipe (coordination Mahran) | `docs/contrat-qualite.md`, `docs/rapport/define.md` | | Les trois membres | À faire |

Les relecteurs sont une proposition : le guide demande seulement qu'un **autre membre** relise avant fusion. L'équipe peut changer cette répartition.

## Livrables communs et responsables

| Livrable | Fichier | Responsable de la rédaction | Contributions à intégrer | Validation |

| Fiche de cadrage | `docs/fiche-cadrage.md` | À répartir | Périmètre du produit, contexte d'utilisation | Les trois membres |
| Organisation et suivi | `docs/organisation-suivi.md` | Mahran | Ce document | Les trois membres |
| Audit DevOps | `docs/audit-devops.md` | Mahran | Tests et monitoring (Oumayma), secrets (Emna) | Les trois membres |
| Environnement de mesure | `docs/environnement-mesure.md` | Mahran | Outils de sécurité (Emna), outils de test (Oumayma) | Les trois membres |
| Contrat qualité | `docs/contrat-qualite.md` | Équipe | Voir section 4 | Les trois membres |
| Rapport DEFINE | `docs/rapport/define.md` | Équipe | Tous les documents ci-dessus | Les trois membres |

## Contenu du contrat qualité et sources

| Rubrique du contrat (guide, section 5.1) | Source | Responsable |

| Périmètre du produit et contexte d'utilisation | `docs/fiche-cadrage.md` | À répartir |
| Référence à ISO/IEC 25010:2023 et justification du modèle | Modèles de qualité des trois membres | Équipe |
| Caractéristiques et sous-caractéristiques par membre | `docs/securite/modele-qualite.md`, `docs/fiabilite/modele-qualite.md`, `docs/maintenabilite/modele-qualite.md` | Emna, Oumayma, Mahran |
| Définition de chaque métrique, méthode, outil, commande | Mêmes fichiers, plus `plan-mesures.md` et `plan-tests.md` | Chaque propriétaire |
| Valeurs v0 | À renseigner **uniquement si vérifiées**, sinon « à mesurer » | Chaque propriétaire |
| Seuils cibles v1 justifiés | Modèles de qualité (sections « Seuils ») | Chaque propriétaire, validation d'équipe |
| Protocole de qualité en utilisation | `docs/qualite-utilisation/protocole.md` | Oumayma |
| Règles de contrôle, de mesure et de modification des seuils | `docs/maintenabilite/modele-qualite.md` (section 9) comme point de départ | Équipe |

## Points de cohérence à vérifier entre les membres

| Point | Concernés | Risque | Décision à consigner |

| Définition et source de la couverture de tests | Oumayma, Mahran | Deux chiffres contradictoires (guide, section 4.2) | Outil unique (proposition : c8) et définition commune |
| Tests utilisés pour mesurer v0 | Oumayma, Mahran | Pas de tests sur v0 : couverture non mesurable sans tests ajoutés hors produit | Qui écrit les tests et où ils sont stockés |
| Version de Node et des outils | Les trois | Résultats différents selon les postes | Versions figées dans `docs/environnement-mesure.md` |
| Outils de sécurité (Gitleaks, Semgrep, ZAP, npm audit) | Emna, Mahran | Environnement de mesure incomplet | Outils ajoutés à la fiche de versions |
| Routes de santé et disponibilité | Oumayma, Mahran | Indicateur de disponibilité sans point d'accès à tester | Constat commun dans l'audit DevOps |
| Seuils proposés | Les trois | Seuils non justifiés ou incohérents entre modèles | Seuil, justification et date de décision |
| Version de la norme | Les trois | Termes différents entre documents | ISO/IEC 25010:2023 pour tous |
| Valeurs v0 | Les trois | Valeurs écrites avant mesure réelle | « À mesurer » tant que l'outil n'a pas été exécuté |

## 6. Registre des décisions

À compléter au fil du travail.

| Date | Décision | Participants | Documents impactés |

| | | | |
| | | | |
| | | | |

## Ordre d'intégration recommandé

| Étape | Action | Condition |

| 1 | Vérifier `develop` et le tag `v0-baseline` | `git show v0-baseline` pointe vers `df92883` |
| 2 | Chaque membre ouvre ses PR individuelles (lignes 1 à 6 de la section 2) | Contenu relu, aucun secret ni donnée personnelle |
| 3 | Revue croisée de chaque PR | Un autre membre approuve |
| 4 | Fusion des PR dans `develop` | Revue terminée, conflits résolus sans `push --force` |
| 5 | Mise à jour de `develop` en local par chacun | `git pull origin develop` |
| 6 | Création de `docs/define-quality-contract` depuis `develop` à jour | Toutes les contributions individuelles fusionnées |
| 7 | Rédaction du contrat qualité et du rapport DEFINE | Sources de la section 4 disponibles |
| 8 | PR de consolidation relue et validée par les trois membres | Chacun valide les parties de son périmètre |
| 9 | Fusion dans `develop`, puis passage vers `main` selon les consignes de l'enseignant | Modalités de fusion vers `main` à confirmer |

Les contributions individuelles doivent être fusionnées avant la consolidation, sinon le contrat qualité s'appuierait sur des documents non intégrés.

## Règles de collaboration (rappel du guide)

| Règle | Application |

| Une branche par tâche cohérente | Voir section 2 |
| Pull Request vers `develop` | Aucun push direct sur `main` ni sur `develop` |
| Commits réguliers et descriptifs | Préfixes `docs:`, `test:`, `feat:`, `fix:`, `build:`, `ci:` |
| Chaque membre commite avec son propre compte | Ne jamais utiliser le compte d'un autre membre |
| Synchronisation avant de commencer | `git switch develop`, `git pull origin develop`, puis création de la branche |
| Pas de `push --force` | En cas de conflit, demander une revue et résoudre proprement |
| Aucun secret, `.env` ou donnée personnelle | Vérifier avant chaque commit |
| Fichiers sensibles (sécurité, pipeline, Docker, environnement) | Modifier seulement après coordination avec les responsables |
| Ne pas corriger le produit pendant DEFINE | Documents seulement, `v0-baseline` intact |
| Mode de fusion des PR | **Proposition** : fusion classique (merge commit) plutôt que « squash », afin de conserver l'historique des commits de chaque membre et la traçabilité individuelle. À confirmer par l'équipe |

## Commandes de suivi

| Besoin | Commande |

| Mettre à jour la vue des branches distantes | `git fetch --all --prune` |
| Lister les branches distantes | `git branch -r` |
| Voir l'historique global | `git log --oneline --graph --all -20` |
| Vérifier que le tag n'a pas bougé | `git rev-parse --short=7 v0-baseline^{commit}` (doit afficher `df92883`) |
| Vérifier que le tag distant existe | `git ls-remote --tags origin v0-baseline` |
| Vérifier les auteurs des commits | `git log develop --format="%an %s" -20` (ne pas enregistrer les adresses e-mail dans le dépôt) |
| Contrôler qu'aucun `.env` n'est suivi | `git ls-files \| grep -i "\.env"` (résultat vide attendu) |
| Voir ce que contient une PR avant fusion | `git diff develop...nom-de-la-branche --stat` |
| Intégrer `develop` dans sa branche en cas de conflit | `git fetch origin` puis `git merge origin/develop`, résoudre, puis `git commit` et `git push` (sans `--force`) |
| Lister les PR ouvertes (si GitHub CLI installé) | `gh pr list` |

## Contrôles avant fusion d'une PR

| Contrôle | Vérifié par | Détail |

| Fichiers attendus présents | Relecteur | Correspondent au tableau de la section 2 |
| Contenu relu et cohérent avec les autres documents | Relecteur | Voir section 5 |
| Valeurs v0 | Relecteur | Présentes seulement si une preuve existe, sinon « à mesurer » |
| Aucun secret ni donnée personnelle | Auteur et relecteur | Pas de `.env`, jeton, e-mail de répondant |
| Aucune modification du produit | Relecteur | Seuls des fichiers sous `docs/` sont modifiés (`git diff develop...branche --stat`) |
| Messages de commit conformes | Relecteur | Préfixes et descriptions explicites |
| Tag `v0-baseline` intact | Coordinateur | Commande de la section 9 |

## Modèles de description de PR (Mahran)

Les cases restent à cocher par l'auteur **après** vérification réelle.

### PR 5 : `feature/mahran-maintainability-define` vers `develop`

```markdown
## Objectif
Documenter l'analyse de maintenabilité (M1), le modèle de qualité (M2, M3) et l'environnement de mesure reproductible (M5).

## Travail réalisé
- [ ] M1 : analyse des difficultés (analysabilité, modifiabilité, modularité, testabilité)
- [ ] M2 : choix et justification des sous-caractéristiques
- [ ] M3 : métriques, outils, commandes et seuils
- [ ] M5 : spécification de l'environnement de mesure

## Fichiers modifiés
- docs/maintenabilite/analyse.md
- docs/maintenabilite/modele-qualite.md
- docs/environnement-mesure.md

## Vérification
- [ ] Contenu relu
- [ ] Résultats vérifiés (valeurs v0 : « à mesurer »)
- [ ] Aucun secret ni donnée personnelle ajouté

## Preuves
Constats de l'analyse issus de la revue de code ; commandes des outils listées dans modele-qualite.md (non exécutées en DEFINE).

## Phase DMAIC
DEFINE
```

### PR 6 : `feature/mahran-devops-audit` vers `develop`

```markdown
## Objectif
Documenter l'état actuel des pratiques DevOps du projet (M4).

## Travail réalisé
- [ ] Audit des 8 domaines du guide et du domaine complémentaire dépendances
- [ ] Constats confirmés par les commandes de vérification
- [ ] Contributions d'Emna (secrets) et d'Oumayma (tests, monitoring) intégrées

## Fichiers modifiés
- docs/audit-devops.md

## Vérification
- [ ] Contenu relu
- [ ] Résultats vérifiés (chaque « Absent » confirmé dans le dépôt)
- [ ] Aucun secret ni donnée personnelle ajouté

## Preuves
Sorties des commandes de la section 5 de audit-devops.md.

## Phase DMAIC
DEFINE
```

## Checklist de clôture DEFINE

### Par membre

| Membre | Élément | Statut |

| Emna | Besoins et risques de sécurité documentés | À faire |
| Emna | Sous-caractéristiques choisies et justifiées | À faire |
| Emna | Métriques, outils, commandes et seuils définis | À faire |
| Emna | Contribution relue et intégrée dans `develop` | À faire |
| Oumayma | Questionnaire finalisé et diffusé | À faire |
| Oumayma | Réponses réelles collectées et anonymisées | À faire |
| Oumayma | Analyse des réponses réalisée | À faire |
| Oumayma | Modèle de fiabilité finalisé | À faire |
| Oumayma | Protocole de qualité en utilisation finalisé | À faire |
| Oumayma | Plan de tests préparé | À faire |
| Oumayma | Contributions relues et intégrées dans `develop` | À faire |
| Mahran | Modèle de maintenabilité finalisé | À faire |
| Mahran | Audit DevOps documenté avec preuves | À faire |
| Mahran | Environnement de mesure spécifié | À faire |
| Mahran | Contributions relues et intégrées dans `develop` | À faire |

### Équipe

| Élément | Statut |

| Fiche de cadrage validée | À faire |
| Contrat qualité validé par les trois membres | À faire |
| Rapport DEFINE finalisé | À faire |
| Baseline v0 préservée (`v0-baseline` sur `df92883`) | À faire |
| Livrables communs intégrés dans `develop` | À faire |

## Critères de passage à MEASURE

| Critère (guide, section 10) | Document de preuve | Statut |

| Périmètre validé | `docs/fiche-cadrage.md` | À faire |
| Besoins analysés | Analyses de sécurité, de maintenabilité et questionnaire | À faire |
| Caractéristiques et métriques définies | Modèles de qualité | À faire |
| Seuils justifiés | Modèles de qualité et contrat qualité | À faire |
| Protocole de qualité en utilisation prêt | `docs/qualite-utilisation/protocole.md` | À faire |
| Audit DevOps documenté | `docs/audit-devops.md` | À faire |
| Contrat qualité et chapitre DEFINE validés | `docs/contrat-qualite.md`, `docs/rapport/define.md` | À faire |

## Risques de coordination

| Risque | Conséquence | Prévention |

| Conflits sur les fichiers communs (`contrat-qualite.md`, `define.md`) | Perte de contenu | Un seul rédacteur à la fois sur la branche de consolidation, ou sections réparties par membre |
| Modification du tag `v0-baseline` | Mesures non comparables | Contrôle de la section 9 avant chaque étape importante |
| Valeurs v0 inventées | Rapport non crédible | Règle « à mesurer » tant qu'une sortie d'outil n'existe pas |
| Questionnaire avec données personnelles | Non-conformité | Exporter uniquement des réponses anonymisées |
| Travail non attribuable | Contribution individuelle non démontrable | Commits fréquents avec son propre compte, merge commit conservé |
| Documents fusionnés mais incohérents | Contrat qualité contradictoire | Tableau de cohérence (section 5) revu avant la PR de consolidation |
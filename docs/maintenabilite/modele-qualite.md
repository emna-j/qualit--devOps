# Modèle de qualité: Maintenabilité (tâches M2 et M3)


## Choix des sous-caractéristiques (M2)

La norme ISO/IEC 25010:2023 décompose la maintenabilité en cinq sous-caractéristiques. Le choix ci-dessous tient compte du périmètre réel du produit (une API métier mono-usage) et des difficultés relevées en M1.

| Sous-caractéristique | Retenue | Justification | Difficultés M1 liées |

| Analysabilité | Oui | Le projet doit être repris par d'autres équipes. Un fichier très long (`utils/report.js`), un nommage incohérent et du code mort ralentissent le diagnostic des bugs | AN1 à AN8 |
| Modifiabilité | Oui | Duplication de règles d'autorisation, de schémas de validation et de chaînes de statut : un changement oblige à modifier plusieurs endroits | MO1 à MO9 |
| Modularité | Oui | Les contrôleurs sont couplés directement aux modèles, sans couche service sauf pour les rapports ; la structure de dépendances doit être vérifiée | MD1 à MD6 |
| Testabilité | Oui | Aucun test n'existe ; la capacité à tester l'application conditionne toutes les autres améliorations | TE1 à TE7 |
| Réutilisabilité | Non | L'application est une API dédiée à un seul usage (suivi de PFE), pas une bibliothèque ou un composant destiné à être réutilisé ailleurs. Mesurer la réutilisabilité n'apporterait pas d'information utile pour ce périmètre | Aucune |

## Périmètre de mesure

| Élément | Inclus | Exclus |

| Fichiers | `app.js`, `server.js`, `swagger.js`, `controllers/`, `middlewares/`, `models/`, `routes/`, `utils/`, `validations/` | `node_modules/`, `storage/`, `docs/`, `coverage/`, `reports/`, fichiers de tests |
| Langage | JavaScript (ES modules) | Fichiers générés (HTML de rapports) |
| Version | Code du tag `v0-baseline` sans aucune modification | Toute branche contenant des corrections du produit |

## Définition des métriques (M3)

| Code | Sous-caractéristique | Métrique | Définition et calcul | Unité |

| ANA-1 | Analysabilité | Complexité cyclomatique (CCN) par fonction | Valeur CCN de chaque fonction fournie par Lizard. On relève la moyenne, le maximum et la part de fonctions au-dessus du seuil : `fonctions avec CCN > 10 / nombre total de fonctions × 100` | nombre ; % |
| ANA-2 | Analysabilité | Taille des fonctions | Lignes de code (NLOC) de chaque fonction fournies par Lizard. On relève la moyenne, le maximum et `fonctions avec NLOC > 50 / nombre total de fonctions × 100` | lignes ; % |
| ANA-3 | Analysabilité | Complexité cognitive | Valeur Sonar `cognitive_complexity` (totale) et nombre de fonctions au-dessus du seuil Sonar de 15 | nombre |
| MOD-1 | Modifiabilité | Taux de duplication | Pourcentage de lignes dupliquées : `duplicated_lines_density` de SonarQube (source principale). jscpd sert de recoupement, sans mélanger les deux chiffres | % |
| MOD-2 | Modifiabilité | Dette technique | `sqale_index` (minutes) et ratio de dette technique `sqale_debt_ratio` (dette / coût de développement estimé) fournis par SonarQube ; note de maintenabilité associée | minutes ; % ; note A à E |
| MOD-3 | Modifiabilité | Mauvaises pratiques détectées | Nombre de « code smells » (`code_smells`) SonarQube | nombre |
| MDL-1 | Modularité | Dépendances circulaires | Nombre de cycles détectés par Madge entre les modules du projet | nombre |
| TST-1 | Testabilité | Couverture de lignes | Lignes exécutées par les tests / lignes exécutables × 100, mesurées par c8 (source unique, ensuite importée dans Sonar) | % |
| TST-2 | Testabilité | Couverture de branches | Branches exécutées / branches totales × 100, mesurées par c8 | % |
| TST-3 | Testabilité | Présence de l'outillage de test | Existence d'un script `test`, d'un framework de test, d'un linter et d'une configuration de couverture (vérification oui/non dans `package.json`) | oui / non |

## Outils, versions et commandes

Les versions exactes installées doivent être relevées et consignées dans `docs/environnement-mesure.md` (tâche M5) au moment des mesures.

| Outil | Rôle | Installation | Commande de mesure | Sortie à archiver |

| Lizard | CCN et taille des fonctions (ANA-1, ANA-2) | `pip install lizard` | `lizard -l javascript -x "./node_modules/*" -x "./storage/*" -x "./docs/*" --csv . > reports/lizard.csv` | `reports/lizard.csv` |
| Lizard (alertes) | Liste des fonctions dépassant les seuils | idem | `lizard -l javascript -C 10 -L 50 -w -x "./node_modules/*" . > reports/lizard-warnings.txt` | `reports/lizard-warnings.txt` |
| SonarQube Community (Docker) + scanner | Duplication, dette, code smells, complexité cognitive (ANA-3, MOD-1 à MOD-3) | `docker run -d --name sonarqube -p 9000:9000 sonarqube:community` (version à figer) ; `sonar-scanner` | `sonar-scanner` avec un fichier `sonar-project.properties` (voir ci-dessous) | Export des mesures par l'API (voir ci-dessous) |
| jscpd | Recoupement de la duplication (MOD-1) | `npx` (aucune installation globale) | `npx jscpd . --ignore "**/node_modules/**,**/storage/**,**/docs/**" --reporters console,json --output reports/jscpd` | `reports/jscpd/jscpd-report.json` |
| Madge | Dépendances circulaires (MDL-1) | `npx` | `npx madge --circular --extensions js .` | Sortie console et `npx madge --json --extensions js . > reports/madge.json` |
| c8 | Couverture de lignes et de branches (TST-1, TST-2) | `npm install --no-save c8` (hors `package.json` pour ne pas modifier le produit) | `npx c8 --all --exclude "node_modules/**" --reporter=text --reporter=lcov npm test` | `coverage/lcov.info` et rapport texte |

Configuration SonarQube proposée (fichier `sonar-project.properties`, conservé dans l'environnement de mesure, pas dans le produit) :

| Propriété | Valeur |

| `sonar.projectKey` | `pfe-tracker-backend-v0` |
| `sonar.sources` | `.` |
| `sonar.exclusions` | `node_modules/**,storage/**,docs/**,coverage/**,reports/**` |
| `sonar.javascript.lcov.reportPaths` | `coverage/lcov.info` |

Export des mesures SonarQube (appel de l'API après analyse) :

| Élément | Valeur |

| Point d'accès | `api/measures/component` |
| Paramètres | `component=pfe-tracker-backend-v0` et `metricKeys=ncloc,complexity,cognitive_complexity,duplicated_lines_density,sqale_index,sqale_debt_ratio,code_smells,coverage` |

## Seuils cibles v1 et justification

Ces seuils sont des propositions. Pour chacun, la source de justification est indiquée ; les seuils qui reposent sur une convention d'équipe sont signalés comme tels.

| Métrique | Seuil cible v1 | Justification | Nature de la justification |

| ANA-1 CCN | Aucune fonction avec CCN > 15 et au moins 90 % des fonctions avec CCN ≤ 10 | McCabe recommande une limite de 10 par module ; 15 est le seuil d'alerte par défaut de Lizard | Référence externe (valeur de la limite à citer dans le rapport) |
| ANA-2 Taille | Au moins 90 % des fonctions avec NLOC ≤ 50 | Une fonction qui tient sur un écran reste compréhensible | Convention d'équipe |
| ANA-3 Complexité cognitive | Aucune fonction au-dessus de 15 | 15 est le seuil par défaut de la règle Sonar sur la complexité cognitive | Référence externe (Sonar) |
| MOD-1 Duplication | ≤ 3 % | Seuil de la condition de qualité « Sonar way » | Référence externe (Sonar) |
| MOD-2 Dette technique | Ratio ≤ 5 % (note A) | La note A de Sonar correspond à un ratio de dette inférieur ou égal à 5 % | Référence externe (Sonar) |
| MOD-3 Code smells | Aucun smell de sévérité « bloquante » ou « critique » ; diminution du total par rapport à v0 | Évite de fixer un nombre arbitraire avant de connaître la valeur v0 | Convention d'équipe |
| MDL-1 Cycles | 0 | Un cycle de dépendances empêche de comprendre ou tester un module isolément | Principe d'architecture |
| TST-1 Couverture de lignes | ≥ 60 % sur l'ensemble du code | La condition Sonar way vise 80 % sur le code nouveau ; 60 % est un objectif réaliste pour un code existant sans tests | Convention d'équipe (à confirmer avec Oumayma) |
| TST-2 Couverture de branches | ≥ 50 % | Les branches (erreurs 403, 404, 400) sont plus coûteuses à couvrir que les lignes | Convention d'équipe |
| TST-3 Outillage | Script `test`, framework de test, linter et couverture présents | Condition nécessaire pour mesurer TST-1 et TST-2 en continu | Convention d'équipe |

## Valeurs v0 (à renseigner en MEASURE)

| Métrique | Valeur v0 | Date de mesure | Commande utilisée | Version de l'outil | Fichier brut archivé |

| ANA-1 CCN | À mesurer | | | | |
| ANA-2 Taille | À mesurer | | | | |
| ANA-3 Complexité cognitive | À mesurer | | | | |
| MOD-1 Duplication | À mesurer | | | | |
| MOD-2 Dette technique | À mesurer | | | | |
| MOD-3 Code smells | À mesurer | | | | |
| MDL-1 Cycles | À mesurer | | | | |
| TST-1 Couverture de lignes | À mesurer | | | | |
| TST-2 Couverture de branches | À mesurer | | | | |
| TST-3 Outillage | À mesurer | | | | |

## Traçabilité : difficultés M1 et métriques

Tous les constats de M1 ne sont pas mesurables par un outil. Le tableau indique ce qui est couvert par une métrique et ce qui reste évalué par revue de code.

| Difficulté M1 | Mesurée par | Complément |

| AN1 (fichier trop long) | ANA-1, ANA-2, ANA-3 | |
| AN2 à AN7 (nommage, statuts, formats, routes) | Aucune métrique automatique | Revue de code documentée, inventaire dans le rapport MEASURE |
| AN8 (code mort, commenté, incohérences) | MOD-3 (code smells) | Revue de code |
| MO1 (autorisations dupliquées) | MOD-1 (partiel) | Revue de code, car les blocs d'une ligne échappent à la détection de duplication |
| MO2, MO9 (schémas et chaînes dupliqués) | MOD-1 | `grep` des occurrences |
| MO3 à MO8 (dérive modèle/code, relations, configuration) | Aucune métrique automatique | Tests API en MEASURE, revue de code |
| MD1 à MD3, MD5 (découpage, Swagger, styles) | Aucune métrique automatique | Revue de code |
| MD4 (imports fragiles, casse des fichiers) | MOD-3 (en partie) | Démarrage de l'application sous Linux |
| MD6 (cycles) | MDL-1 | |
| TE1 à TE6 (tests, outillage, hygiène) | TST-1, TST-2, TST-3 | `npm ls`, `npm audit` |
| TE7 (séparation `app.js` / `server.js`) | Aucune (point positif) | Mention dans le contrat qualité |

## Règles de mesure et de contrôle

| Règle | Détail |

| Référence figée | Mesurer uniquement sur le tag `v0-baseline`, par exemple avec `git switch --detach v0-baseline` ou un `git worktree` dédié ; ne pas recréer ni déplacer le tag |
| Aucune correction du produit | Pas de modification du code avant la fin des mesures v0 |
| Outils hors produit | Les installations (c8, scanner) et fichiers de configuration restent dans l'environnement de mesure, pas dans `package.json` |
| Archivage | Conserver les sorties brutes (`reports/`, `coverage/`) avec la commande, la date et la version de chaque outil |
| Source unique par métrique | Duplication : SonarQube (jscpd en recoupement). Couverture : c8 uniquement, importée dans Sonar. Aucune comparaison entre chiffres issus d'outils différents |
| Reproductibilité | Même version de Node, mêmes versions d'outils et mêmes exclusions à chaque mesure (spécifiées dans `docs/environnement-mesure.md`) |
| Modification des seuils | Un seuil ne se change que par décision écrite des trois membres, avec la nouvelle justification dans ce document |

## Points à valider avec l'équipe

| Point | Avec qui | Question |

| Définition et source de la couverture | Oumayma | Valider c8 comme source unique et la définition de TST-1 et TST-2 |
| Mesure de couverture sur v0 | Oumayma, équipe | Comme v0 n'a pas de tests, décider qui écrit les tests de mesure et comment ils sont ajoutés sans modifier le produit (par exemple dans un dossier séparé) |
| Seuils fixés par convention | Équipe | Confirmer 90 %, 50 lignes, 60 % et 50 % ou les ajuster avec justification |
| Sous-caractéristique exclue | Enseignant | Confirmer que la réutilisabilité peut être écartée |
| Version de SonarQube et des langages analysés | Équipe | Figer la version et vérifier que l'analyse JavaScript fonctionne sur le code ES modules |
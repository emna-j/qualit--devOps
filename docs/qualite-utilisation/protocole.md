
# Protocole d'évaluation de la qualité en utilisation — PFE Tracker Backend

## 1. Objectif

Ce protocole définit la démarche utilisée pour évaluer la qualité en utilisation du PFE Tracker Backend dans le cadre de l'étape MEASURE de DMAIC.

L'évaluation vise à observer la capacité des utilisateurs à réaliser les tâches prévues, le temps nécessaire à leur réalisation et leur perception de l'expérience d'utilisation.

Les résultats permettront d'identifier les difficultés rencontrées et de proposer des pistes d'amélioration lors des étapes suivantes.

## 2. Référentiel de qualité

L'évaluation s'appuie sur le modèle de qualité en utilisation de la norme ISO/IEC 25019:2023.

Les dimensions retenues sont :

- Efficacité : capacité des utilisateurs à atteindre les objectifs des tâches.
- Efficience : ressources mobilisées pour réaliser les tâches, notamment le temps.
- Satisfaction : perception des utilisateurs concernant leur expérience.
- Absence de risque : identification des erreurs de manipulation et des situations susceptibles d'entraîner des conséquences négatives.
- Couverture du contexte : prise en compte des différents profils et contextes d'utilisation.

## 3. Périmètre de l'évaluation

L'évaluation concerne les fonctionnalités accessibles aux utilisateurs du PFE Tracker Backend.

Les profils considérés sont :

- Étudiant en PFE.
- Encadrant universitaire.
- Encadrant en entreprise.

Les scénarios sont sélectionnés en fonction des fonctionnalités réellement disponibles dans la version évaluée.

Une fonctionnalité non disponible ou inaccessible dans cette version est indiquée comme non applicable (N/A). Elle n'est pas considérée comme un échec de l'utilisateur.

## 4. Participants

Les participants sont sélectionnés selon leur profil et leur capacité à comprendre les tâches proposées.

Pour chaque participant, les informations suivantes peuvent être consignées :

- Identifiant anonyme.
- Profil utilisateur.
- Expérience avec les outils de gestion de projets.
- Familiarité avec les applications web.

Aucune donnée personnelle non nécessaire à l'évaluation ne sera collectée.

## 5. Scénarios d'évaluation

Les scénarios sont définis à partir des fonctionnalités identifiées dans le backend. Leur exécution dépend de la disponibilité des données de test, des comptes utilisateurs et des fonctionnalités dans la version évaluée.

| Identifiant | Profil | Scénario | Résultat attendu |
|---|---|---|---|
| SC-01 | Étudiant | Se connecter et consulter les informations de son projet PFE | L'étudiant accède à son projet et visualise les informations autorisées |
| SC-02 | Étudiant | Consulter les sprints et les user stories de son projet | Les sprints et les user stories associés sont affichés |
| SC-03 | Étudiant | Consulter les tâches et l'historique d'une tâche | Les informations et l'historique disponibles sont affichés |
| SC-04 | Étudiant | Consulter son tableau de bord | Les informations de suivi de son projet sont présentées |
| SC-05 | Encadrant en entreprise | Consulter les projets qui lui sont associés | Seuls les projets autorisés sont accessibles |
| SC-06 | Encadrant universitaire | Consulter les rapports d'un projet associé | Les rapports autorisés sont accessibles |
| SC-07 | Encadrant | Consulter les validations associées à une tâche | Les informations de validation disponibles sont affichées |

### Vérifications complémentaires des accès

En complément des scénarios fonctionnels, des vérifications contrôlées permettent d'observer le comportement du backend face aux accès non autorisés.

Elles peuvent notamment porter sur :
- La consultation d'un projet qui n'est pas associé à l'utilisateur.
- La consultation d'une tâche appartenant à un autre étudiant.
- L'accès aux fonctionnalités réservées à un autre rôle.
- La consultation des informations d'une user story sans autorisation.

Ces vérifications sont réalisées dans un environnement de test, avec des données fictives. Aucune suppression ni modification destructive non autorisée n'est provoquée.

Un refus d'accès est considéré comme un comportement attendu lorsque l'utilisateur ne dispose pas des droits nécessaires.

Les scénarios non exécutables sont indiqués comme non applicables (N/A), avec une justification. Les anomalies observées sont consignées séparément et ne sont pas corrigées pendant la mesure de référence V0.



## 6. Indicateurs d'évaluation

Les indicateurs permettent d'évaluer objectivement la qualité en utilisation du PFE Tracker Backend selon les dimensions retenues.

### 6.1 Efficacité

L'efficacité mesure la capacité de l'utilisateur à atteindre le résultat attendu.

**Indicateur : taux de réussite des tâches**

Taux de réussite (%) = (Nombre de tâches réussies / Nombre de tâches tentées) × 100

Une tâche est réussie lorsque le participant atteint le résultat attendu sans assistance directe.

Les résultats sont également ventilés par scénario et par profil utilisateur.

### 6.2 Efficience

L'efficience mesure les ressources nécessaires à la réalisation des tâches.

**Indicateur : durée moyenne de réalisation**

Durée moyenne (secondes) = Somme des durées des tâches réalisées / Nombre de tâches réalisées

La durée est mesurée entre le début de la tâche et l'obtention du résultat attendu.

Les tâches non réalisées sont consignées séparément et ne sont pas intégrées à la moyenne des durées réussies.

### 6.3 Satisfaction

La satisfaction mesure la perception de l'utilisateur après l'exécution des scénarios.

Elle est évaluée à l'aide d'une échelle de Likert de 1 à 5 :

- 1 : Très insatisfait.
- 2 : Insatisfait.
- 3 : Neutre.
- 4 : Satisfait.
- 5 : Très satisfait.

Les questions portent notamment sur la facilité d'utilisation, la clarté des informations, la compréhension des messages et la fluidité des interactions.

La moyenne est calculée pour chaque question. Le nombre de réponses est indiqué afin de contextualiser les résultats.

### 6.4 Absence de risque

Cette dimension permet d'identifier les situations susceptibles d'entraîner des conséquences négatives pour l'utilisateur ou ses données.

Les observations portent sur :
- Les erreurs de manipulation.
- Les actions susceptibles de provoquer une perte de données.
- Les accès refusés ou incorrectement autorisés.
- Les conséquences des erreurs sur les opérations.

Les anomalies d'accès sont consignées séparément des difficultés d'utilisation. Aucun accès destructif ou non autorisé n'est provoqué volontairement.

### 6.5 Couverture du contexte

La couverture du contexte permet de vérifier la diversité des profils et des situations évalués.

Les éléments suivants sont documentés :
- Nombre de participants par profil.
- Nombre de scénarios exécutés.
- Nombre de scénarios non applicables.
- Conditions d'exécution et limites rencontrées.

Cette dimension permet d'interpréter les résultats en tenant compte du contexte réel de l'évaluation.


## 7. Déroulement de l'évaluation

L'évaluation suit les étapes suivantes :

1. Présenter brièvement l'objectif de l'évaluation au participant.
2. Identifier son profil utilisateur.
3. Présenter les scénarios sans lui indiquer directement les actions à effectuer.
4. Observer la réalisation de chaque tâche.
5. Consigner le résultat, la durée et les difficultés rencontrées.
6. Recueillir les réponses au questionnaire de satisfaction.
7. Consolider les observations et calculer les indicateurs.

Les mêmes consignes sont appliquées aux participants afin de limiter les différences entre les sessions.


## 8. Données collectées

Pour chaque session d'évaluation, les données suivantes sont enregistrées :

| Donnée | Description |
|---|---|
| Identifiant participant | Identifiant anonyme (P01, P02, etc.) |
| Profil | Étudiant, encadrant universitaire ou encadrant en entreprise |
| Scénario | Identifiant du scénario exécuté (SC-01 à SC-07) |
| Date du test | Date de réalisation de la session |
| Résultat | Réussi, échoué ou N/A |
| Durée | Temps de réalisation en secondes |
| Assistance | Aucune assistance, aide légère ou aide directe |
| Difficultés | Erreurs, incompréhensions ou blocages observés |
| Anomalies | Comportements inattendus constatés |
| Satisfaction | Note attribuée sur une échelle de 1 à 5, si applicable |

### 8.1 Fiche de collecte

Une ligne est renseignée pour chaque scénario tenté par un participant.

| Participant | Profil | Scénario | Résultat | Durée (s) | Assistance | Difficultés / observations |
|---|---|---|---|---|---|---|
| P01 | À renseigner | SC-01 | À renseigner | À renseigner | À renseigner | À renseigner |

Les données sont anonymisées. Les scénarios non exécutés sont justifiés et ne sont pas comptabilisés comme des échecs.

### 8.2 Conservation des résultats

Les résultats bruts sont conservés séparément des analyses et des synthèses.

Aucune valeur n'est renseignée avant l'exécution effective des tests.


## 9. Analyse des résultats

Les résultats collectés permettent de :

- Calculer le taux de réussite des tâches.
- Calculer la durée moyenne de réalisation.
- Analyser les réponses de satisfaction.
- Identifier les erreurs et difficultés récurrentes.
- Comparer les résultats entre profils lorsque le nombre de participants le permet.
- Identifier les scénarios non applicables et les limites de l'évaluation.

Les résultats seront intégrés au bilan de l'étape MEASURE afin de servir de base à l'étape ANALYZE.

## 10. Limites de l'évaluation

Les résultats dépendent du nombre de participants, de leur expérience et des fonctionnalités disponibles dans la version testée.

Un faible nombre de participants ne permet pas de généraliser les observations à l'ensemble des utilisateurs.

Les résultats décrivent uniquement les conditions et les scénarios effectivement évalués.

Aucune donnée de mesure ne sera inventée ou estimée en l'absence d'une exécution réelle des tests.
### 7.1 Conditions d'exécution

Les tests sont réalisés dans un environnement contrôlé
utilisant la version V0 du backend.

Les conditions suivantes sont documentées :
- Version du code évaluée (branche et commit).
- Configuration de l'environnement de test.
- Disponibilité du backend et de la base de données.
- Comptes de test associés aux différents rôles.
- Données fictives nécessaires aux scénarios.

Les mêmes comptes et jeux de données sont utilisés
autant que possible afin de garantir la reproductibilité.


# Analyse du questionnaire — PFE Tracker Backend

## 1. Objectif

Cette analyse exploite les réponses du questionnaire
destiné à recueillir les attentes et les perceptions
des utilisateurs concernant un outil de gestion de projets
PFE.

Les résultats servent à identifier les caractéristiques
de qualité à prioriser et à orienter les actions
d'amélioration dans le cadre de la démarche DMAIC.

## 2. Présentation de l'échantillon

Le questionnaire a recueilli 6 réponses.

Répartition des profils :
- 3 développeurs ;
- 1 étudiant en PFE ;
- 1 encadrant universitaire ;
- 1 encadrant en entreprise.

L'échantillon comprend donc des profils techniques
et des profils utilisateurs.

La taille de l'échantillon reste limitée. Les résultats
sont considérés comme des tendances exploratoires et
ne peuvent pas être généralisés à l'ensemble des utilisateurs.

## 3. Fréquence d'utilisation attendue

- 4 répondants sur 6 envisagent une utilisation quotidienne.
- 2 répondants sur 6 envisagent une utilisation hebdomadaire.

Ces réponses montrent un besoin d'accès régulier à
l'application et justifient l'attention portée à sa
disponibilité et à son bon fonctionnement.

## 4. Analyse des difficultés rencontrées

Les difficultés déclarées sont les suivantes :

| Difficulté | Nombre de réponses |
|---|---:|
| Messages d'erreur peu clairs | 6 |
| Documentation insuffisante | 5 |
| Perte de données | 5 |
| Lenteur | 4 |
| Accès refusé sans explication | 4 |
| Service indisponible ou panne | 4 |
| Manque de notifications | 3 |

**Remarque :** Les répondants pouvaient sélectionner plusieurs difficultés. Les valeurs présentées correspondent donc au nombre de répondants ayant sélectionné chaque difficulté. Elles ne représentent pas des catégories exclusives.

Les messages d'erreur peu clairs constituent la difficulté
la plus fréquemment citée.

Les répondants ont également mentionné la documentation,
la perte de données et les problèmes de disponibilité.

Les difficultés considérées individuellement comme les
plus gênantes sont variées : notifications, lenteur,
messages d'erreur, accès refusé, facilité d'utilisation
et indisponibilité du service.

## 5. Analyse de l'importance des caractéristiques qualité

Les répondants ont évalué l'importance de plusieurs
caractéristiques sur une échelle de 1 à 5.

| Caractéristique | Moyenne |
|---|---:|
| Absence d'erreurs et de plantages | 3,00 |
| Disponibilité du service | 3,00 |
| Sécurité des données | 2,83 |
| Clarté des messages d'erreur | 2,83 |
| Facilité de prise en main | 2,67 |
| Documentation claire | 2,50 |
| Rapidité des réponses | 2,17 |

Les résultats montrent que l'absence d'erreurs et de plantages
ainsi que la disponibilité du service obtiennent les moyennes
les plus élevées (3,00/5). La sécurité des données et la clarté
des messages d'erreur suivent avec 2,83/5.

Ces résultats indiquent des attentes globalement intermédiaires
sur l'échelle utilisée. Toutefois, compte tenu du faible nombre
de répondants (6), ils doivent être interprétés avec prudence
et ne permettent pas de généraliser les conclusions.

## 6. Attentes relatives aux messages d'erreur

Les répondants souhaitent principalement retrouver :
- Le champ concerné par l'erreur.
- La raison de l'erreur.
- La marche à suivre pour corriger le problème.
- Un lien vers la documentation.

Ces résultats orientent les critères d'évaluation de
la gestion des erreurs et de l'expérience utilisateur.

## 7. Perception des risques liés aux accès

Les 6 répondants ont indiqué :
- Ne jamais avoir pu consulter des données ne leur
  appartenant pas dans un outil de gestion de projet.
- Ne jamais avoir pu modifier ou supprimer des données
  ne leur appartenant pas.

Les situations de consultation ou de modification
non autorisée ont toutes reçu une note de gravité de 3/5.

Ces réponses décrivent les expériences déclarées avec
les outils utilisés par les répondants. Elles ne constituent
pas une preuve de sécurité du PFE Tracker Backend.

## 8. Analyse des réponses des développeurs

Trois répondants se sont identifiés comme développeurs.

Leurs évaluations sont les suivantes :

| Critère | Moyenne |
|---|---:|
| Facilité de compréhension du code API | 5,00 |
| Facilité de modification sans régression | 3,67 |
| Importance des tests automatisés et de la CI | 5,00 |
| Importance de Docker | 5,00 |

Ces réponses montrent une forte importance accordée
aux tests automatisés, à l'intégration continue et
à la conteneurisation.

La facilité de modification sans régression présente
une moyenne de 3,67/5 et mérite une attention particulière.

Ces résultats restent déclaratifs et ne remplacent pas
les mesures techniques de maintenabilité ou de couverture
des tests.

## 9. Synthèse et actions proposées

| Constat | Action proposée | Domaine concerné |
|---|---|---|
| Messages d'erreur peu clairs | Vérifier la précision et la cohérence des réponses d'erreur | Qualité en utilisation |
| Documentation insuffisante | Vérifier la disponibilité et la clarté de la documentation API | Qualité en utilisation |
| Perte de données déclarée | Tester les scénarios d'enregistrement et de persistance | Fiabilité |
| Lenteur déclarée | Mesurer les temps de réponse des API | Fiabilité |
| Service indisponible déclaré | Tester le démarrage et la disponibilité du backend | Fiabilité |
| Importance élevée des tests et de la CI | Définir et exécuter des tests automatisés | Tests et qualité |

## 10. Limites de l'analyse

- L'échantillon comprend uniquement 6 répondants.
- Les résultats reposent sur des déclarations subjectives.
- Les expériences rapportées concernent des outils de
  gestion de projet utilisés par les répondants et non
  nécessairement le PFE Tracker Backend.
- Les résultats ne remplacent pas les tests techniques.
- Les moyennes sont descriptives et ne permettent pas
  de tirer des conclusions statistiques générales.

## 11. Conclusion

Le questionnaire met en évidence plusieurs attentes
relatives à la stabilité, à la disponibilité, à la clarté
des messages d'erreur et à la documentation.

Ces observations permettront d'orienter les campagnes
de mesure et de définir les scénarios de tests adaptés
au PFE Tracker Backend.

Les conclusions seront complétées par les résultats
des mesures techniques réalisées durant les étapes
suivantes de DMAIC.

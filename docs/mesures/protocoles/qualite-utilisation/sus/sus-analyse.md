# Mesure de l'utilisabilité — System Usability Scale (SUS)

## 1. Objectif

Évaluer l'utilisabilité perçue du PFE Tracker Backend après utilisation réelle de l'application.

Le SUS est un questionnaire standardisé de 10 affirmations. Il fournit un score global compris entre 0 et 100. Ce score n'est pas un pourcentage de réussite.

## 2. Consignes au participant

Après avoir utilisé l'application et réalisé les tâches proposées, indique ton degré d'accord avec chacune des affirmations.

Échelle de réponse :

| Valeur | Signification |
|---|---|
| 1 | Pas du tout d'accord |
| 2 | Pas d'accord |
| 3 | Neutre |
| 4 | D'accord |
| 5 | Tout à fait d'accord |

Réponds selon ton expérience réelle. Il n'y a pas de bonne ou de mauvaise réponse.

## 3. Les 10 affirmations SUS

| N° | Affirmation |
|---|---|
| Q1 | Je pense que j'utiliserais fréquemment ce système. |
| Q2 | J'ai trouvé ce système inutilement complexe. |
| Q3 | J'ai trouvé ce système facile à utiliser. |
| Q4 | Je pense que j'aurais besoin de l'aide d'une personne technique pour pouvoir utiliser ce système. |
| Q5 | J'ai trouvé que les différentes fonctions de ce système étaient bien intégrées. |
| Q6 | J'ai trouvé qu'il y avait trop d'incohérences dans ce système. |
| Q7 | Je pense que la plupart des gens apprendraient à utiliser ce système très rapidement. |
| Q8 | J'ai trouvé ce système très contraignant à utiliser. |
| Q9 | Je me suis senti en confiance en utilisant ce système. |
| Q10 | J'ai dû apprendre beaucoup de choses avant de pouvoir utiliser ce système. |

Note : ces formulations constituent une traduction française des items SUS standard. Pour une comparaison scientifique stricte, privilégier une version française validée.

## 4. Calcul du score individuel

Les affirmations impaires (Q1, Q3, Q5, Q7, Q9) sont formulées positivement :

Contribution = réponse - 1

Les affirmations paires (Q2, Q4, Q6, Q8, Q10) sont formulées négativement :

Contribution = 5 - réponse

Score SUS = somme des 10 contributions × 2,5

Le score final est compris entre 0 et 100.

Une réponse manquante doit être traitée comme un questionnaire incomplet : ne pas lui attribuer une valeur arbitraire.

## 5. Résultats

Les réponses individuelles sont conservées dans `sus-reponses.csv`.

| Indicateur | Résultat |
|---|---|
| Nombre de participants valides | À renseigner |
| Score SUS moyen | À calculer après collecte |
| Score minimum | À calculer après collecte |
| Score maximum | À calculer après collecte |
| Date de collecte | À renseigner |

## 6. Analyse

L'analyse devra présenter :

- Le nombre de participants et leurs profils.
- Le score SUS moyen et la dispersion des scores.
- Les difficultés fréquemment observées pendant les tâches.
- Les commentaires et propositions d'amélioration.
- Les limites liées au nombre de participants et à la version testée.

Le score SUS ne doit pas être interprété comme un taux de réussite ni comme une mesure directe de la fiabilité technique.

## 7. Traçabilité

- Référentiel : System Usability Scale (SUS).
- Nombre d'affirmations : 10.
- Échelle : 1 à 5.
- Calcul : méthode standard SUS.
- Version testée : à renseigner.
- Branche et commit : à renseigner.
- Date de collecte : à renseigner.
- Nombre de réponses valides : à renseigner.

## 8. Limites

Le SUS mesure la perception subjective de l'utilisabilité. Il complète les mesures objectives de réussite des tâches, de durée, de fiabilité et de performance.

Aucun score ne doit être calculé avant la collecte de réponses réelles après utilisation de l'application.

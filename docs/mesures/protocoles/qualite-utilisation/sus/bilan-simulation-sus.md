# Bilan de simulation SUS — PFE Tracker

## 1. Objectif

Cette simulation permet de vérifier la chaîne de traitement du questionnaire
System Usability Scale (SUS), le calcul des scores individuels et la production
de statistiques descriptives.

Les données sont générées informatiquement. Elles ne représentent pas des
réponses recueillies auprès de véritables utilisateurs.

## 2. Composition

- 20 profils simulés.
- 10 étudiants.
- 5 encadrants universitaires.
- 5 encadrants en entreprise.
- 10 questions SUS par profil.
- Échelle de réponse de 1 à 5.

## 3. Résultats globaux simulés

| Indicateur | Résultat |
|---|---:|
| Effectif | 20 |
| Moyenne | 51,88/100 |
| Médiane | 52,50/100 |
| Minimum | 22,50/100 |
| Maximum | 87,50/100 |

## 4. Résultats par profil

| Profil | Effectif | Moyenne | Minimum | Maximum |
|---|---:|---:|---:|---:|
| Étudiants | 10 | 49,25 | 22,50 | 65,00 |
| Encadrants universitaires | 5 | 56,50 | 45,00 | 87,50 |
| Encadrants en entreprise | 5 | 52,50 | 35,00 | 70,00 |

## 5. Distribution

| Intervalle SUS | Effectif |
|---|---:|
| 0–39 | 3 |
| 40–59 | 13 |
| 60–79 | 3 |
| 80–100 | 1 |

## 6. Interprétation

La moyenne globale de 51,88/100 est une statistique descriptive du jeu
de données simulé. La majorité des profils générés se situe dans
l'intervalle 40–59.

Les différences entre profils reflètent les paramètres de simulation
et ne permettent pas d'établir des différences réelles de satisfaction
entre les catégories d'utilisateurs.

Ces résultats ne constituent pas une évaluation empirique de
l'utilisabilité de PFE Tracker.

## 7. Validation technique

- 20 questionnaires générés.
- 10 réponses par questionnaire.
- Toutes les réponses sont comprises entre 1 et 5.
- Tous les scores sont compris entre 0 et 100.
- Les cinq tests unitaires de la formule SUS sont réussis.
- La génération est reproductible avec la graine aléatoire 2026.

## 8. Fichiers associés

- `simuler_analyser_sus.py`
- `sus-simulation-resultats.csv`
- `sus-simulation-rapport.md`
- `generer_analyser_sus.py`
- `sus-analyse.md`

## 9. Limites

Les données sont simulées et ne doivent pas être présentées comme une
collecte auprès de participants réels. Les résultats servent à valider
le traitement informatique et à illustrer une analyse descriptive.

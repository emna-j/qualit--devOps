# Simulation expérimentale SUS — PFE Tracker

Date de génération : 2026-12-05

## 1. Nature des données

Ce jeu de données est une simulation informatique construite pour tester le calcul et l'analyse SUS. Les profils et réponses ne proviennent pas d'une collecte auprès d'utilisateurs réels.

## 2. Composition du jeu de données

- Nombre de profils simulés : 20
- Étudiants : 10
- Encadrants universitaires : 5
- Encadrants en entreprise : 5
- Nombre de questions par profil : 10
- Échelle de réponse : 1 à 5

## 3. Résultats globaux simulés

- Moyenne SUS : 51.88/100
- Médiane : 52.50/100
- Minimum : 22.50/100
- Maximum : 87.50/100

## 4. Résultats par profil

| Profil | Participants | Moyenne SUS |
|---|---:|---:|
| Etudiant | 10 | 49.25/100 |
| Encadrant_universitaire | 5 | 56.50/100 |
| Encadrant_entreprise | 5 | 52.50/100 |

## 5. Interprétation et limites

Les scores illustrent le fonctionnement de la chaîne de calcul et permettent de tester la production de statistiques par profil.
Ils ne permettent pas de conclure sur l'utilisabilité réelle de PFE Tracker, car les réponses sont simulées.
La moyenne obtenue ne doit donc pas être comparée à un résultat d'enquête réelle ni présentée comme une mesure empirique.

## 6. Reproductibilité

La génération utilise une graine fixe (2026), ce qui permet de reproduire le même jeu de données.

Fichier de données : `sus-simulation-resultats.csv`

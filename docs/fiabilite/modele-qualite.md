
# Modèle de qualité — Fiabilité

## 1. Objectif

Ce document définit le modèle de qualité retenu pour
évaluer la fiabilité du PFE Tracker Backend dans le cadre
de l'étape MEASURE de DMAIC.

L'objectif est d'identifier les caractéristiques de
fiabilité à mesurer et de définir les critères permettant
d'évaluer le comportement du backend.

## 2. Référence qualité

Le modèle s'appuie sur la norme ISO/IEC 25010:2023,
en particulier sur la caractéristique Fiabilité
(Reliability).


## 3. Sous-caractéristiques retenues

### 3.1 Absence de défauts (Faultlessness)

Évaluer la capacité du backend à exécuter correctement les fonctionnalités prévues dans des conditions normales d'utilisation.

Les observations portent notamment sur :
- Les erreurs inattendues lors des requêtes API.
- Les réponses HTTP 5xx non prévues.
- Les dysfonctionnements des fonctionnalités testées.
- La cohérence des résultats retournés.

### 3.2 Disponibilité (Availability)

Évaluer la capacité du backend à être opérationnel et accessible lorsqu'il est sollicité.

Les observations portent notamment sur :
- La réussite du démarrage de l'application.
- L'accessibilité des endpoints testés.
- La disponibilité du service pendant la période d'observation.
- Les interruptions éventuelles.

### 3.3 Tolérance aux fautes (Fault Tolerance)

Évaluer la capacité du backend à continuer de fonctionner correctement malgré certaines erreurs ou défaillances.

Les observations portent notamment sur :
- La gestion des données invalides.
- La gestion des ressources inexistantes.
- La gestion des erreurs applicatives.
- La capacité à traiter de nouvelles requêtes après une erreur.

### 3.4 Récupérabilité (Recoverability)

Évaluer la capacité du backend à retrouver un fonctionnement normal après une interruption ou une défaillance.

Les observations portent notamment sur :
- Le redémarrage du backend après une interruption contrôlée.
- Le retour à un état opérationnel.
- La disponibilité des données après redémarrage.
- La durée nécessaire au rétablissement du service.

## 4. Indicateurs de mesure

Les indicateurs suivants seront utilisés pour évaluer la fiabilité de la version V0.

| Sous-caractéristique | Indicateur | Méthode de mesure |
|---|---|---|
| Absence de défauts | Taux de requêtes en erreur serveur | (Nombre de réponses HTTP 5xx / Nombre total de requêtes) × 100 |
| Absence de défauts | Nombre d'anomalies constatées | Comptabilisation des anomalies reproductibles pendant les tests |
| Disponibilité | Taux de disponibilité | (Nombre de contrôles réussis / Nombre total de contrôles) × 100 |
| Disponibilité | Taux de réussite du démarrage | Nombre de démarrages réussis / Nombre de tentatives × 100 |
| Tolérance aux fautes | Taux de gestion correcte des erreurs | (Erreurs gérées conformément au résultat attendu / Cas d'erreur testés) × 100 |
| Récupérabilité | Temps de rétablissement | Durée entre le début de l'interruption et le retour à un état opérationnel |
| Récupérabilité | Résultat après redémarrage | Vérification de l'accessibilité du service et de la cohérence des données |

Les réponses HTTP 4xx correspondant à des erreurs client attendues ne sont pas considérées automatiquement comme des erreurs serveur.

Les mesures sont réalisées dans des conditions documentées et reproductibles. Les résultats non mesurés sont indiqués comme N/A.

Aucune valeur de référence n'est renseignée avant l'exécution effective des tests V0.


## 5. Périmètre d'évaluation

L'évaluation porte sur le backend PFE Tracker :
- Démarrage de l'application.
- Fonctionnement des API.
- Gestion des erreurs.
- Comportement lors de scénarios de défaillance.
- Retour à un fonctionnement normal, si applicable.

## 6. Limites

Les résultats seront établis à partir de mesures réellement
exécutées. Aucune valeur ne sera supposée ou inventée.

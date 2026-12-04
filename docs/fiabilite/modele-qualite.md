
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

### 3.1 Maturité (Maturity)

Évaluer la capacité du backend à fonctionner correctement
dans des conditions normales d'utilisation.

### 3.2 Disponibilité (Availability)

Évaluer la capacité du backend à être accessible
lorsqu'un utilisateur souhaite l'utiliser.

### 3.3 Tolérance aux fautes (Fault Tolerance)

Évaluer la capacité du backend à gérer les erreurs
sans provoquer un dysfonctionnement général.

### 3.4 Récupérabilité (Recoverability)

Évaluer, si le périmètre technique le permet, la capacité
du backend à retrouver un fonctionnement normal après
une défaillance.

## 4. Indicateurs envisagés

Les indicateurs opérationnels seront définis dans
le document plan-mesures.md.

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

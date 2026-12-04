
# Plan de mesures — Fiabilité

## 1. Objectif

Ce document définit le plan de mesure de la fiabilité du
PFE Tracker Backend dans le cadre de l'étape MEASURE de
la démarche DMAIC.

Il précise les indicateurs retenus, leurs méthodes de
calcul, les outils nécessaires et les preuves à conserver.

L'objectif est d'établir une situation initiale (V0)
mesurable, puis de pouvoir comparer les résultats avec
une version améliorée (V1).

## 2. Référentiel et périmètre

Le plan s'appuie sur la caractéristique Fiabilité
(Reliability) du modèle de qualité ISO/IEC 25010:2023.

Les sous-caractéristiques étudiées sont :

- Maturité (Maturity).
- Disponibilité (Availability).
- Tolérance aux fautes (Fault Tolerance).
- Récupérabilité (Recoverability), si elle est
  techniquement mesurable.

Les indicateurs présentés ci-dessous sont des indicateurs
opérationnels définis pour notre projet. Ils ne sont pas
présentés comme des métriques imposées par la norme.

Le périmètre concerne le backend PFE Tracker :
- Démarrage de l'application.
- Exécution des scénarios API.
- Gestion des erreurs.
- Maintien du fonctionnement après une erreur.
- Récupération après une défaillance, si applicable.

Les tests portant spécifiquement sur la sécurité sont
traités dans le livrable de sécurité.

## 3. Environnement de mesure

Les mesures doivent être réalisées dans un environnement
documenté et aussi stable que possible.

Les informations suivantes doivent être enregistrées :

- Version de Node.js.
- Version de MongoDB.
- Version des dépendances.
- Configuration utilisée pour les tests.
- Version du code (branche et commit).
- Date et heure de la campagne.
- Jeux de données et préconditions des scénarios.

Les versions et configurations utilisées en V0 et V1
doivent être conservées afin de permettre une comparaison
équitable.

## 4. Indicateurs de fiabilité

### 4.1 Maturité (Maturity)

#### REL-MAT-01 — Taux de réussite des scénarios API

**Objectif :** mesurer la capacité du backend à exécuter
correctement les scénarios fonctionnels prévus.

**Méthode :**
- Définir une liste de scénarios API valides.
- Exécuter chaque scénario dans les mêmes conditions.
- Vérifier les résultats attendus.
- Compter les scénarios réussis et échoués.

**Formule :**

Taux de réussite (%) =
(Nombre de scénarios réussis / Nombre total de scénarios exécutés)
× 100

**Preuves :** résultats des tests, journal d'exécution
et liste des scénarios.

#### REL-MAT-02 — Taux de démarrage réussi

**Objectif :** évaluer la capacité de l'application à
démarrer correctement dans l'environnement de test.

**Méthode :**
- Réaliser plusieurs tentatives de démarrage.
- Vérifier que le serveur démarre sans erreur bloquante.
- Vérifier que le service répond à une requête de contrôle.

**Formule :**

Taux de démarrage réussi (%) =
(Nombre de démarrages réussis / Nombre total de tentatives)
× 100

**Preuves :** journaux de démarrage et résultats des
vérifications du service.

### 4.2 Disponibilité (Availability)

#### REL-AV-01 — Taux de disponibilité observée

**Objectif :** mesurer la proportion des vérifications
pendant lesquelles le backend est accessible.

**Méthode :**
- Définir une période d'observation.
- Effectuer des vérifications régulières du service.
- Enregistrer les réponses réussies et les échecs.
- Utiliser un endpoint de santé existant, s'il est disponible.

**Formule :**

Disponibilité observée (%) =
(Nombre de vérifications réussies / Nombre total de vérifications)
× 100

**Preuves :** résultats des vérifications horodatées
et journaux d'exécution.

**Limite :** cet indicateur représente une disponibilité
observée dans l'environnement de test. Il ne constitue
pas une mesure de disponibilité en production.

### 4.3 Tolérance aux fautes (Fault Tolerance)

#### REL-TF-01 — Taux de gestion correcte des erreurs

**Objectif :** vérifier que le backend gère correctement
les situations d'erreur sans provoquer de panne générale.

**Méthode :**
- Préparer des scénarios d'erreur contrôlés.
- Envoyer des requêtes invalides ou provoquer des erreurs
  fonctionnelles reproductibles.
- Vérifier que le backend renvoie le résultat attendu.
- Vérifier que le serveur reste opérationnel après l'erreur.

**Formule :**

Taux de gestion correcte (%) =
(Nombre de scénarios d'erreur gérés correctement /
Nombre total de scénarios d'erreur exécutés)
× 100

**Preuves :** résultats des tests négatifs, codes HTTP
attendus et journaux d'exécution.

### 4.4 Récupérabilité (Recoverability)

#### REL-RC-01 — Temps de récupération après défaillance

**Objectif :** mesurer le temps nécessaire pour retrouver
un fonctionnement normal après une défaillance contrôlée.

**Méthode :**
- Identifier une défaillance reproductible.
- Définir le mécanisme de récupération disponible.
- Déclencher la défaillance dans l'environnement de test.
- Mesurer le temps entre le début de la récupération
  et le retour à un fonctionnement normal.
- Vérifier le fonctionnement du service après récupération.

**Formule :**

Temps de récupération =
Heure du retour au fonctionnement normal -
Heure de début de la récupération

**Unité :** secondes.

**Preuves :** chronologie de l'expérience, journaux
et résultats des vérifications après récupération.

**Condition :** cet indicateur sera mesuré uniquement
si le système dispose d'un mécanisme de récupération
testable. Sinon, il sera déclaré non mesurable dans
l'environnement actuel, avec justification.

## 5. Synthèse des indicateurs

| ID | Sous-caractéristique | Indicateur | Unité |
|---|---|---|---|
| REL-MAT-01 | Maturité | Réussite des scénarios API | % |
| REL-MAT-02 | Maturité | Démarrages réussis | % |
| REL-AV-01 | Disponibilité | Disponibilité observée | % |
| REL-TF-01 | Tolérance aux fautes | Gestion correcte des erreurs | % |
| REL-RC-01 | Récupérabilité | Temps de récupération | secondes |

## 6. Outils de mesure

Les outils envisagés sont :

- Node.js Test Runner : exécution des tests.
- Supertest : tests des API HTTP.
- MongoDB : préparation et vérification des données
  nécessaires aux scénarios.
- Logs de l'application : observation des événements
  et des erreurs.
- Git : identification de la version testée et traçabilité.
- Rapports de tests : conservation des résultats.

Les commandes exactes seront adaptées aux scripts et
dépendances réellement présents dans le projet.

## 7. Protocole de mesure V0

La campagne V0 doit être réalisée sur la version de
référence du projet, avant toute correction destinée
à améliorer les résultats.

Étapes :

1. Identifier et vérifier la version de référence.
2. Préparer l'environnement de test.
3. Vérifier les préconditions et les données.
4. Exécuter les scénarios de démarrage.
5. Exécuter les scénarios API normaux.
6. Exécuter les scénarios de gestion des erreurs.
7. Réaliser les observations de disponibilité,
   si l'environnement le permet.
8. Tester la récupération, si elle est applicable.
9. Archiver les résultats et les preuves.
10. Documenter les indicateurs non mesurables et leurs
    raisons.

Aucune correction du backend ne doit être effectuée
avant la fin de la campagne V0.

## 8. Protocole de mesure V1

Après les améliorations, les mêmes scénarios doivent
être exécutés dans des conditions comparables.

Les outils, paramètres, données de test et méthodes
de calcul doivent rester identiques autant que possible.

Les résultats V1 seront comparés aux résultats V0
afin d'évaluer les évolutions de la fiabilité.

## 9. Organisation des preuves

Les résultats des campagnes seront conservés dans :

- `docs/mesures/v0/`
- `docs/mesures/v1/`

Les preuves peuvent comprendre :

- Rapports de tests.
- Journaux d'exécution.
- Résultats des vérifications API.
- Résultats des scénarios d'erreur.
- Informations sur l'environnement.
- Tableaux de synthèse des indicateurs.

Chaque preuve doit permettre d'identifier la version
du code, la date de mesure et le scénario exécuté.

## 10. Limites et précautions

- Ne pas inventer de résultats.
- Ne pas confondre une mesure en environnement de test
  avec une mesure en production.
- Ne pas déclarer un indicateur mesuré si le scénario
  correspondant n'a pas été exécuté.
- Justifier les indicateurs non applicables.
- Conserver les mêmes conditions de mesure entre V0 et V1.
- Éviter les doublons avec les indicateurs de sécurité
  et les indicateurs d'industrialisation.

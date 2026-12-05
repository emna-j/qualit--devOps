# Plan de tests — Fiabilité et qualité en utilisation

**Responsable :** Oumayma Jouini  
**Projet :** PFE Tracker Backend  
**Méthode :** DMAIC — MEASURE  
**Référence V0 :** tag `v0-baseline`, commit `df92883b4dcda14fa0e98e04ef31ef2eedebcd87`

## 1. Objectif

Définir les vérifications nécessaires pour mesurer la fiabilité de l'API et les indicateurs automatisables de qualité en utilisation.

Les mesures V0 et V1 doivent être distinguées. Les résultats sont accompagnés de leur commande, date, version des outils et preuve brute.

## 2. Règles générales

- Ne jamais modifier le tag `v0-baseline`.
- Effectuer les mesures de référence sur un checkout propre de V0.
- Ne jamais appliquer de correction directement au baseline.
- Pour les mesures dynamiques nécessitant le démarrage, utiliser uniquement le patch de mesure prévu, après avoir mesuré le démarrage sans patch.
- Utiliser une base MongoDB dédiée aux tests.
- Ne jamais archiver de mot de passe, jeton ou donnée personnelle.
- Distinguer les mesures V0, les mesures de la branche de travail et les futures mesures V1.
- Une mesure non réalisée doit être indiquée « à mesurer », « non mesurable » ou « N/A », avec justification.

## 3. Plan des mesures de fiabilité

| ID | Indicateur | Vérification prévue | Résultat attendu / seuil |
|---|---|---|---|
| M1 / REL-MAT-02 | Démarrage Linux | Effectuer au moins 10 tentatives sans patch ; relever chaque résultat | V0 : échec constaté ; V1 : 100 % |
| M2 / REL-MAT-01 | Scénarios API valides | Exécuter les scénarios valides, y compris créer, redémarrer et relire des données | V1 : 100 % |
| M3 / REL-TF-01 | Gestion des erreurs fonctionnelles | Tester entrées invalides, identifiants inexistants ou mal formés et JSON incorrect ; vérifier que l'API répond encore | V1 : 100 %, aucune erreur HTTP 500 évitable |
| M4 / REL-AV-01 | Disponibilité | Vérifier l'existence d'un endpoint de santé et d'un environnement permettant les sondes | V0 : non mesurable, absence de `/health` |
| M5 / REL-RC-01 | Récupérabilité | Vérifier l'existence d'un mécanisme automatique de reprise et mesurer son délai si applicable | V0 : N/A, aucun mécanisme automatique |
| M6 / REL-SQ-01 | Fiabilité statique | Relever le nombre de bugs et la note de fiabilité SonarQube | V0 : valeur issue du rapport Sonar authentique |
| M7 / PERF-1 | Performance | Exécuter le même script k6 sur les cinq endpoints en V0 et V1 | V1 : p95 ≤ 120 % de V0 ; indicateur non bloquant |

### 3.1 Conditions particulières

**M1 — Démarrage Linux**

Le démarrage doit être testé sans patch. L'erreur liée à la casse de l'import `Sprint.js` doit être conservée comme résultat V0. Ne pas corriger le produit pendant la mesure.

**M2 et M3 — Tests fonctionnels**

Après la mesure du démarrage, utiliser l'environnement de mesure prévu avec le patch séparé si nécessaire. Les tests doivent couvrir les réponses HTTP attendues et la persistance des données.

Les erreurs d'authentification JWT sont exclues de REL-TF-01 : elles relèvent de SEC-A1.

**M4 et M5 — Indicateurs conditionnels**

Ne pas fabriquer de mesure de disponibilité en l'absence de `/health`. Ne pas calculer de temps de récupération si aucun mécanisme automatique de reprise n'existe.

**M6 — SonarQube**

Archiver le rapport JSON original et relever les valeurs réellement produites. En l'absence du fichier de preuve, conserver le statut « à vérifier ».

**M7 — Performance**

La comparaison officielle V0/V1 doit employer le même script, les mêmes endpoints, les mêmes paramètres et un environnement comparable. Les anciennes mesures séquentielles et les mesures k6 de la branche de travail restent des campagnes distinctes.

## 4. Plan des mesures de qualité en utilisation

| ID | Indicateur | Vérification prévue | Seuil V1 |
|---|---|---|---|
| M8 / UTI-1, UTI-2, UTI-4 | Scénarios automatisables | Exécuter SC-01 à SC-07 lorsque les préconditions techniques sont réunies ; relever résultats, requêtes et durées | UTI-1 ≥ 90 %, UTI-2 ≤ V0, UTI-4 = 0 |
| M9 / UTI-3, UTI-5 | Sessions réelles et SUS | Organiser des sessions sur l'environnement de test final avec les trois profils ; administrer le SUS après les tâches | SUS ≥ 68 ; au moins 5 participants et 3 profils |

### 4.1 Limites d'interprétation

Les tests automatisés d'API ne représentent pas une mesure de l'expérience réelle d'un utilisateur.

Les durées et nombres de requêtes automatisés doivent être présentés comme des mesures techniques, et non comme des temps d'exécution de tâches par des participants.

Les données simulées SUS ne constituent pas des résultats utilisateurs. Les valeurs réelles seront renseignées uniquement après les sessions effectives.

Pour V0, si les sessions réelles ne sont pas réalisées conformément au contrat, inscrire « à mesurer » et justifier cette décision.

## 5. Organisation des preuves

Les preuves doivent être archivées dans les emplacements suivants :

- `docs/mesures/v0/` : résultats de référence V0.
- `docs/mesures/v1/` : résultats de la version finale.
- `docs/mesures/` : rapports consolidés et comparatifs.

Chaque preuve doit préciser :

- l'identifiant de l'indicateur ;
- la version mesurée (V0 ou V1) ;
- la date et l'environnement ;
- la commande et la version de l'outil ;
- le résultat obtenu ;
- le chemin du fichier brut ;
- les limites éventuelles de la mesure.

## 6. Critère de clôture

Le plan est considéré comme exécuté lorsque chaque indicateur dispose d'une valeur vérifiée ou d'un statut justifié (« non mesurable », « N/A », « à mesurer »), avec une preuve ou une justification archivée.

Aucune valeur ne doit être inventée ou déduite d'une campagne portant sur une autre version du produit.

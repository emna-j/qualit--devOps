# Bilan Measure — PFE Tracker Backend (V0)

## 1. Objectif

Établir un état initial de la qualité du PFE Tracker Backend
afin de disposer d'une référence mesurable pour les étapes
suivantes de la démarche DMAIC.

Les mesures portent sur les perceptions des utilisateurs,
la performance des API, la fiabilité et l'état initial
de l'infrastructure de tests.

## 2. Questionnaire utilisateurs

Le questionnaire a recueilli 6 réponses :
- 3 développeurs ;
- 1 étudiant en PFE ;
- 1 encadrant universitaire ;
- 1 encadrant en entreprise.

Les difficultés les plus citées sont :
- Messages d'erreur peu clairs : 6 réponses ;
- Documentation insuffisante : 5 réponses ;
- Perte de données : 5 réponses ;
- Lenteur : 4 réponses ;
- Accès refusé sans explication : 4 réponses ;
- Indisponibilité ou panne : 4 réponses.

Ces résultats sont exploratoires et déclaratifs.
Ils ne constituent pas des mesures directes du backend.

## 3. Performance des API

### 3.1 Méthodologie

- Version testée : baseline V0.
- 5 endpoints.
- 30 requêtes mesurées par endpoint.
- 2 requêtes d'échauffement non comptabilisées.
- Mesures locales et séquentielles depuis PowerShell.
- Comptes de test temporaires dans une base MongoDB isolée.

### 3.2 Résultats

| Endpoint | Requêtes | Moyenne (ms) | Médiane (ms) | P95 (ms) | Erreurs |
|---|---:|---:|---:|---:|---:|
| Accueil | 30 | 54,80 | 55,06 | 74,98 | 0 |
| Meetings étudiant | 30 | 65,55 | 69,13 | 81,80 | 0 |
| Tasks étudiant | 30 | 65,06 | 66,96 | 86,71 | 0 |
| Dashboard entreprise | 30 | 68,78 | 70,59 | 98,15 | 0 |
| Projets superviseur | 30 | 64,69 | 64,26 | 90,33 | 0 |

Total : 150 requêtes, 150 réponses HTTP conformes,
soit 0 % d'erreurs HTTP observées durant cette campagne.

La moyenne arithmétique des cinq moyennes est de 63,78 ms.
Le P95 le plus élevé est de 98,15 ms.

Le dashboard entreprise présente la moyenne et le P95
les plus élevés parmi les endpoints mesurés.

Ces mesures ne représentent pas un test de charge concurrente.

## 4. Fiabilité et authentification

Les vérifications réalisées ont notamment couvert :
- Inscription d'un étudiant et d'un superviseur ;
- Connexion avec identifiants valides ;
- Refus d'une connexion avec un mot de passe incorrect ;
- Accès aux endpoints protégés avec un JWT valide ;
- Refus d'accès sans JWT ;
- Détection d'une inscription en doublon ;
- Redémarrage du backend ;
- Vérification de la reconnexion d'un compte après redémarrage.

### Anomalies et observations

- Un JWT malformé provoque une réponse HTTP 500.
  Une réponse HTTP 401 serait attendue pour une authentification invalide.
- Le dashboard étudiant retourne HTTP 404 lorsqu'aucun projet
  n'est associé au compte de test. Ce résultat est cohérent
  avec la logique métier observée.
- La reconnexion du compte de test après redémarrage a réussi.
  Cette observation ne constitue pas un test exhaustif de persistance.
- Le redémarrage local a été observé en environ 2,09 secondes
  lors d'un seul essai. Cette valeur n'est pas un MTTR formel.

## 5. Couverture des tests V0

Le diagnostic de la baseline a montré :
- Aucun fichier de test automatisé suivi par Git ;
- Aucun framework de test déclaré ;
- Aucun outil de couverture déclaré ;
- Aucune configuration de couverture ;
- Script npm test encore sous forme de placeholder.

**Conclusion : couverture V0 non mesurable.**

L'absence d'infrastructure de tests ne signifie pas
que la couverture est égale à 0 %.

## 6. Synthèse des constats

| Domaine | Constat initial | Besoin identifié |
|---|---|---|
| Performance | Réponses observées entre 54,80 et 68,78 ms en moyenne | Compléter par des tests sous charge |
| Authentification | JWT malformé traité en erreur 500 | Gestion cohérente des erreurs d'authentification |
| Persistance | Reconnexion après redémarrage réussie pour un compte | Tester plusieurs scénarios de persistance |
| Qualité en utilisation | Messages d'erreur et documentation souvent signalés | Améliorer les retours et la documentation |
| Tests | Aucun dispositif de tests automatisés dans la V0 | Mettre en place des tests unitaires et d'intégration |
| Couverture | Non mesurable | Instrumenter les tests dans la version améliorée |

## 7. Limites des mesures

- Échantillon du questionnaire limité à 6 personnes.
- Mesures de performance réalisées sur un environnement local.
- Absence de charge concurrente dans la campagne PowerShell.
- Nombre limité de scénarios de persistance.
- Un seul essai de redémarrage pour la mesure de 2,09 secondes.
- Couverture non mesurable sur la version initiale.
- Les résultats ne permettent pas de conclure sur la disponibilité
  à long terme ou le comportement en production.

## 8. Conclusion

La phase Measure a permis d'établir une première référence
de la qualité du PFE Tracker Backend.

Les campagnes réalisées fournissent des observations sur
les temps de réponse, les comportements d'authentification,
le redémarrage et les attentes des utilisateurs.

Plusieurs points méritent une investigation complémentaire,
notamment le traitement des JWT invalides, la persistance,
la documentation et l'absence de tests automatisés.

Ces constats serviront de base à la phase Analyze,
puis à la définition des actions d'amélioration.

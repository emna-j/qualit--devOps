# Bilan de l'Ã©tape MEASURE â€” Oumayma Jouini

**Projet :** PFE Tracker Backend  
**MÃ©thodologie :** DMAIC â€” Ã©tape MEASURE  
**PÃ©rimÃ¨tre :** Tests et qualitÃ© en utilisation  
**Date de consolidation :** 05/12/2026

---

## 1. Objectif et pÃ©rimÃ¨tre

Cette Ã©tape vise Ã  Ã©tablir un Ã©tat mesurÃ© et traÃ§able de la qualitÃ© du PFE Tracker Backend.

Le pÃ©rimÃ¨tre traitÃ© comprend :
- L'analyse des besoins et perceptions des utilisateurs.
- La qualitÃ© en utilisation.
- Les tests automatisÃ©s et la couverture.
- La fiabilitÃ© des API.
- Les mesures de performance.
- La constitution des preuves nÃ©cessaires Ã  l'Ã©tape ANALYZE.

Les rÃ©sultats sont prÃ©sentÃ©s en distinguant la baseline V0 et la branche de travail.

## 2. Questionnaire exploratoire et qualitÃ© en utilisation

Un questionnaire exploratoire a Ã©tÃ© renseignÃ© par six rÃ©pondants :
- 3 dÃ©veloppeurs.
- 1 Ã©tudiant en PFE.
- 1 encadrant universitaire.
- 1 encadrant en entreprise.

### 2.1 FrÃ©quence d'utilisation envisagÃ©e

- 4 rÃ©pondants sur 6 envisagent une utilisation quotidienne.
- 2 rÃ©pondants sur 6 envisagent une utilisation hebdomadaire.

### 2.2 DifficultÃ©s signalÃ©es

| DifficultÃ© | Nombre de rÃ©ponses |
|---|---:|
| Messages d'erreur peu clairs | 6 |
| Documentation insuffisante | 5 |
| Perte de donnÃ©es | 5 |
| Lenteur | 4 |
| Refus d'accÃ¨s inexpliquÃ©s | 4 |
| IndisponibilitÃ© ou dÃ©faillance du service | 4 |
| Absence de notifications | 3 |

### 2.3 CritÃ¨res d'importance

| CritÃ¨re | Moyenne / 5 |
|---|---:|
| Absence d'erreurs et de plantages | 3,00 |
| DisponibilitÃ© | 3,00 |
| SÃ©curitÃ© des donnÃ©es | 2,83 |
| ClartÃ© des messages d'erreur | 2,83 |
| FacilitÃ© de prise en main | 2,67 |
| Documentation | 2,50 |
| RapiditÃ© | 2,17 |

### 2.4 InterprÃ©tation et limites

Ces rÃ©sultats constituent une exploration des besoins et perceptions des rÃ©pondants. L'Ã©chantillon est limitÃ© Ã  six personnes et ne constitue pas une mesure directe de l'expÃ©rience rÃ©elle sur la version Ã©valuÃ©e.

Ce questionnaire n'est pas le SUS et ne doit pas Ãªtre transformÃ© en score SUS.

**Preuves :**
- `docs/questionnaire/analyse.md`
- `docs/qualite-utilisation/protocole.md`

## 3. Mesures de fiabilitÃ© â€” Baseline V0

La baseline correspond au tag `v0-baseline`, commit :

`df92883b4dcda14fa0e98e04ef31ef2eedebcd87`

Les contrÃ´les initiaux ont notamment permis de vÃ©rifier :
- La disponibilitÃ© de la route racine.
- L'accÃ¨s Ã  la documentation Swagger.
- Le refus des accÃ¨s protÃ©gÃ©s sans jeton.
- Le fonctionnement de l'authentification.
- La persistance limitÃ©e d'un compte aprÃ¨s redÃ©marrage.

### 3.1 RÃ©sultats d'authentification

- Inscription valide : HTTP 201.
- Identifiants incorrects : HTTP 401.
- Connexion valide : HTTP 200.
- Inscription dupliquÃ©e : HTTP 409.
- AccÃ¨s protÃ©gÃ© sans jeton : HTTP 401.
- Jeton malformÃ© : HTTP 500 observÃ©.
- RedÃ©marrage du backend : rÃ©alisÃ©.
- Connexion aprÃ¨s redÃ©marrage : rÃ©ussie.

Le tableau de bord Ã©tudiant renvoie HTTP 404 lorsqu'aucun projet n'est associÃ© au compte de test. Ce rÃ©sultat correspond au comportement observÃ© dans ce scÃ©nario et ne doit pas Ãªtre prÃ©sentÃ© automatiquement comme une anomalie.

Le jeton malformÃ© retournant HTTP 500 constitue une anomalie candidate Ã  analyser.

### 3.2 RÃ©sultat du contrÃ´le initial

Le rapport initial indique :
- 16 contrÃ´les PASS.
- 0 contrÃ´le FAIL.
- 5 informations complÃ©mentaires.

Ces rÃ©sultats correspondent aux contrÃ´les consignÃ©s dans le rapport, pas Ã  une certification globale de fiabilitÃ©.

**Preuves :**
- `docs/mesures/v0/bilan-auth-fiabilite-v0.txt`
- `docs/mesures/v0/bilan-v0-initial.txt`

## 4. FiabilitÃ© API â€” Branche de travail

La campagne Newman comprend cinq requÃªtes et cinq assertions :
- RequÃªtes : 5.
- Assertions rÃ©ussies : 5.
- Assertions Ã©chouÃ©es : 0.
- DurÃ©e moyenne rapportÃ©e : 18,2 ms.
- DurÃ©e minimale : 9 ms.
- DurÃ©e maximale : 26 ms.

Les scÃ©narios vÃ©rifient :
- L'absence de JWT.
- Un JWT malformÃ©.
- Un JWT Ã©tudiant valide.
- Le tableau de bord entreprise.
- Les projets du superviseur.

Attention : l'assertion du scÃ©nario JWT malformÃ© valide le code HTTP 500 observÃ©. Le fait que Newman indique une assertion rÃ©ussie ne signifie pas que ce comportement est conforme Ã  la rÃ©ponse fonctionnelle souhaitÃ©e.

L'anomalie du JWT malformÃ© reste donc Ã  examiner pendant ANALYZE.

**Preuves :**
- `docs/mesures/branche-travail/fiabilite/newman/collection-newman.json`
- `docs/mesures/branche-travail/fiabilite/newman/rapport-execution-newman.json`

## 5. Mesures de performance â€” Baseline V0

Campagne locale sÃ©quentielle : 30 requÃªtes mesurÃ©es par endpoint, soit 150 requÃªtes.

| Endpoint | Moyenne | MÃ©diane | P95 | Min | Max |
|---|---:|---:|---:|---:|---:|
| GET / | 54,80 ms | 55,06 ms | 74,98 ms | 26,51 ms | 76,29 ms |
| GET /meetings | 65,55 ms | 69,13 ms | 81,80 ms | 41,50 ms | 83,60 ms |
| GET /tasks | 65,06 ms | 66,96 ms | 86,71 ms | 38,87 ms | 89,35 ms |
| GET /api/dashboard | 68,78 ms | 70,59 ms | 98,15 ms | 44,09 ms | 106,06 ms |
| GET /api/project/supervisor/all | 64,69 ms | 64,26 ms | 90,33 ms | 37,79 ms | 124,06 ms |

Moyenne arithmÃ©tique des cinq moyennes : 63,78 ms.

RÃ©sultat HTTP : 150 rÃ©ponses conformes au statut attendu sur cette campagne locale.

Le dashboard entreprise prÃ©sente la moyenne et le P95 les plus Ã©levÃ©s parmi les cinq endpoints testÃ©s.

Ces mesures sont locales et sÃ©quentielles. Elles ne reprÃ©sentent pas une charge concurrente importante ni un SLA de production.

**Preuve :**
- `docs/mesures/v0/mesures-api-v0-20261205-150959.txt`

## 6. Performance â€” Branche de travail

Une campagne k6 a Ã©tÃ© exÃ©cutÃ©e avec cinq utilisateurs virtuels pendant une minute.

RÃ©sultats consignÃ©s :
- RequÃªtes HTTP totales rapportÃ©es par k6 : 1 376.
- Points de mesure `http_req_duration` : 1 375.
- Moyenne : 18,41 ms.
- MÃ©diane (p50) : 15,94 ms.
- p95 : 43,64 ms.
- Minimum rapportÃ© : 0,00 ms.
- Maximum : 75,19 ms.
- RÃ©ponses HTTP 200 observÃ©es : 1 375.
- Ã‰checs HTTP mesurÃ©s : 0 %.

Le nombre de requÃªtes totales et le nombre de points de mesure de durÃ©e diffÃ¨rent dans le rapport. Ils sont conservÃ©s tels qu'ils ont Ã©tÃ© observÃ©s.

La valeur minimale de 0,00 ms peut rÃ©sulter de l'arrondi ou de la prÃ©cision de mesure ; elle ne signifie pas que le serveur a rÃ©ellement rÃ©pondu instantanÃ©ment.

Cette campagne reste un test local de portÃ©e limitÃ©e. Elle ne dÃ©montre pas la capacitÃ© de production du systÃ¨me.

**Preuve :**
- `docs/mesures/branche-travail/performance/k6-resultats.json`

## 7. Tests automatisÃ©s et couverture

### 7.1 Baseline V0

La baseline ne dÃ©clare pas de framework de test automatisÃ© ni de configuration de couverture.

Le diagnostic conclut :

**Couverture V0 non mesurable : aucun test automatisÃ© ni runner dÃ©clarÃ©.**

Cette situation ne signifie pas que la couverture est Ã©gale Ã  0 %. Elle signifie qu'aucune mesure valide n'a pu Ãªtre obtenue avec l'environnement de test de la baseline.

**Preuve :**
- `docs/mesures/v0/diagnostic-couverture-v0.txt`

### 7.2 Branche de travail

RÃ©sultats des tests :
- Suites Jest : 10.
- Tests exÃ©cutÃ©s : 107.
- Tests rÃ©ussis : 107.
- Tests Ã©chouÃ©s : 0.

Couverture mesurÃ©e :

| Indicateur | Couverture |
|---|---:|
| Statements | 41,14 % |
| Branches | 97,87 % |
| Functions | 40,90 % |
| Lines | 41,14 % |

**Limite de pÃ©rimÃ¨tre :** la couverture concerne uniquement `utils/**/*.js` et `validations/**/*.js`. Elle ne reprÃ©sente pas la couverture de l'ensemble du backend.

**Preuves :**
- `docs/mesures/branche-travail/tests/bilan-couverture.md`

## 8. UtilisabilitÃ© â€” SUS

Le questionnaire SUS de dix affirmations et les fichiers de collecte ont Ã©tÃ© prÃ©parÃ©s.

Ã€ la date de consolidation :
- Questionnaire prÃ©parÃ©.
- Simulation de 20 profils exÃ©cutÃ©e pour valider le traitement des rÃ©ponses.
- Fiche de collecte des tÃ¢ches prÃ©parÃ©e.
- RÃ©ponses SUS rÃ©elles : non collectÃ©es ; les rÃ©sultats disponibles sont simulÃ©s.
- Score SUS rÃ©el : non calculÃ©. Moyenne de simulation : 51,88/100, sans valeur de mesure utilisateur.

Le SUS ne sera rÃ©alisÃ© qu'aprÃ¨s utilisation rÃ©elle de l'interface par les participants. Des tests effectuÃ©s uniquement via Postman ne permettent pas de conclure sur l'utilisabilitÃ© de l'interface.

Aucun score SUS ne doit Ãªtre inventÃ© ou dÃ©duit du questionnaire exploratoire.

**Preuves :**
- `docs/mesures/protocoles/qualite-utilisation/sus/sus-analyse.md`
- `docs/mesures/protocoles/qualite-utilisation/sus/sus-simulation-resultats.csv`
- `docs/mesures/protocoles/qualite-utilisation/sus/collecte-taches.csv`

## 9. SynthÃ¨se des anomalies et points Ã  analyser

| ID | Observation | Suite proposÃ©e |
|---|---|---|
| A-01 | JWT malformÃ© : HTTP 500 observÃ© | Examiner la gestion des erreurs d'authentification |
| A-02 | Couverture V0 non mesurable | Conserver cette limite comme rÃ©fÃ©rence historique |
| A-03 | Couverture branche limitÃ©e Ã  utils et validations | Ã‰tudier les zones applicatives non couvertes |
| A-04 | Dashboard entreprise : moyenne et P95 les plus Ã©levÃ©s dans la campagne V0 | Examiner les opÃ©rations et requÃªtes associÃ©es |
| A-05 | DifficultÃ©s d'utilisation signalÃ©es dans le questionnaire exploratoire | Prioriser les messages d'erreur et la documentation |
| A-06 | SUS non collectÃ© | RÃ©aliser la collecte si une interface fonctionnelle est disponible |

Ces Ã©lÃ©ments sont des observations Ã  analyser. Ils ne constituent pas tous des dÃ©fauts confirmÃ©s.

## 10. Limites gÃ©nÃ©rales

- Les campagnes ont Ã©tÃ© rÃ©alisÃ©es dans un environnement local.
- Les Ã©chantillons sont limitÃ©s.
- Les rÃ©sultats ne constituent pas des garanties de performance en production.
- Les conditions V0 et branche de travail ne sont pas identiques.
- La couverture ne concerne qu'une partie du backend.
- Le questionnaire exploratoire repose sur six rÃ©pondants.
- Le SUS n'a pas encore Ã©tÃ© collectÃ©.
- Les mÃ©triques DORA globales relÃ¨vent de la consolidation de l'Ã©quipe et ne sont pas dÃ©duites des seules mesures API.

## 11. Conclusion de MEASURE

Les mesures disponibles fournissent une premiÃ¨re rÃ©fÃ©rence quantitative et qualitative pour le PFE Tracker Backend.

Les Ã©lÃ©ments les plus importants Ã  approfondir pendant ANALYZE sont :
1. Le traitement des JWT malformÃ©s.
2. La couverture limitÃ©e du code applicatif.
3. Les performances des endpoints prÃ©sentant les valeurs les plus Ã©levÃ©es.
4. Les difficultÃ©s dÃ©clarÃ©es concernant les messages d'erreur et la documentation.
5. Les limites de l'Ã©valuation de l'utilisabilitÃ© en l'absence de collecte SUS.

Les rÃ©sultats doivent Ãªtre interprÃ©tÃ©s dans le pÃ©rimÃ¨tre exact des campagnes rÃ©alisÃ©es. Les preuves brutes et les rapports dÃ©taillÃ©s restent conservÃ©s dans les rÃ©pertoires rÃ©fÃ©rencÃ©s.

**Statut : mesures techniques consolidÃ©es ; collecte SUS et Ã©ventuels complÃ©ments d'Ã©valuation utilisateur restant conditionnels Ã  la disponibilitÃ© d'une interface fonctionnelle.**

<!-- SUS-TECH-VALIDATION-20261205 -->
## Validation technique du calcul SUS

La formule de calcul du System Usability Scale (SUS) a Ã©tÃ© vÃ©rifiÃ©e avec cinq cas de test :

| Cas de test | Score attendu | RÃ©sultat |
|---|---:|---|
| Toutes les rÃ©ponses Ã  1 | 50 | RÃ©ussi |
| Toutes les rÃ©ponses Ã  3 | 50 | RÃ©ussi |
| Toutes les rÃ©ponses Ã  5 | 50 | RÃ©ussi |
| Alternance 1, 5 | 0 | RÃ©ussi |
| Alternance 5, 1 | 100 | RÃ©ussi |

Les cinq tests de calcul sont rÃ©ussis. Le script a Ã©galement gÃ©nÃ©rÃ© 20 rÃ©ponses synthÃ©tiques pour vÃ©rifier le traitement des donnÃ©es et la production du rapport. La moyenne de la simulation complÃ©mentaire (51,88/100) est uniquement un rÃ©sultat simulÃ© : elle ne constitue pas une mesure de la satisfaction des utilisateurs.

**Ã‰tat de la mesure rÃ©elle :** le protocole SUS est prÃ©parÃ©, mais les rÃ©ponses rÃ©elles au questionnaire SUS Ã  10 items restent Ã  collecter. Les retours d'expÃ©rience recueillis dans le questionnaire initial ne doivent pas Ãªtre assimilÃ©s Ã  un score SUS.

Fichiers associÃ©s :
- `docs/mesures/protocoles/qualite-utilisation/sus/simuler_analyser_sus.py`
- `docs/mesures/protocoles/qualite-utilisation/sus/sus-analyse.md`
- `docs/mesures/protocoles/qualite-utilisation/sus/sus-simulation-resultats.csv`
- `docs/mesures/protocoles/qualite-utilisation/sus/sus-simulation-rapport.md`
- `docs/mesures/protocoles/qualite-utilisation/sus/bilan-simulation-sus.md`

<!-- FIN SUS-TECH-VALIDATION-20261205 -->

## Contribution DORA â€” DÃ©lai commit vers intÃ©gration

L'analyse de l'historique Git de la PR #8 porte sur trois commits de la branche
feature/oumayma-measure intÃ©grÃ©s le 4 dÃ©cembre 2026.

- DÃ©lai moyen commit â†’ fusion : 16 min 05 s.
- DÃ©lai mÃ©dian commit â†’ fusion : 13 min 11 s.
- Nombre de commits Ã©tudiÃ©s : 3.

Il s'agit d'un indicateur proxy et non du Lead Time for Changes DORA rÃ©el,
car aucun horodatage de dÃ©ploiement en production n'a Ã©tÃ© identifiÃ©.

Rapport dÃ©taillÃ© : docs/mesures/branche-travail/dora/bilan-lead-time-proxy-20261205.md


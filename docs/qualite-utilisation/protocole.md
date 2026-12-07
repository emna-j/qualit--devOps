
# Protocole d'Ã©valuation de la qualitÃ© en utilisation â€” PFE Tracker Backend

## 1. Objectif

Ce protocole dÃ©finit la dÃ©marche utilisÃ©e pour Ã©valuer la qualitÃ© en utilisation du PFE Tracker Backend dans le cadre de l'Ã©tape MEASURE de DMAIC.

L'Ã©valuation vise Ã  observer la capacitÃ© des utilisateurs Ã  rÃ©aliser les tÃ¢ches prÃ©vues, le temps nÃ©cessaire Ã  leur rÃ©alisation et leur perception de l'expÃ©rience d'utilisation.

Les rÃ©sultats permettront d'identifier les difficultÃ©s rencontrÃ©es et de proposer des pistes d'amÃ©lioration lors des Ã©tapes suivantes.

## 2. RÃ©fÃ©rentiel de qualitÃ©

L'Ã©valuation s'appuie sur le modÃ¨le de qualitÃ© en utilisation de la norme ISO/IEC 25019:2023.

Les dimensions retenues sont :

- EfficacitÃ© : capacitÃ© des utilisateurs Ã  atteindre les objectifs des tÃ¢ches.
- Efficience : ressources mobilisÃ©es pour rÃ©aliser les tÃ¢ches, notamment le temps.
- Satisfaction : perception des utilisateurs concernant leur expÃ©rience.
- Absence de risque : identification des erreurs de manipulation et des situations susceptibles d'entraÃ®ner des consÃ©quences nÃ©gatives.
- Couverture du contexte : prise en compte des diffÃ©rents profils et contextes d'utilisation.

## 3. PÃ©rimÃ¨tre de l'Ã©valuation

L'Ã©valuation concerne les fonctionnalitÃ©s accessibles aux utilisateurs du PFE Tracker Backend.

Les profils considÃ©rÃ©s sont :

- Ã‰tudiant en PFE.
- Encadrant universitaire.
- Encadrant en entreprise.

Les scÃ©narios sont sÃ©lectionnÃ©s en fonction des fonctionnalitÃ©s rÃ©ellement disponibles dans la version Ã©valuÃ©e.

Une fonctionnalitÃ© non disponible ou inaccessible dans cette version est indiquÃ©e comme non applicable (N/A). Elle n'est pas considÃ©rÃ©e comme un Ã©chec de l'utilisateur.

## 4. Participants

Les participants sont sÃ©lectionnÃ©s selon leur profil et leur capacitÃ© Ã  comprendre les tÃ¢ches proposÃ©es.

Pour chaque participant, les informations suivantes peuvent Ãªtre consignÃ©es :

- Identifiant anonyme.
- Profil utilisateur.
- ExpÃ©rience avec les outils de gestion de projets.
- FamiliaritÃ© avec les applications web.

Aucune donnÃ©e personnelle non nÃ©cessaire Ã  l'Ã©valuation ne sera collectÃ©e.

## 5. ScÃ©narios d'Ã©valuation

Les scÃ©narios sont dÃ©finis Ã  partir des fonctionnalitÃ©s identifiÃ©es dans le backend. Leur exÃ©cution dÃ©pend de la disponibilitÃ© des donnÃ©es de test, des comptes utilisateurs et des fonctionnalitÃ©s dans la version Ã©valuÃ©e.

| Identifiant | Profil | ScÃ©nario | RÃ©sultat attendu |
|---|---|---|---|
| SC-01 | Ã‰tudiant | Se connecter et consulter les informations de son projet PFE | L'Ã©tudiant accÃ¨de Ã  son projet et visualise les informations autorisÃ©es |
| SC-02 | Ã‰tudiant | Consulter les sprints et les user stories de son projet | Les sprints et les user stories associÃ©s sont affichÃ©s |
| SC-03 | Ã‰tudiant | Consulter les tÃ¢ches et l'historique d'une tÃ¢che | Les informations et l'historique disponibles sont affichÃ©s |
| SC-04 | Ã‰tudiant | Consulter son tableau de bord | Les informations de suivi de son projet sont prÃ©sentÃ©es |
| SC-05 | Encadrant en entreprise | Consulter les projets qui lui sont associÃ©s | Seuls les projets autorisÃ©s sont accessibles |
| SC-06 | Encadrant universitaire | Consulter les rapports d'un projet associÃ© | Les rapports autorisÃ©s sont accessibles |
| SC-07 | Encadrant | Consulter les validations associÃ©es Ã  une tÃ¢che | Les informations de validation disponibles sont affichÃ©es |

### VÃ©rifications complÃ©mentaires des accÃ¨s

En complÃ©ment des scÃ©narios fonctionnels, des vÃ©rifications contrÃ´lÃ©es permettent d'observer le comportement du backend face aux accÃ¨s non autorisÃ©s.

Elles peuvent notamment porter sur :
- La consultation d'un projet qui n'est pas associÃ© Ã  l'utilisateur.
- La consultation d'une tÃ¢che appartenant Ã  un autre Ã©tudiant.
- L'accÃ¨s aux fonctionnalitÃ©s rÃ©servÃ©es Ã  un autre rÃ´le.
- La consultation des informations d'une user story sans autorisation.

Ces vÃ©rifications sont rÃ©alisÃ©es dans un environnement de test, avec des donnÃ©es fictives. Aucune suppression ni modification destructive non autorisÃ©e n'est provoquÃ©e.

Un refus d'accÃ¨s est considÃ©rÃ© comme un comportement attendu lorsque l'utilisateur ne dispose pas des droits nÃ©cessaires.

Les scÃ©narios non exÃ©cutables sont indiquÃ©s comme non applicables (N/A), avec une justification. Les anomalies observÃ©es sont consignÃ©es sÃ©parÃ©ment et ne sont pas corrigÃ©es pendant la mesure de rÃ©fÃ©rence V0.



## 6. Indicateurs d'Ã©valuation

Les indicateurs permettent d'Ã©valuer objectivement la qualitÃ© en utilisation du PFE Tracker Backend selon les dimensions retenues.

### 6.1 EfficacitÃ©

L'efficacitÃ© mesure la capacitÃ© de l'utilisateur Ã  atteindre le rÃ©sultat attendu.

**Indicateur : taux de rÃ©ussite des tÃ¢ches**

Taux de rÃ©ussite (%) = (Nombre de tÃ¢ches rÃ©ussies / Nombre de tÃ¢ches tentÃ©es) Ã— 100

Une tÃ¢che est rÃ©ussie lorsque le participant atteint le rÃ©sultat attendu sans assistance directe.

Les rÃ©sultats sont Ã©galement ventilÃ©s par scÃ©nario et par profil utilisateur.

### 6.2 Efficience

L'efficience mesure les ressources nÃ©cessaires Ã  la rÃ©alisation des tÃ¢ches.

**Indicateur : durÃ©e moyenne de rÃ©alisation**

DurÃ©e moyenne (secondes) = Somme des durÃ©es des tÃ¢ches rÃ©alisÃ©es / Nombre de tÃ¢ches rÃ©alisÃ©es

La durÃ©e est mesurÃ©e entre le dÃ©but de la tÃ¢che et l'obtention du rÃ©sultat attendu.

Les tÃ¢ches non rÃ©alisÃ©es sont consignÃ©es sÃ©parÃ©ment et ne sont pas intÃ©grÃ©es Ã  la moyenne des durÃ©es rÃ©ussies.

### 6.3 Satisfaction

La satisfaction mesure la perception de l'utilisateur aprÃ¨s l'exÃ©cution des scÃ©narios.

Elle est Ã©valuÃ©e Ã  l'aide d'une Ã©chelle de Likert de 1 Ã  5 :

- 1 : TrÃ¨s insatisfait.
- 2 : Insatisfait.
- 3 : Neutre.
- 4 : Satisfait.
- 5 : TrÃ¨s satisfait.

Les questions portent notamment sur la facilitÃ© d'utilisation, la clartÃ© des informations, la comprÃ©hension des messages et la fluiditÃ© des interactions.

La moyenne est calculÃ©e pour chaque question. Le nombre de rÃ©ponses est indiquÃ© afin de contextualiser les rÃ©sultats.


**Mesure complÃ©mentaire avec le System Usability Scale (SUS)**

AprÃ¨s avoir rÃ©alisÃ© les scÃ©narios d'utilisation, le participant rÃ©pond au questionnaire SUS de 10 affirmations, sur une Ã©chelle de 1 Ã  5.

Le score individuel est calculÃ© selon la mÃ©thode standard SUS :
- Questions impaires : rÃ©ponse - 1.
- Questions paires : 5 - rÃ©ponse.
- Score SUS : somme des contributions Ã— 2,5.

Le score varie de 0 Ã  100. Les rÃ©sultats de simulation sont conservÃ©s dans `docs/mesures/protocoles/qualite-utilisation/sus/sus-simulation-resultats.csv`. Aucune rÃ©ponse SUS rÃ©elle n'a Ã©tÃ© collectÃ©e Ã  ce stade.

Le SUS mesure l'utilisabilitÃ© perÃ§ue et complÃ¨te les indicateurs objectifs de rÃ©ussite et de durÃ©e des tÃ¢ches. Il ne remplace pas les autres mesures de qualitÃ© en utilisation.
### 6.4 Absence de risque

Cette dimension permet d'identifier les situations susceptibles d'entraÃ®ner des consÃ©quences nÃ©gatives pour l'utilisateur ou ses donnÃ©es.

Les observations portent sur :
- Les erreurs de manipulation.
- Les actions susceptibles de provoquer une perte de donnÃ©es.
- Les accÃ¨s refusÃ©s ou incorrectement autorisÃ©s.
- Les consÃ©quences des erreurs sur les opÃ©rations.

Les anomalies d'accÃ¨s sont consignÃ©es sÃ©parÃ©ment des difficultÃ©s d'utilisation. Aucun accÃ¨s destructif ou non autorisÃ© n'est provoquÃ© volontairement.

### 6.5 Couverture du contexte

La couverture du contexte permet de vÃ©rifier la diversitÃ© des profils et des situations Ã©valuÃ©s.

Les Ã©lÃ©ments suivants sont documentÃ©s :
- Nombre de participants par profil.
- Nombre de scÃ©narios exÃ©cutÃ©s.
- Nombre de scÃ©narios non applicables.
- Conditions d'exÃ©cution et limites rencontrÃ©es.

Cette dimension permet d'interprÃ©ter les rÃ©sultats en tenant compte du contexte rÃ©el de l'Ã©valuation.


## 7. DÃ©roulement de l'Ã©valuation

L'Ã©valuation suit les Ã©tapes suivantes :

1. PrÃ©senter briÃ¨vement l'objectif de l'Ã©valuation au participant.
2. Identifier son profil utilisateur.
3. PrÃ©senter les scÃ©narios sans lui indiquer directement les actions Ã  effectuer.
4. Observer la rÃ©alisation de chaque tÃ¢che.
5. Consigner le rÃ©sultat, la durÃ©e et les difficultÃ©s rencontrÃ©es.
6. Recueillir les rÃ©ponses au questionnaire de satisfaction.
7. Consolider les observations et calculer les indicateurs.

Les mÃªmes consignes sont appliquÃ©es aux participants afin de limiter les diffÃ©rences entre les sessions.


### 7.1 Conditions d'exÃ©cution

Les tests sont rÃ©alisÃ©s dans un environnement contrÃ´lÃ© utilisant la version Ã©valuÃ©e du systÃ¨me.

Les conditions suivantes sont documentÃ©es :
- Version du code Ã©valuÃ©e (branche et commit).
- Configuration de l'environnement de test.
- DisponibilitÃ© du frontend, du backend et de la base de donnÃ©es.
- Comptes de test associÃ©s aux diffÃ©rents rÃ´les.
- DonnÃ©es fictives nÃ©cessaires aux scÃ©narios.

Les mÃªmes comptes et jeux de donnÃ©es sont utilisÃ©s autant que possible afin de garantir la reproductibilitÃ©.
## 8. DonnÃ©es collectÃ©es

Pour chaque session d'Ã©valuation, les donnÃ©es suivantes sont enregistrÃ©es :

| DonnÃ©e | Description |
|---|---|
| Identifiant participant | Identifiant anonyme (P01, P02, etc.) |
| Profil | Ã‰tudiant, encadrant universitaire ou encadrant en entreprise |
| ScÃ©nario | Identifiant du scÃ©nario exÃ©cutÃ© (SC-01 Ã  SC-07) |
| Date du test | Date de rÃ©alisation de la session |
| RÃ©sultat | RÃ©ussi, Ã©chouÃ© ou N/A |
| DurÃ©e | Temps de rÃ©alisation en secondes |
| Assistance | Aucune assistance, aide lÃ©gÃ¨re ou aide directe |
| DifficultÃ©s | Erreurs, incomprÃ©hensions ou blocages observÃ©s |
| Anomalies | Comportements inattendus constatÃ©s |
| Satisfaction | Note attribuÃ©e sur une Ã©chelle de 1 Ã  5, si applicable |

### 8.1 Fiche de collecte

Une ligne est renseignÃ©e pour chaque scÃ©nario tentÃ© par un participant.

| Participant | Profil | ScÃ©nario | RÃ©sultat | DurÃ©e (s) | Assistance | DifficultÃ©s / observations |
|---|---|---|---|---|---|---|
| P01 | Ã€ renseigner | SC-01 | Ã€ renseigner | Ã€ renseigner | Ã€ renseigner | Ã€ renseigner |

Les donnÃ©es sont anonymisÃ©es. Les scÃ©narios non exÃ©cutÃ©s sont justifiÃ©s et ne sont pas comptabilisÃ©s comme des Ã©checs.

### 8.2 Conservation des rÃ©sultats

Les rÃ©sultats bruts sont conservÃ©s sÃ©parÃ©ment des analyses et des synthÃ¨ses.

Aucune valeur n'est renseignÃ©e avant l'exÃ©cution effective des tests.


## 9. Analyse des rÃ©sultats

Les rÃ©sultats collectÃ©s permettent de :

- Calculer le taux de rÃ©ussite des tÃ¢ches.
- Calculer la durÃ©e moyenne de rÃ©alisation.
- Analyser les rÃ©ponses de satisfaction.
- Identifier les erreurs et difficultÃ©s rÃ©currentes.
- Comparer les rÃ©sultats entre profils lorsque le nombre de participants le permet.
- Identifier les scÃ©narios non applicables et les limites de l'Ã©valuation.

Les rÃ©sultats seront intÃ©grÃ©s au bilan de l'Ã©tape MEASURE afin de servir de base Ã  l'Ã©tape ANALYZE.

## 10. Limites de l'Ã©valuation

Les rÃ©sultats dÃ©pendent du nombre de participants, de leur expÃ©rience et des fonctionnalitÃ©s disponibles dans la version testÃ©e.

Un faible nombre de participants ne permet pas de gÃ©nÃ©raliser les observations Ã  l'ensemble des utilisateurs.

Les rÃ©sultats dÃ©crivent uniquement les conditions et les scÃ©narios effectivement Ã©valuÃ©s.

Aucune donnÃ©e de mesure ne sera inventÃ©e ou estimÃ©e en l'absence d'une exÃ©cution rÃ©elle des tests.

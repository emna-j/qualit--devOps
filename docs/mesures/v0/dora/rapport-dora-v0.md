# Rapport DORA – Baseline V0

## 1. Objectif

Ce document présente la mesure initiale des indicateurs DORA attribués au volet Sécurité :
- Deployment Frequency (fréquence de déploiement).
- Change Failure Rate (taux d'échec des changements).

La mesure concerne le backend PFE Tracker, version de référence V0.

## 2. Périmètre et période

- Projet : PFE Tracker Backend
- Version de référence : v0-baseline
- Commit de référence : fc5653b776e579f77dd64fb63be4e1c011672e47
- Période d'observation des traces examinées : du 26/11/2026 au 05/12/2026
- Environnement constaté : exécution locale (npm start ou Docker)

Attention : cette période correspond à l'examen des éléments disponibles. Elle ne constitue pas une période pendant laquelle des déploiements applicatifs ont été observés.

## 3. Méthode de collecte

Les vérifications suivantes ont été effectuées :

- Recherche de fichiers et configurations de déploiement suivis par Git : Dockerfile, Docker Compose, workflows GitHub Actions, configurations Kubernetes et plateformes de déploiement.
- Consultation de l'historique Git avec les dates et messages des commits.
- Inspection des conteneurs Docker présents sur la machine.
- Consultation du fichier package.json et de ses scripts.

Les scripts applicatifs disponibles sont :
- npm start : node server.js
- npm run dev : nodemon server.js

Aucun script de déploiement n'est défini dans package.json.

Les conteneurs SonarQube, OWASP ZAP et MongoDB identifiés sont des composants utilisés pour les activités de mesure et ne sont pas considérés comme des déploiements de l'application PFE Tracker.

## 4. Deployment Frequency (DF)

**Statut : Non mesurable**

Aucun déploiement applicatif vers un environnement cible n'est documenté dans les éléments examinés.

La fréquence de déploiement ne peut donc pas être calculée. La valeur n'est pas assimilée à zéro : les données nécessaires à son calcul ne sont pas disponibles.

Fichier de résultats : `deployment-frequency-v0.json`

## 5. Change Failure Rate (CFR)

**Statut : Non mesurable**

Le calcul du taux d'échec des changements nécessite de connaître le nombre total de déploiements et le nombre de déploiements ayant provoqué un incident nécessitant une intervention corrective.

Aucun historique de déploiements applicatifs n'étant disponible, ces deux données ne peuvent pas être établies de manière fiable.

Le taux n'est donc pas calculé et n'est pas assimilé à 0 %.

Fichier de résultats : `change-failure-rate-v0.json`

## 6. Limites de la mesure

- L'historique Git décrit les modifications du code, pas les déploiements en production.
- L'exécution locale du backend ne constitue pas une preuve de déploiement.
- La présence de conteneurs Docker ne suffit pas à démontrer un déploiement applicatif.
- Aucun registre de déploiements, journal de pipeline CI/CD ou historique d'incidents lié aux déploiements n'a été identifié dans les éléments examinés.
- Les résultats décrivent l'état des preuves disponibles pour la baseline V0 ; ils ne permettent pas de conclure sur la performance réelle d'une chaîne de livraison en production.

## 7. Recommandations pour les prochaines versions

Pour rendre les indicateurs mesurables, il faudra :

1. Définir un environnement cible de déploiement (staging ou production).
2. Mettre en place un pipeline CI/CD ou un registre centralisé des déploiements.
3. Enregistrer pour chaque déploiement sa date, sa version, son environnement et son résultat.
4. Documenter les incidents liés aux changements, les rollbacks et les corrections urgentes.
5. Calculer la Deployment Frequency sur une période définie.
6. Calculer le Change Failure Rate en rapportant les déploiements ayant provoqué un échec au nombre total de déploiements sur la même période.

## 8. Conclusion

Pour la baseline V0, les indicateurs Deployment Frequency et Change Failure Rate sont déclarés non mesurables, faute de preuves de déploiements applicatifs et d'un historique d'incidents associé.

Cette situation constitue une limite de l'environnement de livraison actuel et un point d'amélioration pour les prochaines versions du projet.

Aucune valeur artificielle de fréquence ou de taux d'échec n'a été introduite.

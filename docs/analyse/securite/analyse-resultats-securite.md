\# Analyse des résultats de sécurité – Phase ANALYZE



\## 1. Objectif



Cette analyse vise à étudier les constats identifiés pendant la phase MEASURE sur la baseline V0 du backend PFE Tracker.



Elle permet d'identifier les causes techniques probables, les impacts potentiels et les priorités de traitement avant la phase IMPROVE.



Aucune modification du code source n'est effectuée pendant cette phase.



\## 2. Analyse des constats d'autorisation



\### SEC-01 – Absence de filtrage des réunions par utilisateur ou projet



\- \*\*Constat :\*\* la méthode `getMeetings` utilise `Meeting.find()` sans filtrage par utilisateur ou projet.

\- \*\*Cause racine probable :\*\* la récupération des réunions ne prend pas en compte le contexte d'autorisation de l'utilisateur connecté.

\- \*\*Impact :\*\* un utilisateur authentifié peut potentiellement consulter des réunions qui ne le concernent pas.

\- \*\*Priorité :\*\* élevée.

\- \*\*Action proposée en IMPROVE :\*\* limiter la récupération aux réunions auxquelles l'utilisateur est autorisé à accéder.



\### SEC-02 – Absence de vérification de propriété des réunions



\- \*\*Constat :\*\* les opérations de consultation, modification et suppression par identifiant ne vérifient pas systématiquement le propriétaire de la réunion.

\- \*\*Cause racine probable :\*\* les contrôleurs utilisent l'identifiant de l'objet sans appliquer systématiquement une vérification d'autorisation au niveau de cet objet.

\- \*\*Impact :\*\* risque de consultation, modification ou suppression non autorisée des réunions d'autres utilisateurs.

\- \*\*Priorité :\*\* élevée.

\- \*\*Action proposée en IMPROVE :\*\* vérifier les droits d'accès et la propriété de chaque réunion avant toute opération.



\### SEC-03 – Association réunion et projet insuffisamment vérifiée



\- \*\*Constat :\*\* la validation de l'association entre une réunion et le projet de la tâche est incomplète ou commentée.

\- \*\*Cause racine probable :\*\* la logique de validation de cohérence entre les objets métier n'est pas entièrement appliquée.

\- \*\*Impact :\*\* risque d'association incohérente entre une réunion, une tâche et un projet.

\- \*\*Priorité :\*\* moyenne.

\- \*\*Action proposée en IMPROVE :\*\* rétablir et tester les contrôles de cohérence des relations entre les objets.



\### SEC-04 – Absence de contrôle d'appartenance du superviseur au projet



\- \*\*Constat :\*\* la récupération des validations d'une tâche ne vérifie pas systématiquement que le superviseur appartient au projet concerné.

\- \*\*Cause racine probable :\*\* le contrôle du rôle superviseur est effectué sans contrôle complet de son périmètre d'accès au projet.

\- \*\*Impact :\*\* un superviseur pourrait consulter des validations concernant un autre projet.

\- \*\*Priorité :\*\* élevée.

\- \*\*Action proposée en IMPROVE :\*\* ajouter un contrôle d'accès au projet associé à la tâche avant de retourner les validations.



\### SEC-05 – Attribution publique de rôles privilégiés



\- \*\*Constat :\*\* l'inscription publique accepte des rôles de superviseur transmis dans le corps de la requête.

\- \*\*Cause racine probable :\*\* le rôle fourni par le client est utilisé directement lors de la création du compte, sans mécanisme d'approbation observé dans le code examiné.

\- \*\*Impact :\*\* un utilisateur non autorisé pourrait potentiellement créer un compte avec des privilèges de superviseur.

\- \*\*Priorité :\*\* élevée.

\- \*\*Action proposée en IMPROVE :\*\* imposer un rôle non privilégié par défaut et réserver l'attribution des rôles privilégiés à un mécanisme d'administration ou d'approbation autorisé.



\### SEC-06 – Incohérence entre documentation et contrôle de rôle



\- \*\*Constat :\*\* la route de consultation des versions de rapports impose le rôle superviseur alors que sa documentation annonce également les étudiants.

\- \*\*Cause racine probable :\*\* divergence entre la documentation de l'API et les règles d'accès implémentées.

\- \*\*Impact :\*\* les étudiants autorisés selon la documentation peuvent être bloqués.

\- \*\*Priorité :\*\* moyenne.

\- \*\*Action proposée en IMPROVE :\*\* clarifier les règles métier puis aligner la documentation et les middlewares.



\### SEC-07 – Incohérence entre le modèle Meeting et le contrôleur



\- \*\*Constat :\*\* le contrôleur utilise une propriété `project` alors que celle-ci n'apparaît pas dans le schéma Meeting examiné.

\- \*\*Cause racine probable :\*\* évolution incomplète ou divergence entre la structure du modèle et la logique du contrôleur.

\- \*\*Impact :\*\* risque d'erreur d'exécution ou d'échec du contrôle d'autorisation concerné.

\- \*\*Priorité :\*\* à confirmer.

\- \*\*Action proposée en IMPROVE :\*\* vérifier le modèle de données, les relations entre les entités et le comportement réel de la méthode concernée avant de choisir une correction.



\## 3. Synthèse des priorités



| Priorité | Constats | Justification |

|---|---|---|

| Élevée | SEC-01, SEC-02, SEC-04, SEC-05 | Risques potentiels d'accès non autorisé ou d'élévation de privilèges |

| Moyenne | SEC-03, SEC-06 | Cohérence des données et conformité des règles d'accès |

| À confirmer | SEC-07 | Incohérence technique à vérifier en exécution |



\## 4. Conclusion



L'analyse met en évidence plusieurs faiblesses potentielles dans la gestion des autorisations et des accès aux ressources.



Les constats SEC-01, SEC-02, SEC-04 et SEC-05 doivent être traités en priorité en raison de leurs impacts potentiels sur la confidentialité, l'intégrité des données et la gestion des privilèges.



Les constats SEC-03 et SEC-06 nécessitent une clarification des règles métier et une harmonisation de la logique applicative.



Le constat SEC-07 doit être confirmé par une vérification technique.



Ces résultats serviront de base à la définition des actions correctives pendant la phase IMPROVE.



Aucune correction du code source n'a été réalisée pendant la phase ANALYZE.



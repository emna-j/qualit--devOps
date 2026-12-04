# Modèle qualité — Sécurité — PFE Tracker Backend

> **Phase DMAIC :** DEFINE  
> **Responsable :** Emna Jouini (Sécurité / DevSecOps)  
> **Tâches couvertes :** E2 (sous-caractéristiques), E3 (métriques), E5 (seuils)  
> **Référence de mesure :** tag `v0-baseline` (commit `df92883`)  
> **Document d'entrée :** [`analyse-besoins.md`](analyse-besoins.md) (besoins BS-xx, risques R-xx)  
> **Document lié :** [`plan-mesures.md`](plan-mesures.md) (outils, commandes, environnement)

---

## 1. Référentiel retenu

**Norme :** ISO/IEC 25010:2023, modèle de qualité du produit, caractéristique **Sécurité**.

**Justification du choix de la version 2023 :**
- Elle remplace la version 2011, qui est retirée.
- Elle introduit la sous-caractéristique **Résistance**, qui correspond directement aux contrôles DevSecOps prévus (dépendances vulnérables, analyse statique, scan dynamique).

Sous-caractéristiques de la Sécurité dans ISO/IEC 25010:2023 : Confidentialité, Intégrité, Non-répudiation, Responsabilité, Authenticité, Résistance.

> **Principe :** un outil ne mesure pas directement une sous-caractéristique ISO. Chaque métrique ci-dessous est un **indicateur** relié à une sous-caractéristique par un besoin (BS-xx) et un risque (R-xx). Ce lien est explicité dans chaque fiche.

---

## 2. Sous-caractéristiques sélectionnées (E2)

| Sous-caractéristique | Retenue | Justification (lien avec l'analyse des besoins) |
|---|---|---|
| **Confidentialité** | Oui | L'API expose des données académiques (projets, rapports, réunions). La revue v0 montre des lectures sans contrôle d'appartenance au projet (R-08, R-09, R-10, R-11) et des fuites d'informations dans les erreurs (R-19). |
| **Intégrité** | Oui | Les décisions des encadrants ont une valeur académique. La revue v0 montre des modifications sans contrôle de propriété (R-08, R-09), une affectation de masse (R-13, R-14) et une injection HTML (R-16). |
| **Authenticité** | Oui | Tout repose sur le JWT et le rôle. La revue v0 montre une route entière sans authentification (R-07), une auto-attribution du rôle d'encadrant (R-01) et l'absence de protection contre la force brute (R-02). |
| **Responsabilité** | Oui | Il faut pouvoir savoir qui a validé, modifié ou supprimé quoi. La revue v0 montre l'absence de journal de sécurité (R-26) et des champs de traçabilité falsifiables (R-27). |
| **Résistance** | Oui | Le produit dépend de paquets npm et expose des points d'entrée de fichiers. Il y a des vulnérabilités de dépendances (R-25), des chemins de fichiers à risque et des en-têtes manquants (R-17, R-18, R-20). |
| Non-répudiation | **Non** | Aucune exigence de preuve juridique (signature électronique, horodatage certifié) dans le contexte d'un suivi de PFE. Le besoin de traçabilité est couvert par Responsabilité. |

---

## 3. Métriques (E3) et seuils (E5)

### 3.1 Conventions

- **Valeur v0 :**
  - « **à mesurer** » : la valeur n'a pas encore été obtenue par l'outil sur `v0-baseline` ;
  - « **(29/11, à re-vérifier)** » : la valeur provient de la campagne du 29/11/2026, dont la traçabilité vers `df92883` doit être confirmée en MEASURE (voir §5) ;
  - « **estimation revue** » : la valeur est déduite de la lecture du code, et un test doit la confirmer.
- **Seuil v1 :** valeur cible sur le tag `v1-final`, mesurée avec les **mêmes outils, versions et paramètres** qu'en v0.
- **Route protégée :** toute route hors `/api/auth/signup`, `/api/auth/signin`, `/` et `/api-docs*`.

### 3.2 Confidentialité

| ID | Métrique | Formule / méthode | Outil | Valeur v0 | Seuil v1 | Justification du seuil |
|---|---|---|---|---|---|---|
| SEC-C1 | Taux de lectures cloisonnées | (routes GET qui refusent l'accès à un utilisateur non associé au projet) / (routes GET qui renvoient des données de projet) × 100. Test : l'utilisateur B tente de lire une ressource du projet de l'utilisateur A ; on attend 403 ou 404. | Tests d'intégration (`node --test` + supertest) | à mesurer (estimation revue : < 50 %) | **100 %** | Une seule route non cloisonnée suffit à exposer les données d'un autre étudiant (BS-02). |
| SEC-C2 | Divulgation d'erreurs applicatives | Nombre d'alertes « Application Error Disclosure » | OWASP ZAP, scan API authentifié | 9 (29/11, à re-vérifier) | **0** | Les messages `Cast to ObjectId failed` révèlent la structure MongoDB (BS-10, R-19). |
| SEC-C3 | Réponses 500 contenant un message interne | (réponses 500 dont le corps contient un message technique) / (réponses 500 provoquées par la suite de tests) × 100 | Tests d'intégration | à mesurer | **0 %** | Une erreur serveur doit renvoyer un message générique. |
| SEC-C4 | Secrets dans le dépôt et l'historique | Nombre de secrets détectés sur tout l'historique Git | Gitleaks (`detect --redact`) | 0 (29/11, à re-vérifier) | **0** | Un secret commité reste dans l'historique même après suppression (BS-07, R-24). |

### 3.3 Intégrité

| ID | Métrique | Formule / méthode | Outil | Valeur v0 | Seuil v1 | Justification du seuil |
|---|---|---|---|---|---|---|
| SEC-I1 | Taux d'écritures cloisonnées | (routes POST/PATCH/PUT/DELETE qui refusent un utilisateur non propriétaire ou de rôle inadéquat) / (routes d'écriture) × 100. Test : l'utilisateur B tente de modifier ou supprimer une ressource de A ; on attend 403. | Tests d'intégration | à mesurer (estimation revue : sprints, réunions et user stories non cloisonnés) | **100 %** | Toute écriture non autorisée compromet les données d'un autre projet (BS-03, R-08, R-09). |
| SEC-I2 | Champs protégés modifiables par affectation de masse | Nombre de champs protégés acceptés via le corps de la requête, parmi : `student`, `assignedTo`, `history`, `userStory`, `sprint`, `project`, `createdBy`, `isValidated`, `validatedBy`. Test : envoyer le champ, puis relire le document. | Tests d'intégration | à mesurer (estimation revue : ≥ 7) | **0** | Ces champs portent la propriété et la traçabilité. Leur falsification invalide les validations (BS-05, R-13, R-14). |
| SEC-I3 | Champs injectables dans les rapports HTML | Nombre de champs saisis par l'utilisateur rendus sans échappement. Test : injecter `<script>` dans le titre et la description, générer le rapport, inspecter le HTML. | Test d'intégration + inspection du fichier généré | à mesurer (estimation revue : ≥ 6 champs) | **0** | Un XSS stocké permet d'agir dans la session de l'encadrant qui ouvre le rapport (BS-09, R-16). |

### 3.4 Authenticité

| ID | Métrique | Formule / méthode | Outil | Valeur v0 | Seuil v1 | Justification du seuil |
|---|---|---|---|---|---|---|
| SEC-A1 | Taux de rejet correct des requêtes non authentifiées | (requêtes vers les routes protégées, sans JWT / JWT invalide / JWT expiré, qui reçoivent **401**) / (total de ces requêtes) × 100. Trois cas par route. | Tests d'intégration (ou script `curl`) | à mesurer (estimation revue : routes User Stories acceptées sans JWT ; erreurs JWT en 500) | **100 %**, 0 réponse 2xx, 0 réponse 500 | Un accès accepté sans authentification annule toutes les autres protections (BS-01, R-04, R-07). |
| SEC-A2 | Rôles privilégiés auto-attribuables | Nombre de rôles d'encadrant obtenus via `POST /api/auth/signup` | Test d'intégration | 2 (estimation revue : `university_supervisor`, `company_supervisor`) | **0** | Un étudiant ne doit pas pouvoir se déclarer encadrant et valider son propre travail (BS-04, R-01). |
| SEC-A3 | Résistance à la force brute | Nombre de tentatives de connexion échouées acceptées depuis une même IP en 15 min avant une réponse 429 | Test d'intégration | illimité (estimation revue : aucun rate limiting) | **≤ 10**, puis 429 | Ce seuil est le compromis usuel entre confort (fautes de frappe) et ralentissement d'une attaque (BS-06, R-02). |
| SEC-A4 | Robustesse du secret JWT | Le démarrage échoue-t-il si `JWT_SECRET` est absent ou fait moins de 32 octets ? (oui/non) | Test de démarrage | non (estimation revue) | **oui** | Un secret faible permet de forger des jetons, donc d'usurper n'importe quel rôle (BS-07, R-23). 32 octets correspondent à la taille de clé recommandée pour HS256. |
| SEC-A5 | Politique de mot de passe | Longueur minimale exigée à l'inscription | Test d'intégration | 6 caractères (code v0) | **≥ 8** | 8 caractères est le minimum recommandé par le NIST SP 800-63B (BS-06, R-03). |

### 3.5 Responsabilité

| ID | Métrique | Formule / méthode | Outil | Valeur v0 | Seuil v1 | Justification du seuil |
|---|---|---|---|---|---|---|
| SEC-R1 | Taux de journalisation des événements de sécurité | (événements journalisés avec horodatage, identifiant utilisateur et action) / (événements déclenchés par le scénario de test) × 100. Événements : connexion réussie ou échouée, 401, 403, suppression d'une ressource, validation de tâche ou de réunion. | Scénario de test + lecture du journal | 0 % (estimation revue : uniquement `console.log` non structurés) | **100 %** des événements listés | Sans journal, impossible d'établir qui a fait quoi en cas de litige sur une validation (BS-11, R-26). |
| SEC-R2 | Intégrité des champs de traçabilité | Nombre de champs de traçabilité (`history`, `createdBy`, `validator`, `validatedBy`) modifiables par un utilisateur via l'API | Tests d'intégration (sous-ensemble de SEC-I2) | à mesurer (estimation revue : ≥ 3) | **0** | Une trace falsifiable n'a pas de valeur probante (R-27). |

### 3.6 Résistance

| ID | Métrique | Formule / méthode | Outil | Valeur v0 | Seuil v1 | Justification du seuil |
|---|---|---|---|---|---|---|
| SEC-RS1 | Vulnérabilités hautes et critiques des dépendances de production | Nombre de vulnérabilités `high` + `critical` | `npm audit --omit=dev` | 9 (2 critiques, 7 hautes) (29/11, à re-vérifier) | **0** | Une dépendance critique expose l'API indépendamment du code. Mesurable à chaque build, donc bloquant en CI (BS-12, R-25). |
| SEC-RS2 | Alertes d'analyse statique de sécurité | Nombre d'alertes Semgrep de niveau WARNING ou plus | Semgrep (`p/nodejs`, `p/owasp-top-ten`) | 3 WARNING (29/11, à re-vérifier) | **0**, ou faux positif justifié par écrit | Les 3 alertes portent sur des chemins de fichiers dans `reports.controller.js`. |
| SEC-RS3 | En-têtes HTTP de sécurité manquants | Nombre d'avertissements ZAP baseline | OWASP ZAP baseline | 6 WARN (29/11, à re-vérifier) | **0**, ou exception justifiée par écrit | Défense en profondeur, à faible coût (BS-12, R-20). |
| SEC-RS4 | Fichiers non conformes acceptés au téléversement | Nombre de fichiers acceptés parmi un jeu de test : faux PDF (MIME falsifié), extension `.exe` renommée, fichier de plus de 10 Mo, envoi par un utilisateur non associé au projet | Tests d'intégration | à mesurer (estimation revue : ≥ 2) | **0** | Le contrôle par MIME déclaré est contournable, et les fichiers rejetés restent sur le disque (BS-08, R-17, R-18). |

---

## 4. Règles de mesure et de modification des seuils

1. **Reproductibilité.** Chaque mesure est relancée sur un checkout propre du tag concerné (`git switch --detach v0-baseline`), avec les versions d'outils consignées dans `plan-mesures.md`.
2. **Preuve brute.** Chaque valeur est accompagnée de son fichier de résultat brut (JSON, HTML ou sortie de tests), archivé dans `docs/mesures/v0/` ou `docs/mesures/v1/`.
3. **Changement de seuil.** Un seuil ne se modifie que par commit dédié (`docs(quality): ...`), avec la justification dans le message, une revue d'un autre membre et une ligne ajoutée à l'historique du contrat qualité.
4. **Faux positifs.** Une alerte d'outil écartée doit être justifiée par écrit (fichier, ligne, raison). Le nombre d'exceptions est lui-même rapporté.
5. **Quality Gate.** Les métriques automatisables et bloquantes en CI sont : SEC-RS1, SEC-RS2, SEC-C4, et les suites de tests SEC-A1, SEC-C1 et SEC-I1, qui doivent passer à 100 %.

---

## 5. Limites des mesures antérieures (campagne du 29/11/2026)

Une première campagne d'outils a été menée le 29/11/2026. Ses fichiers bruts sont conservés dans l'historique Git (commit `7a235e7`, dossier `docs/mesures/v0/`). Ses valeurs sont reprises ci-dessus à titre **indicatif seulement**, pour les raisons suivantes :

| Constat | Conséquence |
|---|---|
| La synthèse annonce « 65/65 tests réussis », alors que le commit `df92883` ne contient aucun fichier de test. | Le code mesuré n'est probablement pas exactement `v0-baseline`. |
| Les rapports ont été produits dans `docs/mesures/v1/` depuis une branche `feature/security-baseline`. | La traçabilité vers le tag `v0-baseline` doit être établie. |
| Trivy rapporte 0 vulnérabilité, alors que `npm audit` en rapporte 9 (2 critiques, 7 hautes). | Les deux mesures sont contradictoires. Il faut vérifier la présence du `package-lock.json` et les options du scan Trivy. |
| SonarQube rapporte « Security rating A, 0 vulnérabilité », alors que la revue de code identifie 2 risques critiques (R-01, R-07). | Les outils SAST ne détectent pas les failles de **contrôle d'accès** ni de logique métier. C'est pourquoi les métriques SEC-C1, SEC-I1, SEC-I2, SEC-A1 et SEC-A2 reposent sur des **tests d'autorisation** et non sur un outil d'analyse statique. |

**Action pour MEASURE :** re-mesurer toutes les métriques sur un checkout propre de `v0-baseline`, puis remplacer chaque mention « à re-vérifier » ou « estimation revue » par la valeur obtenue et le chemin du résultat brut.

---

## 6. Synthèse

| Sous-caractéristique | Métriques | Dont automatisables en CI |
|---|---|---|
| Confidentialité | SEC-C1, C2, C3, C4 | C1, C3, C4 |
| Intégrité | SEC-I1, I2, I3 | I1, I2, I3 |
| Authenticité | SEC-A1, A2, A3, A4, A5 | toutes |
| Responsabilité | SEC-R1, R2 | R2 |
| Résistance | SEC-RS1, RS2, RS3, RS4 | RS1, RS2, RS4 |
| **Total** | **18 métriques** | **15** |
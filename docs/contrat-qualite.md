# Contrat qualité — PFE Tracker Backend

> Référence unique de ce que l'équipe mesure et du seuil à partir duquel le résultat est acceptable.
> Toute modification d'un seuil se fait par commit, avec sa justification dans le message de commit.
> Les cases **À MESURER** sont à remplir par leur responsable avec la valeur obtenue sur le tag `v0-baseline`
> (commit `df92883`). Les seuils proposés sont à valider par l'équipe.

## 1. Périmètre et cadre

- **Application** : backend API REST Node.js / Express 5 / MongoDB (projets, sprints, user stories, tâches,
  réunions, rapports, validations). Frontend exclu.
- **Modèle retenu** : ISO/IEC 25010, modèle de qualité du produit — **version : [2011 ou 2023 : à confirmer]**.
- **Caractéristiques traitées (3)** : Sécurité (Emna), Fiabilité (Oumayma), Maintenabilité (Mahran).
  Justification : voir la fiche de cadrage.
- **Interdit** : toute fonctionnalité métier nouvelle.
- **Référence de mesure** : tag `v0-baseline`. Re-mesure sur `v1-final` avec les **mêmes outils et paramètres**.

## 2. Sécurité — responsable : Emna Jouini

| Sous-caractéristique | Mesure | Outil / commande | Valeur v0 | Seuil visé | Justification |
|---|---|---|---|---|---|
| Confidentialité | Vulnérabilités critiques + hautes des dépendances de production | `npm audit --omit=dev` | 9 (2 critiques, 7 hautes) | **0** | Une dépendance critique expose l'API ; mesurable à chaque build |
| Confidentialité | Secrets dans le dépôt et l'historique | Gitleaks (`detect --redact`) | 0 | **0** | Un secret commité reste dans l'historique |
| Confidentialité | Alertes « Application Error Disclosure » | OWASP ZAP, scan API authentifié | 9 | **0** | Les erreurs 500 révèlent la structure MongoDB (`Cast to ObjectId failed`) |
| Confidentialité | Constructions de chemins de fichiers à risque | Semgrep (`p/nodejs`, `p/owasp-top-ten`) | 3 WARNING | **0** | Risque de traversée de répertoires dans `reports.controller.js` |
| Confidentialité | En-têtes HTTP de sécurité manquants | OWASP ZAP baseline | 6 WARN | **0** (ou justifié par écrit) | Défense en profondeur (`helmet`) |
| Intégrité | Vulnérabilités de contrôle d'accès confirmées (registre des risques) | Revue manuelle + tests d'autorisation (`node --test`) | 2 confirmées (#08, #09) | **0** ; chaque route d'écriture a un test qui refuse un autre utilisateur | Un utilisateur ne doit pas modifier les ressources d'un autre projet |
| Authenticité | Réponses à un JWT absent ou invalide | Tests automatisés | **À MESURER** (erreur 500 possible, registre #02) | **401 dans 100 % des cas**, 0 réponse 500 | Une authentification fragile ne protège rien |
| Authenticité | Limitation des tentatives sur `/api/auth/signin` | Test automatisé | absente (registre #03) | présente et testée | Réduit le brute force |
Authenticité | Part des requêtes sans JWT, ou avec un JWT invalide ou expiré, qui reçoivent un code autre que 401 sur les routes protégées|	curl ou test d'intégration	|(votre mesure)	0 (100 % de 401)|	Un accès accepté sans authentification expose les comptes et les rapports confidentiels.

## 3. Fiabilité — responsable : Oumayma Jouini

| Sous-caractéristique | Mesure | Outil / commande | Valeur v0 | Seuil visé | Justification |
|---|---|---|---|---|---|
| Maturité | Nombre de tests automatisés | `node --test` | 0 | **≥ 5 unitaires et ≥ 2 d'intégration** (minimum de l'énoncé) | Sans test, les régressions passent inaperçues |
| Maturité | Couverture de lignes (contrôleurs et middlewares) | c8, publiée par la CI | **À MESURER** (0 % attendu) | **À FIXER** (proposition : ≥ 60 %) | Couverture honnête sur le code critique |
| Tolérance aux fautes | Réponses HTTP 500 sur entrées invalides (identifiants Mongo mal formés) | ZAP API + tests d'intégration | **À MESURER** (9 alertes liées) | **0** | L'API doit répondre 400/404, pas 500 |
| Tolérance aux fautes | Erreurs traitées par le gestionnaire global (Zod, Mongoose, code 11000) | Tests unitaires de `errorHandler` | **À MESURER** | 100 % des cas listés testés | Format d'erreur cohérent |

### Qualité en utilisation (staging) — responsable : Oumayma Jouini

| Caractéristique | Mesure | Méthode / outil | Valeur v0 | Seuil visé |
|---|---|---|---|---|
| Efficacité | Taux de réussite des scénarios (inscription, création de sprint, dépôt de rapport) | Scénarios exécutés sur staging | **À MESURER** | **À FIXER** |
| Satisfaction | Score SUS | Questionnaire (≥ 5 répondants) | **À MESURER** | **À FIXER** (SUS ≥ 68) |

## 4. Maintenabilité — responsable : Mahran Ben Khamsa

| Sous-caractéristique | Mesure | Outil / commande | Valeur v0 | Seuil visé | Justification |
|---|---|---|---|---|---|
| Modularité | Duplication | SonarQube | 3,2 % | **≤ 3 %** | Une logique dupliquée se corrige plusieurs fois |
| Analysabilité | Code smells (après tri des faux positifs `S4123`) | SonarQube | 76 (dont 61 `S4123`) | **À FIXER** | Les alertes sont à classer avant d'en faire un seuil |
| Analysabilité | Complexité cognitive maximale par fonction | SonarQube ou ESLint | **À MESURER** | **À FIXER** (proposition : ≤ 15) | Les fonctions longues sont difficiles à relire |
| Modifiabilité | Fichiers à la fois fragiles et très modifiés | Sonar croisé avec `git log` du dépôt d'origine | **À MESURER** | Liste traitée selon le plan d'action | `app.js`, `routes/sprint.js`, `routes/userStory.js` sont les plus modifiés |
| Testabilité | Complexité cyclomatique par fonction | Outil JS à justifier (le code est fonctionnel, peu de classes) | **À MESURER** | **À FIXER** (proposition : ≤ 10) | Une fonction simple se teste facilement |

> Note : le code est du JavaScript fonctionnel, presque sans classes. LCOM et DIT ne s'appliquent pas ;
> il faut justifier l'outil de métriques « orientées objet » retenu à la place.

## 5. Quality Gate bloquant (dérivé des seuils ci-dessus)

Le pipeline **échoue** et la fusion est **refusée** si l'une de ces conditions est vraie :

1. `npm audit --omit=dev` signale une vulnérabilité de niveau high ou critical.
2. Gitleaks détecte un secret.
3. Semgrep signale une alerte de niveau WARNING ou supérieur.
4. Un test échoue.
5. La couverture passe sous le seuil fixé en section 3.
6. La duplication Sonar dépasse le seuil de la section 4.

Démonstration attendue : un pipeline **vert** sur le code conforme et un pipeline **rouge** provoqué
volontairement par un commit qui franchit un seuil.

## 6. Definition of Done (chaque pull request)

- [ ] Le pipeline est vert (build, tests, analyse statique, contrôles de sécurité).
- [ ] Les tests nécessaires sont ajoutés et passent.
- [ ] Le Quality Gate est respecté.
- [ ] Aucun secret n'est présent dans le diff.
- [ ] La PR est relue et commentée par un **autre** membre.
- [ ] README et Swagger sont à jour si l'API change.
- [ ] Aucune fonctionnalité métier n'a été ajoutée.

## 7. Historique des modifications

| Date | Auteur | Modification | Justification |
|---|---|---|---|
| | | | |
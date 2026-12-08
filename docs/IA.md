### Action P10 — Conteneurisation (`feature/mahran-docker`)
- **Outils utilisés** : assistant IA (rédaction guidée des fichiers Docker/Compose et documentation) + Docker Desktop / PowerShell.
- **Ce qui a été conservé** : architecture multi-stage sur `node:22-alpine` (`deps` avec `npm ci --omit=dev` puis `runtime`), exécution sous l'utilisateur non-root `node`, service `mongo:7` avec volume nommé `mongo-data` et healthcheck `mongosh`, variables obligatoires `${VAR:?...}` sans mot de passe par défaut, et conservation de `infra/docker/Dockerfile.naive` pour la mesure comparative.
- **Ce qui a été adapté au code réel** : port `5000` au lieu de `3000` (`server.js`), variable `DATABASE_URL` au lieu de `MONGO_URI`, `WORKDIR /app/app` avec création/permissions de `/app/storage/reports` et `/app/app/storage/uploads` pour `utils/report.js` et `multer`, et `HEALTHCHECK` temporaire sur `/` en attendant `/health` (`P13`).
- **Ce qui a été rejeté** : `.env` reste exclu du dépôt.
- **Vérification** : chaque instruction du `Dockerfile`, de `.dockerignore`, de `compose.yaml` et de `.env.example` a été relue et validée par build d'image, démarrage de la stack et test de persistance.

### Action P04 — Workflow Git et collaboration (`feature/mahran-git-workflow`)
- **Outils utilisés** : assistant IA (rédaction des modèles/conventions et aide à l'organisation) + Git / GitHub / PowerShell.
- **Ce qui a été conservé** : structure des branches (`main`, `develop`, branches par action), convention de commits avec portée et identifiant `(Pxx)`, rotation des relecteurs (Emna relit Mahran, Mahran relit Oumayma, Oumayma relit Emna) et déplacement des fichiers documentaires vers `docs/`.
- **Ce qui a été adapté au contexte réel** : prise en compte de la disponibilité d'Emna pour l'activation des Rulesets sur `main` et `develop` (en évitant d'ajouter les checks requis avant le premier run vert), et réalisation immédiate des fichiers/actions ne nécessitant pas les droits admin.
- **Ce qui a été rejeté / reporté** : les règles de protection GitHub nécessitant les droits d'administration sont reportées jusqu'à la configuration avec Emna, et les éléments non encore réalisés sont suivis séparément.
- **Vérification** : chaque fichier créé ou déplacé (`pull_request_template.md`, `CONTRIBUTING.md`, `commitlint.config.js`, `docs/`) a été relu, vérifié et testé avant commit.

### Action P05 — Pipeline d'intégration continue en stages (`feature/mahran-ci-pipeline`)
- **Outils utilisés** : assistant IA (structuration du workflow et diagnostic des étapes CI) + GitHub Actions / Git / PowerShell.
- **Ce qui a été conservé** : organisation du pipeline en stages avec dépendances explicites (`needs`), déclencheurs sur `push` (`develop`, `main`) et `pull_request` (ainsi que `workflow_call`), publication d'artefacts et preuve de défaillance sur test cassé (`test/ci-rouge-demo` fermée sans fusion).
- **Ce qui a été adapté au contexte réel** : ajustement des commandes/tests et de la séquence de validation selon l'état réel des branches et des tests présents sur le dépôt, conservation d'URLs distinctes pour le run rouge et le run vert, et relevé de la durée du pipeline dans le journal DORA (`docs/dora/journal.md`).
- **Ce qui a été rejeté / corrigé** : la tentative initiale d'ouverture de PR sans modification effective (`nothing to compare`) a été corrigée en ciblant un fichier de test existant et une base pertinente pour obtenir un véritable run rouge de démonstration.
- **Vérification** : le graphe des jobs, les logs des runs rouge et vert, les artefacts téléchargeables et la durée d'exécution ont été vérifiés et archivés.
# Interprétation — maintenabilité V0 (`df92883`)

| Métrique | Valeur V0 | Outil / version | Seuil v1 | Écart |
|---|---|---|---|---|
| NLOC / fonctions | 2954 / 101 | Lizard 1.26.1 | — | — |
| CCN moyenne | 2,4 | Lizard | — | — |
| CCN maximale | 19 | Lizard | ≤ 10 | Dépassé |
| Fonctions CCN > 10 | 1 sur 101 | Lizard | 0 | Dépassé |
| Fonctions > 50 lignes | 5 (colonne `length`) | Lizard | 0 | Dépassé |
| Longueur maximale | 352 lignes | Lizard | ≤ 50 | Très dépassé |
| Duplication (JavaScript) | 1,64 % (total 1,72 %) | jscpd 5.4.3 | ≤ 3–5 % | Respecté |
| Cycles | 0 | Madge 8.0.0 | 0 | Respecté |
| Fan-out moyen / max | 1,91 / 11 (`app.js`) | Madge + script | — | — |
| Fan-in max | 11 (`utils/appError.js`) | Madge + script | — | — |
| Chemins différant par la casse | 1 paire | Madge | 0 | Risque identifié |
| Classes / DIT / LCOM | 1 / 1 / non applicable | git grep | — | — |
| Code smells / dette / note | 67 / 3 h 21 / A | SonarQube 9.9.8 | — | — |
| MTTR | N/A | historique Git | — | voir `dora-mttr.md` |

## Lecture
- **Complexité** : faible en moyenne. Le problème est la taille : `generateProjectHtml` (352 lignes, CCN 4) et `generateSprintHtml` (287 lignes, CCN 7) sont des gabarits HTML. La seule CCN > 10 est une fonction anonyme de `ValidationController.js` (CCN 19, 104 lignes). `calculateProjectStats` (59) et `globalErrorHandler` (51) dépassent de peu.
- **Méthode** : la longueur est la colonne `length` de Lizard (commentaires et blancs inclus). Avec NLOC, 4 fonctions dépasseraient 50 lignes.
- **Duplication** : jscpd 1,64 % (8 clones JS : vérifications de propriété et blocs de réponse répétés dans `task.js`, `project.js`, `reports.*`). Sonar indique 0 %. L'écart tient probablement aux seuils de détection ; non vérifié. Source retenue : jscpd, Sonar en recoupement. Les clones JSON (`package.json` / `package-lock.json`) ne sont pas du code.
- **Couplage** : faible à modéré, sans cycle, en couches visibles (routes → contrôleurs → modèles). Points sensibles : `appError.js` (11 dépendants) et `catchAsync.js` (9).
- **Casse** : `utils/report.js` importe `models/sprint.js` alors que le fichier est `models/Sprint.js`. Madge a compté 45 entrées pour 44 fichiers. Acceptable sous Windows ; probable échec sous Linux. **À confirmer sous Linux** (WSL ou conteneur) : ce n'est pas un bug observé.
- **Orienté objet** : une seule classe, `AppError extends Error`. DIT = 1 (convention : niveaux d'héritage déclarés dans le projet, `Object` exclu). LCOM non applicable : zéro méthode hors constructeur. Le code est fonctionnel et modulaire, d'où les métriques de modules (fan-in / fan-out). Limite : `git grep` ne voit que les fichiers JS suivis et `class` en début de ligne.
- **Limites générales** : mesures sous Windows ; Madge ne compte que les imports locaux ; « 0 cycle » ne signifie pas « aucun problème de modularité ».

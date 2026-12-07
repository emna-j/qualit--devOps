# Historique Git du dépôt d'origine — commandes et résultats

Dépôt : `https://github.com/inesCherif/pfe-backend-2026` — clone complet (`git rev-parse --is-shallow-repository` = false), HEAD `6686598` (fusion de la PR #20, 07/12/2025).
Les chiffres de ce fichier alimentent `pareto-donnees.csv`, `churn-origine.csv` et les sections 5.3 à 5.5 du chapitre.

| Mesure | Commande | Résultat |
|---|---|---|
| Commits | `git rev-list --count HEAD` | 97 (66 hors fusions, 31 fusions : `git rev-list --merges --count HEAD`) |
| Période | `git log --reverse --format=%ad --date=short \| head -1` et `git log -1` | 19/10/2025 → 07/12/2025 |
| Fichiers suivis | `git ls-files \| wc -l` | 58 (44 fichiers `.js`) |
| Branches distantes | `git branch -r` | 8 branches `feat/*` + `main` |
| Pull requests | `git log --merges --grep='Merge pull request'` | 20 (#1 à #20), du 04/12 au 07/12 |
| Rythme | `git log --format=%ad --date=format:%G-W%V \| sort \| uniq -c` | W42 : 3 ; W43 : 5 ; W44 : 1 ; W46 : 3 ; W47 : 8 ; W48 : 1 ; **W49 (01-07/12) : 76** soit 78 % |
| Commits conventionnels | `git log --no-merges --format=%s \| grep -cE '^(feat\|fix\|docs\|chore\|refactor\|test)(\(.+\))?:'` | 3 sur 66 |
| Commits contenant « fix » | `grep -ciE '^(fix\|fixed\|bugfix)\|fix(ed)? '` | 15 sur 66 (indicateur de reprise, pas un taux d'échec de déploiement) |
| Reverts | `grep -ciE revert` | 0 |
| Fréquence de modification | `git log --no-merges --numstat` agrégé par fichier | `churn-origine.csv` (commits, auteurs, lignes ajoutées et supprimées, première et dernière date) |
| Seuils « très modifié » | 3e quartile sur les 47 fichiers `.js` touchés | 4 commits ; 244 lignes |

## DORA-LT : délai commit → fusion (PR)

Pour chaque fusion `Merge pull request #n` (commit M) : délai entre le premier commit propre à la branche (`git log M^1..M^2`) et la date de M.
n = 20 ; médiane **129,5 s (2 min 10 s)** ; minimum 38 s ; maximum 928 h ; 14 PR en 10 min ou moins ; 15 en 1 h ou moins ; 3 au-delà de 24 h.
Valeurs triées (secondes) : 38, 42, 46, 51, 52, 72, 76, 78, 94, 128, 131, 149, 151, 396, 2515, 7806, 25463, 336162, 1209484, 3341072.
Cible du contrat (≤ 24 h, médiane) : respectée en V0 ; la valeur reflète des fusions sans délai de revue, pas une chaîne rapide.

## Preuves par cause

| Constat | Preuve |
|---|---|
| Seul test supprimé en 2 jours | `tests/user-validation-test.js` : ajouté `f41852a` (24/10/2025), supprimé `dd13c1b` (26/10/2025, « implement professional error handling system ») |
| A-01 : casse d'import | `utils/report.js:7` importe `../models/sprint.js` ; fichier réel `models/Sprint.js` (créé `63e670a`, 16/11) ; import introduit par `9541662` (02/12) ; `controllers/sprint.js` et `controllers/task.js` importent `Sprint.js` correctement (`git grep -n -i "models/sprint"`) |
| A-02, A-03 : JWT → 500 | `middlewares/auth.js:24` `jwt.verify` sous `catchAsync` ; `middlewares/errorHandler.js` ne traite que `ZodError`, `ValidationError`, code `11000` ; défaut `statusCode = 500` |
| SEC-A2 : rôle à l'inscription | `validations/userValidation.js:12` `z.enum(["student","company_supervisor","university_supervisor"])` ; `controllers/auth.js:8` lit `role` dans `req.body` |
| SEC-A1 : routes sans JWT | `routes/userStory.js` : 5 routes (POST, GET, PATCH, DELETE, GET), 0 `loggedMiddleware` ; `app.js:28` monte le routeur sans middleware ; les autres routeurs en utilisent |
| Contrôles de propriété copiés | `git grep -n -E "toString\(\) *(!==\|===)\|\.equals\("` : 12 comparaisons actives dans `ValidationController.js` (3), `project.js` (3), `reports.controller.js` (2), `sprint.js` (1), `task.js` (3) |
| Validateur d'identifiant ×4 | `projectValidation.js:5`, `taskValidation.js:5` (même regex), `sprintValidation.js` et `userStoryValidation.js` (`objectIdSchema`) ; créés par 4 auteurs différents (26/10, 16/11, 17/11, 05/12) |
| Pas de limitation de débit, pas de journalisation | `package.json` : aucun paquet de limitation ni `helmet` ; 7 appels `console.*` |
| Pas de CI, de Docker, de /health | `git ls-files` : aucun `.github`, `Dockerfile`, `compose`, route de santé |
| PDF suivis | 10 fichiers `storage/uploads/*.pdf` ajoutés les 04 et 07/12 |

## À ne pas conclure de ces données

- Les approbations de PR ne sont pas dans Git : l'absence de revue est un indice fort, pas une preuve.
- L'environnement de développement de l'auteur de l'import `sprint.js` est inconnu : la cause « système insensible à la casse » reste une hypothèse.
- Les noms d'auteurs ne sont pas rapprochés des membres de l'équipe (10 adresses, 7 noms hors fusions).

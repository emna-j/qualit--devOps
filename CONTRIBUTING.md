# Contribuer

## Branches
- `main` : stable, protégée. `develop` : intégration, protégée.
- Une branche par action : `feature/<prénom>-<sujet>`, `fix/…`, `test/…`, `ci/…`, `refactor/…`.

## Commits
Format : `type(portée): description (Pxx)`
Types : feat, fix, refactor, test, ci, docs, chore.
Exemple : `fix(auth): renvoyer 401 pour les erreurs JWT (P02)`
Pour une correction : un commit `test:` (rouge) puis un commit `fix:` (vert).

## Pull requests
- Toujours vers `develop`, jamais de push direct sur `main` ou `develop`.
- Citer l'identifiant Pxx et la métrique témoin, ajouter `Closes #n`.
- 1 approbation minimum, avec au moins un commentaire écrit précis (pas seulement « LGTM »).
- Rotation des relecteurs : Emna relue par Oumayma, Oumayma par Mahran, Mahran par Emna.

## Propriété des fichiers
`ci.yml`, `cd.yml`, `Dockerfile`, `compose.yaml`, `.env.example` : Mahran.
Toute modification par un autre membre passe par lui.

## Secrets
Ne jamais commiter `.env`, tokens ou identifiants. Voir `.env.example`.

## IA
Tout usage d'un assistant d'IA est consigné dans `docs/IA.md`.
# Déclaration d'usage de l'IA - Emna Jouini (sécurité)

| Date | Outil | Tâche | Gardé / modifié / rejeté | Remarque |
|---|---|---|---|---|
| 28/11/2026 | Claude | Plan de travail, critères ISO 25010 | Gardé, adapté | |
| 28/11/2026 | Freebuff | Scans v0 (npm audit), documentation des mesures | Gardé | Gitleaks non lancé par l'outil (Docker et binaire absents) : installé et exécuté manuellement |
| 28/11/2026 | Freebuff | Commit des mesures v0 | Gardé | Message de commit vérifié |
| 28/11/2026 | Claude | Classement de l'exploitabilité des 11 alertes npm audit | Modifié | Erreur rattrapée : minimatch, brace-expansion et js-yaml classés « outillage de développement » à tort ; npm audit --omit=dev a montré que swagger-jsdoc (production) les apporte |
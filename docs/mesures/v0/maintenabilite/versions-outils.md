# Versions, commandes et empreintes — maintenabilité V0

Cible : tag `v0-baseline`, commit `df92883`, analysé sous **Windows** (PowerShell 5.1) dans un worktree `pfe-v0`.

| Outil | Version | Commande |
|---|---|---|
| Lizard | 1.26.1 (pip) | `lizard -l javascript -x "./node_modules/*" -x "./storage/*" .` (+ `--csv`) |
| jscpd | 5.4.3 | `npx jscpd . --ignore "**/node_modules/**,**/storage/**" --reporters json,console --output ..\mesures-v0\jscpd` |
| Madge | 8.0.0 | `npx madge --extensions js --json .` et `npx madge --circular --extensions js --exclude "node_modules" .` |
| Couplage | script `madge-couplage.py` | `python ..\mesures-v0\madge-couplage.py` (Python 3.13) |
| Classes / héritage | git | `git grep -n -E "^\s*class " -- "*.js"` ; `git grep -n "extends" -- "*.js"` |
| SonarQube | serveur 9.9.8.100196 | scan commun d'Emna (`sonar-summary-v0.json`) |
| Node | 22.19.0 | |

Empreinte du graphe Madge (fichier produit chez Mahran) : 8136 octets, SHA-256 `65E85BE046F6701236E2975D904180C80924B7478513830EC91B859064390CF9`.
Recalculer avant archivage : `Get-FileHash ..\mesures-v0\madge-graph.json -Algorithm SHA256`.

Notes : les fichiers produits par `>` sous PowerShell 5.1 sont en UTF-16 (graphe Madge, Lizard, `madge-circular.txt`). Le script de couplage gère cet encodage.

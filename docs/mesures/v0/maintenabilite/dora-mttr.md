# DORA — Temps de rétablissement (MTTR) — V0

**Responsable :** Mahran · **Source :** historique du dépôt d'origine `inesCherif/pfe-backend-2026` (97 commits, 2025-10-19 → 2025-12-07)
**Fichiers bruts :** `historique-origine.txt`, `commits-fix.txt`

## Règle écrite
- **Incident** : défaut bloquant documenté (message de commit, issue ou PR) avec une date de constat.
- **Détection** : date de ce constat documenté.
- **Rétablissement** : date du commit ou de la fusion qui corrige.
- **MTTR** = moyenne de (rétablissement − détection). Aucune date de détection n'est déduite.

## Constat
- `git log --all -i --grep="fix"` renvoie 26 lignes : **11 fusions** (Merge pull request / Merge branch) et **15 commits de correction**.
- Aucun de ces messages ne porte de date de détection distincte : pas d'issue, pas de ticket, pas de description d'incident. Seule la date de correction est connue.
- Plusieurs corrections décrivent un défaut réel (import du modèle de rapport, `OverwriteModelError` sur `Sprint`, création d'un second sprint impossible), mais on ne sait pas depuis quand ni pour combien de temps ils bloquaient.
- Un rapprochement non vérifié : trois commits « fixed import … report model » se suivent le 2025-12-06 entre 22:46 et 22:53. Cela suggère des corrections en chaîne, pas une durée d'indisponibilité.

## Résultat V0
| Indicateur | Valeur | Justification |
|---|---|---|
| MTTR | **N/A** | Dates de détection non documentées ; seules les dates de correction existent. |

Limite : l'historique d'origine peut ne pas être identique à `df92883` (arbre non comparé dans ce document). À préciser avec Emna le commit de départ de la baseline.

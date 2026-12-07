# D1 — Validation individuelle des seuils qualité

- **Responsable :** Oumayma Jouini
- **Projet :** PFE Tracker Backend
- **Phase DMAIC :** Define
- **Date :** 05/12/2026
- **Statut :** Validation individuelle effectuée

## 1. Décision

Oumayma confirme les seuils proposés pour les indicateurs de son périmètre.

## 2. Seuils confirmés

### Fiabilité et performance

| Indicateur | Seuil confirmé | Condition |
|---|---|---|
| REL-MAT-01 | 100 % | Réussite des scénarios API valides |
| REL-MAT-02 | 100 % | Démarrage sous Linux ; mesure V0 sans patch |
| REL-SQ-01 | 0 bug, note A | Résultat Sonar |
| REL-AV-01 | 100 % | Disponibilité dans les conditions du protocole |
| REL-TF-01 | 100 % | Aucune erreur HTTP 500 évitable |
| REL-RC-01 | ≤ 60 secondes | Applicable uniquement si une récupération automatique existe |
| PERF-1 | P95 ≤ 120 % de V0 | Comparaison dans des conditions de test comparables |

### Qualité en utilisation

| Indicateur | Seuil confirmé | Condition |
|---|---|---|
| UTI-1 | ≥ 90 % | Taux de réussite des tâches |
| UTI-2 | Pas de dégradation par rapport à V0 | Comparaison des durées |
| UTI-3 | SUS ≥ 68 et clarté des erreurs ≥ 4/5 | Réponses de participants réels |
| UTI-4 | 0 accès non autorisé et 0 perte de données | Selon les scénarios de vérification |
| UTI-5 | 5 participants, 3 profils représentés | Couverture des profils utilisateurs |

## 3. Réserves et conditions

- Les seuils constituent des cibles qualité et non des résultats de mesure déjà obtenus.
- Les indicateurs nécessitant une fonctionnalité inexistante ou un mécanisme non disponible sont déclarés N/A avec justification.
- Le seuil de récupération de 60 secondes ne s'applique que si un mécanisme de récupération automatique est prévu.
- Les résultats SUS simulés ne sont pas considérés comme des réponses utilisateurs réelles.
- Les mesures V0 restent distinctes des mesures réalisées sur la branche de travail.
- Cette validation est individuelle. La validation collective du contrat reste à confirmer avec les autres membres et l'encadrement.

## 4. Décision finale

Les seuils ci-dessus sont acceptés par Oumayma Jouini pour son périmètre de travail. Leur validation collective et leur application dans les phases suivantes restent soumises aux conditions précisées.

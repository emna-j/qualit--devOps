# Mesure du délai commit → intégration

## 1. Objectif

Évaluer le délai entre la création d'un commit et son intégration dans la branche principale, à partir de l'historique Git de la PR #8.

## 2. Périmètre

- Branche étudiée : feature/oumayma-measure
- Commit de fusion : 4060add297617556062b331db487d176eac266f1
- Date de fusion : 2026-12-04 19:00:19 +01:00
- Nombre de commits étudiés : 3

## 3. Résultats

| Commit | Date du commit | Délai jusqu'à la fusion | Sujet |
|---|---|---:|---|
| 2e1fd6ba | 2026-12-04 18:30:42 | 29:37 | docs: prepare quality measurement deliverables |
| 6d11a1ad | 2026-12-04 18:47:08 | 13:11 | docs: define reliability quality model |
| f62ae2a1 | 2026-12-04 18:54:52 | 05:27 | docs: define reliability measurement plan |

- Délai moyen : **16 min 5 s**
- Délai médian : **13 min 11 s**

## 4. Interprétation

Cette mesure représente le délai entre le commit et son intégration dans la branche principale. Elle permet d'observer la rapidité d'intégration du travail étudié.

## 5. Limites méthodologiques

Cette mesure n'est pas le Lead Time for Changes DORA au sens strict. Celui-ci mesure le délai entre le commit et le déploiement réussi en production.

Le dépôt inspecté ne fournit pas de preuve horodatée de déploiement en production. Le délai commit → intégration est donc utilisé uniquement comme indicateur proxy. Il ne doit pas être interprété comme un délai de livraison en production.

L'échantillon est limité aux commits de cette contribution et ne permet pas de caractériser la performance globale de l'équipe.

## 6. Source et reproductibilité

- Source : historique Git local.
- Commit de fusion : 4060add297617556062b331db487d176eac266f1
- Commande de référence : git log --all --date=iso-strict.
- Aucun commit, push ou changement de code applicatif n'a été effectué par ce calcul.

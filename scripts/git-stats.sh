#!/usr/bin/env bash
set -euo pipefail

echo "=== 1. Commits par auteur (hors merges) ==="
git shortlog -sn --no-merges || true

echo ""
echo "=== 2. Part de commits conventionnels (hors merges) ==="
# Types autorisés dans le plan : feat, fix, refactor, test, ci, docs, chore
PATTERN="^(feat|fix|refactor|test|ci|docs|chore)(\([^)]+\))?!?: .+"
TOTAL_COMMITS=$(git log --no-merges --pretty=format:"%s" | wc -l | tr -d ' ')
CONV_COMMITS=$(git log --no-merges --pretty=format:"%s" | grep -E "$PATTERN" | wc -l | tr -d ' ')

if [ "$TOTAL_COMMITS" -gt 0 ]; then
  RATIO=$(awk "BEGIN { printf \"%.2f\", ($CONV_COMMITS / $TOTAL_COMMITS) * 100 }")
  echo "Commits conventionnels : $CONV_COMMITS / $TOTAL_COMMITS (${RATIO}%)"
else
  echo "Aucun commit trouvé."
fi

echo ""
echo "=== 3. Pull Requests par auteur et relectures (via GitHub CLI gh) ==="
if command -v gh >/dev/null 2>&1; then
  if gh auth status >/dev/null 2>&1; then
    PR_JSON=$(gh pr list --state all --limit 200 --json number,title,state,author,reviews 2>/dev/null || echo "")
    if [ -n "$PR_JSON" ] && [ "$PR_JSON" != "[]" ]; then
      if command -v jq >/dev/null 2>&1; then
        echo "-- PR par auteur --"
        echo "$PR_JSON" | jq -r '.[].author.login // "inconnu"' | sort | uniq -c | sort -nr

        echo ""
        echo "-- Relectures (reviews) par reviewer --"
        echo "$PR_JSON" | jq -r '.[].reviews[]? | "\(.author.login // "inconnu") (\(.state))"' | sort | uniq -c | sort -nr
      else
        echo "jq n'est pas installé. Résumé brut des PR :"
        echo "$PR_JSON"
      fi
    else
      echo "Aucune PR trouvée ou dépôt non lié à GitHub."
    fi
  else
    echo "gh n'est pas authentifié (lance 'gh auth login' pour inclure les stats PR/reviews)."
  fi
else
  echo "GitHub CLI ('gh') non installé : seules les statistiques Git locales ont été affichées."
fi
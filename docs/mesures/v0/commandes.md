# Commandes exécutées — État initial de sécurité (v0)

Commandes lancées dans le cadre de l'état initial de sécurité (v0).

## 1. Identité du commit et état du dépôt

```bash
git rev-parse HEAD
git status
```

Résultat :
- Commit analysé : `df92883b4dcda14fa0e98e04ef31ef2eedebcd87`
- Branche : `feature/security-baseline`
- Fichiers non suivis présents avant l'analyse : `docs/`

## 2. Installation propre des dépendances

```bash
npm ci
```

Sortie : installation de 180 packages, audit de 181 packages.
11 vulnérabilité(s) signalée(s) après l'installation (1 moderate, 8 high, 2 critical).

## 3. Audit des dépendances (JSON)

```bash
npm audit --json > docs/mesures/v0/npm-audit-v0.json
```

- Code de sortie : 1 (npm audit retourne un code d'erreur lorsque des
  vulnérabilités sont détectées ; cela est normal et attendu).
- Fichier généré : `docs/mesures/v0/npm-audit-v0.json`

## 4. Audit des dépendances (texte)

```bash
npm audit > docs/mesures/v0/npm-audit-v0.txt
```

- Code de sortie : 1 (comportement normal en cas de vulnérabilités).
- Fichier généré : `docs/mesures/v0/npm-audit-v0.txt`

## 5. Analyse des secrets avec Gitleaks

```bash
docker run --rm -v "$(pwd):/repo" zricethezav/gitleaks:latest detect \
  --source /repo \
  --report-format json \
  --redact \
  > docs/mesures/v0/gitleaks-v0.json
```

- **Non exécuté.**
- Motivation : Docker n'est pas fonctionnel dans cet environnement
  (le daemon ne répond pas) et le binaire `gitleaks` n'est pas installé.
- Conformément aux consignes, aucune installation n'a été effectuée.
- Conséquence : aucun rapport Gitleaks n'a été généré.
  Le fichier `docs/mesures/v0/gitleaks-v0.json` n'existe pas.

---

## Commentaires

- L'audit npm a été réalisé après `npm ci` pour garantir que les
  vulnérabilités détectées correspondent aux dépendances réellement
  installées (et non à un état de `node_modules` précédent).
- Le code de sortie 1 de `npm audit` a été conservé volontairement :
  il documente le fait que des vulnérabilités ont été trouvées.

---

## Gitleaks (v8.30.1)

```bash
gitleaks detect --source . --redact --report-format json --report-path docs\mesures\v0\gitleaks-v0.json --verbose
```

Résultat : 1 commit scanné, environ 490 Ko, aucune fuite détectée (code de sortie 0).


---

## npm audit - production uniquement

```bash
npm audit --omit=dev > docs\mesures\v0\npm-audit-prod-v0.txt
```

Résultat : 10 vulnérabilités (1 modérée, 7 hautes, 2 critiques). Seul picomatch, qui provient de nodemon (outil de développement), disparaît de la liste.
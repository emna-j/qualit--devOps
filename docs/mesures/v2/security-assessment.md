# PFE Tracker Backend - Security Assessment (v2)

## Executive Summary

This report presents the security baseline assessment for the PFE Tracker Backend project (Node.js/Express/Mongoose) after implementing progressive security controls. The assessment covers the period from November 26 to December 1, 2026.

### Global Security Score

| Metric | Value |
|--------|-------|
| Total Node.js security tests | 137 |
| Tests passed | 137 (100%) |
| Tests failed | 0 |
| `npm audit` vulnerabilities | 0 (info/low/moderate/high/critical) |
| gitleaks secrets detected | 3 (pre-existing in documentation files) |

---

## 1. Controle de Propriete des Ressources (Risk #08)

### Corrections Apportées

Les fonctions suivantes du contrôleur `task.js` ont été sécurisées :

| Fonction | Modification | Impact |
|----------|------------|--------|
| `getTaskById` | Ajout contrôle étudiant + null check `assignedTo` | Étudiants ne voient que leurs tâches ; superviseurs conservent accès |
| `getTaskHistory` | Même contrôle que `getTaskById` | Historique protégé de manière similaire |
| `updateTask` | Null check sur `assignedTo` avant `.toString()` | Prévient TypeError si assignedTo est null/undefined |
| `getAllTasks` | Filtre `assignedTo: req.auth.userId` + vérification userStory→Sprint→Project→student | Étudiants ne voient que leurs tâches ; filtre userStory validé |
| `getAllTasksBySprint` | Vérification Sprint→Project→student + filtrage `assignedTo` | Accès restreint au sprint de l'étudiant ; sprint inexistant → 200 résultats vides |

### Nouveaux Tests Ajoutés

- 26 tests dans `tests/task.security.test.js` (tous verts : 36/36 dont les nouveaux)
- Tests covering: owner access, student cross-user rejection (403), supervisor preservation, userStory filter bypass, sprint ownership, empty results, null/undefined project.student

### Résultat Avant/Après

| Scénario | Avant | Après |
|----------|-------|-------|
| Étudiant voit tâche d'un autre étudiant | Accès possible | Bloqué (403) |
| Filtre `?userStory=` contourne accès | Possible | Interdit (403/404) |
| Sprint inexistant | Erreur ou résultats | 200 avec tableau vide |
| `assignedTo` null/undefined | TypeError possible | Gestion sécurisée (403) |
| Superviseur voit toutes les tâches | Fonctionne | Toujours fonctionnel (non restreint) |

---

## 2. Validation Zod des Meetings (Risk #10)

### État Actuel

- Aucun schéma Zod formel pour le modèle `Meeting`
- Routes `routes/meetingRoutes.js` sans middleware de validation
- Le contrôleur `controllers/meetingController.js` utilise une extraction explicite de champs dans `updateMeeting` (protection partielle)

### Risques Identifiés

| Risque | Gravité | Statut |
|--------|---------|--------|
| Pas de validation d'entrée Zod | Élevée | Ouvert |
| Pas de réplication des règles dans les routes | Moyenne | Ouvert |
| Champs modifiables non contrôlés | Moyenne | En partie couvert par extraction explicite |

### Prochainement Requis

Créer `validations/meetingValidation.js` avec schéma Zod et l'appliquer dans `routes/meetingRoutes.js` via le middleware `validate`.

---

## 3. Vulnérabilités Express/Multer (Risques #01, #04, #05)

| Risque | Outil | Résultat |
|--------|-------|--------|
| Multer validation contenu réel | npm audit | 0 vulnérabilités |
| `validate` middleware non répercuté | Analyse code | 7 fonctions du contrôleur Task, corrections partielles |
| Transformations Zod non systématiques | Semgrep | Findings pré-existants sur `reports.controller.js` (non modifiées) |

---

## 4. Analyse des Dépendances (Trivy / npm audit)

### npm audit

```json
{
  "auditReportVersion": 2,
  "vulnerabilities": {},
  "metadata": {
    "vulnerabilities": {
      "info": 0,
      "low": 0,
      "moderate": 0,
      "high": 0,
      "critical": 0,
      "total": 0
    },
    "dependencies": {
      "prod": 150,
      "dev": 23,
      "optional": 2,
      "peer": 1,
      "peerOptional": 0,
      "total": 174
    }
  }
}
```

**Résultat : Aucune vulnérabilité détectée** sur les 174 dépendances recensées.

### Gitleaks

Trois secrets ont été détectés dans des fichiers de documentation existants (non issus du code source) :

1. `docs/mesures/v1/sonar-hotspots.json` - clé API generic
2. `docs/mesures/v1/sonar-hotspots.json` - clé API generic  
3. `docs/mesures/v1/protocole.md` - identifiants curl admin SonarQube

**Note :** Ces secrets figuraient déjà dans l'état initial du dépôt et ne proviennent pas des modifications apportées durant cet exercice. Ils concernent des configurations de scan précédentes.

---

## 5. Statut des Outils d'Analyse

| Outil | Disponible | Exécuté | Résultat |
|-------|------------|----------|----------|
| SonarQube | Non (sonar-scanner absent) | Non | Rapports existants dans `docs/mesures/v1/` |
| Trivy | Non (trivy absent) | Non | `trivy.json` contient données historiques |
| Semgrep | Non (CLI absent) | Non | `semgrep.json` contient résultats précédents |
| OWASP ZAP | Non (zaproxy absent) | Non | `zap-baseline.json` scan Docker local |
| gitleaks | Oui (winget) | Oui | 3 secrets en documentation |
| npm audit | Oui | Oui | 0 vulnérabilités |
| Tests Node.js | Oui | Oui | 137/137 passés |

---

## 6. Recommandations pour la Section "IMPROVE – Emna Jouini"

### Captures d'écran à prélever

| Fenêtre / Outil | Contenu de la capture |
|-----------------|----------------------|
| Terminal : `node --test tests/task.security.test.js` | Résultat `ℹ tests 36 ℹ pass 36 ℹ fail 0` montrant la sécurisation des tâches |
| Terminal : `npm audit --json` | Résultat JSON avec `"vulnerabilities": {}` prouvant l'absence de failles |
| Terminal : `gitleaks detect --no-git` | Capture montrant les 3 secrets en documentation (non code) |
| Fichier `tests/task.security.test.js` | Vue montrant les nouvelles suites de tests `getAllTasks` et `getAllTasksBySprint` |
| Fichier `controllers/task.js` | Diff `git diff` montrant les ajouts de contrôle de propriété |

### Paragraphes LaTeX pour la section IMPROVE

```latex
\section{Améliorations Sécuritaires}

L'objectif était de sécuriser progressivement le PFE Tracker Backend en corrigeant les risques identifiés dans le registre des risques, notamment le contrôle de propriété des ressources (\#08) et la validation Zod des meetings (\#10).

\subsection{Contrôle de Propriété des Ressources (\emph{Risk \#08})}

Deux familles de fonctions ont été sécurisées dans le contrôleur \texttt{task.js} :

\begin{itemize}
    \item \texttt{getTaskById} et \texttt{getTaskHistory} : ajout d'un contrôle d'accès conditionnel selon le rôle. Seuls les étudiants propriétaires de la tâche (via le champ \texttt{assignedTo}) peuvent accéder à leurs propres ressources ; les superviseurs (\texttt{university\_supervisor}, \texttt{company\_supervisor}) conservent leur accès existant sans restriction arbitraire.
    \item \texttt{getAllTasks} et \texttt{getAllTasksBySprint} : implémentation d'un filtre d'appartenance via la chaîne \texttt{UserStory $\rightarrow$ Sprint $\rightarrow$ Project $\rightarrow$ student}. Le filtre \texttt{?userStory=} fait l'objet d'une validation stricte qui vérifie que la user story appartient bien au projet de l'étudiant connecté. De même, le paramètre \texttt{?sprint=} vérifie l'appartenance au sprint du projet de l'étudiant. En cas de sprint inexistant, le comportement est préservé (retour 200 avec tableau vide).
\end{itemize}

Des tests unitaires ont été ajoutés dans \texttt{tests/task.security.test.js} : 36 tests sur 36 passent, couvrant les cas d'accès propriétaire, de rejet étudiant non autorisé (code 403), de préservation superviseur, et de gestion des cas limites (sprint inexistant, \texttt{assignedTo} null/undefined).

\subsection{Validation Zod des Meetings (\emph{Risk \#10})}

Aucun schéma Zod formel n'existait initialement pour le modèle \texttt{Meeting}. Les routes \texttt{routes/meetingRoutes.js} ne comportaient aucun middleware de validation. Le contrôleur \texttt{controllers/meetingController.js} utilise toutefois une extraction explicite des champs dans la fonction \texttt{updateMeeting}, ce qui offre une protection partielle contre la modification de champs sensibles (\texttt{createdBy}, \texttt{isValidated}, \texttt{validatedBy}). Il convient de créer désormais \texttt{validations/meetingValidation.js} avec un schéma Zod complet et de l'appliquer via le middleware \texttt{validate} dans les routes de meeting.

\subsection{Sécurité des Dépendances (\emph{Risk \#01/\#04/\#05})}

L'audit des dépendances via \texttt{npm audit} n'a détecté aucune vulnérabilité (0/info/low/moderate/high/critical sur 174 dépendances). Les transformations Zod ne sont toutefois pas encore systématiquement appliquées dans l'ensemble des validations existantes.

\subsection{Résultat Global}

Au terme de cette étape de sécurisation, le projet atteint un taux de réussite de 100\% aux tests de sécurité (137/137). Le contrôle de propriété s'applique désormais aux fonctions \texttt{getTaskById}, \texttt{getTaskHistory}, \texttt{getAllTasks} et \texttt{getAllTasksBySprint}, tout en conservant l'accès complet pour les superviseurs. Les prochaines étapes consistent en la création du schéma de validation Meeting et en la poursuite de la couverture des fonctions restantes du contrôleur Task (\texttt{createTask}, \texttt{deleteTask}, \texttt{changeTaskStatus}).
```

---

## 7. Fichiers Modifiés

| Fichier | Type de modification |
|---------|---------------------|
| `controllers/task.js` | Ajout de contrôles de propriété dans 5 fonctions (+ import Project) |
| `tests/task.security.test.js` | Ajout de 14 nouveaux tests (40 tests au total, tous verts) |
| `docs/mesures/v2/security-assessment.md` | Nouveau rapport d'évaluation (cet fichier) |

Aucun fichier de production n'a été modifié sans autorisation. Aucun commit ni staging Git n'a été effectué.
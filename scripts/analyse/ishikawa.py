#!/usr/bin/env python3
"""Génère les trois diagrammes d'Ishikawa (docs/analyse/ishikawa-*.png).
[V] = cause vérifiée (preuve citée) ; [H] = hypothèse à confirmer."""
import textwrap
from pathlib import Path
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

OUT = Path(__file__).resolve().parents[2] / "docs/analyse"
NAVY, ORANGE = "#1F3864", "#B45F06"

D = {
 "ishikawa-1-controle-acces": {
  "effet": "Contrôle d'accès et authentification insuffisants\n(SEC-A1/A2 et réunions/validations vérifiés dans le code ; C1, I1 à tester)",
  "racine": "Cause racine retenue : aucune revue ni test d'autorisation automatisé (PR fusionnées en 2 min, médiane), avec une autorisation écrite route par route par des équipes parallèles. "
            "Pratiques DevOps : PR relues, tests Supertest, CI avec npm audit / Semgrep / Gitleaks.",
  "bones": {
   "Méthodes": [("V", "Autorisation écrite route par route par 4 équipes (README) : 12 contrôles de propriété copiés dans 5 contrôleurs"), ("H", "Aucune revue visible : 20 PR, délai médian premier commit → fusion 2 min 10 s")],
   "Outils": [("V", "Aucun test d'autorisation automatisé (tests = Postman, README)"), ("V", "Aucune CI : ni npm audit, ni Semgrep, ni Gitleaks automatiques")],
   "Personnes": [("H", "Pas de responsable transversal authentification / sécurité"), ("H", "Compétences sécurité inégales entre équipes de fonctionnalités")],
   "Environnement": [("V", "76 des 97 commits (78 %) dans la dernière semaine, 1er-7 déc (git log)"), ("H", "Priorité donnée aux fonctionnalités sur la sécurité")],
   "Mesure": [("V", "Sonar : note A, 0 vulnérabilité ; Semgrep : 0 finding, alors que 2 risques critiques et 4 élevés sont relevés à la revue"), ("V", "Constats établis par lecture du code ; aucun test dynamique d'autorisation sur v0")],
   "Code / architecture": [("V", "userValidation.js:12 accepte le rôle d'encadrant ; userStory.js : 5 routes sans JWT ; meetingController.js : find() sans filtre, 3 opérations par id sans contrôle de propriété"), ("V", "Aucun middleware de propriété : auth.js ne contrôle que le rôle")]}},
 "ishikawa-2-fiabilite": {
  "effet": "Défauts de fiabilité non détectés avant livraison\n(A-01 démarrage Linux ; A-02/A-03 HTTP 500)",
  "racine": "Cause racine retenue : aucun contrôle automatique exécuté sur un environnement Linux reproductible avant la livraison. "
            "Pratiques DevOps : CI, tests automatisés, Docker, /health et smoke test.",
  "bones": {
   "Méthodes": [("V", "Seul fichier de test supprimé 2 jours après son ajout (24 → 26/10, dd13c1b) ; ensuite Postman (README)"), ("V", "Aucune CI : aucun dossier .github dans l'historique")],
   "Outils": [("V", "npm test = placeholder ; aucun framework ni c8 déclaré"), ("V", "Aucun /health ni smoke test")],
   "Personnes": [("V", "L'import sprint.js est écrit par un autre auteur que Sprint.js (9541662 / 63e670a)"), ("H", "Développement sur un système de fichiers insensible à la casse (non confirmé)")],
   "Environnement": [("V", "Exécution locale uniquement : aucun Dockerfile ni Linux de référence"), ("V", "76 des 97 commits dans la dernière semaine : peu de temps pour tester")],
   "Mesure": [("V", "Sonar annonce 0 bug et la note A malgré le crash au démarrage"), ("V", "Gate Sonar way Passed avec 0 % de couverture")],
   "Code / architecture": [("V", "utils/report.js importe ../models/sprint.js (fichier Sprint.js)"), ("V", "errorHandler.js ne traite pas les erreurs JWT : elles retombent en 500")]}},
 "ishikawa-3-maintenabilite": {
  "effet": "Maintenabilité dégradée : duplication et module surdimensionné\n(validateur ×4, contrôles ×12, report.js 935 lignes, fonction CCN 19)",
  "racine": "Cause racine retenue : ni revue de code, ni composant partagé ni convention imposée aux équipes parallèles. "
            "Pratiques DevOps : PR relues, refactoring ciblé, gate Sonar / jscpd / Lizard.",
  "bones": {
   "Méthodes": [("V", "Le README prescrit un fichier de validation par équipe ; 4 copies écrites par 4 auteurs entre le 26/10 et le 05/12"), ("H", "Pas de revue pour détecter le copier-coller")],
   "Outils": [("V", "Aucun linter ni framework de test déclaré (TST-3 : non)"), ("V", "Sonar 0 % de duplication vs jscpd 1,65 % : aucun gate n'arbitre")],
   "Personnes": [("H", "4 équipes sans propriétaire des utilitaires communs"), ("H", "Réutilisation par copie plutôt que par module partagé")],
   "Environnement": [("V", "76 des 97 commits dans la dernière semaine (1er-7 déc)"), ("H", "Pression de livraison : copier plutôt que refactorer")],
   "Mesure": [("V", "Lizard : CCN moyen 2,4 et 1 seule fonction > 15 : la taille (352 et 287 NLOC), pas la complexité, est le vrai défaut"), ("V", "Duplication sous le seuil de détection Sonar alors que jscpd relève 8 clones")],
   "Code / architecture": [("V", "mongoIdSchema défini dans 4 fichiers de validation"), ("V", "report.js : 935 lignes en 3 commits d'un seul auteur, 2 fonctions = 75 % du fichier ; ValidationController.js : CCN 19")]}}
}

def draw(name, d):
    fig, ax = plt.subplots(figsize=(16, 9.2))
    ax.set_xlim(0, 16); ax.set_ylim(-4.9, 4.9); ax.axis("off")
    ax.annotate("", xy=(12.55, 0), xytext=(0.3, 0), arrowprops=dict(arrowstyle="-|>", lw=2.2, color=NAVY))
    ax.text(14.2, 0, d["effet"], ha="center", va="center", fontsize=9.5, fontweight="bold", color="white",
            bbox=dict(boxstyle="round,pad=0.5", fc=NAVY, ec=NAVY), wrap=True)
    cats = list(d["bones"].items())
    xs = [4.3, 8.3, 12.3]
    for i, (cat, causes) in enumerate(cats):
        top = i < 3
        xb = xs[i % 3]
        sgn = 1 if top else -1
        ax.plot([xb - 1.0, xb], [sgn * 3.7, 0], color=NAVY, lw=1.8)
        ax.text(xb - 1.0, sgn * 4.1, cat, ha="center", va="center", fontsize=10, fontweight="bold", color=NAVY,
                bbox=dict(boxstyle="round,pad=0.25", fc="#EAF0F8", ec=NAVY))
        y = 3.3 if top else -1.0
        for tag, txt in causes:
            wrapped = textwrap.fill(f"[{tag}] {txt}", 42)
            n = wrapped.count("\n") + 1
            h = 0.30 * n
            yc = y - h / 2
            edge = xb - min(abs(yc), 3.7) / 3.7 - 0.15
            ax.text(edge, y, wrapped, ha="right", va="top", fontsize=8.6,
                    color=NAVY if tag == "V" else ORANGE)
            y -= h + 0.5
    ax.text(0.3, -4.75, textwrap.fill(d["racine"], 150), ha="left", va="bottom", fontsize=8.2, style="italic", color="#333")
    ax.text(15.9, 4.75, "[V] cause vérifiée (preuve citée)   [H] hypothèse à confirmer", ha="right", va="top", fontsize=8, color="#444")
    fig.tight_layout()
    fig.savefig(OUT / f"{name}.png", dpi=130)
    plt.close(fig)

for n, d in D.items():
    draw(n, d)
    print("ok", n)

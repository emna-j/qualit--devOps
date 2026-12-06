#!/usr/bin/env python3
"""Pareto des défauts : score = somme(fréquence x poids de gravité) par motif, deux barèmes.
Usage : python3 scripts/analyse/pareto.py   (écrit pareto-resultats*.csv et pareto*.png dans docs/analyse/)
Les lignes de gravité 'a_ventiler' (code smells Sonar) sont exclues tant qu'elles ne sont pas ventilées.
Ordre des ex aequo : ordre d'apparition du motif dans pareto-donnees.csv."""
import csv
from pathlib import Path
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

A = Path(__file__).resolve().parents[2] / "docs/analyse"
BAREMES = {"A": {"low": 1, "medium": 2, "high": 3, "critical": 4},
           "B": {"low": 1, "medium": 3, "high": 9, "critical": 27}}

def lire():
    with open(A / "pareto-donnees.csv", encoding="utf-8", newline="") as f:
        return [r for r in csv.DictReader(f) if r["severite"] in BAREMES["A"]]

def calcul(rows, bareme):
    sc, fr = {}, {}
    for r in rows:
        sc[r["motif"]] = sc.get(r["motif"], 0) + int(r["frequence"]) * BAREMES[bareme][r["severite"]]
        fr[r["motif"]] = fr.get(r["motif"], 0) + int(r["frequence"])
    tot = sum(sc.values()); cum = 0; out = []
    for m in sorted(sc, key=lambda k: -sc[k]):      # tri stable
        cum += sc[m]
        out.append((bareme, m, fr[m], sc[m], round(100 * sc[m] / tot, 1), round(100 * cum / tot, 1)))
    return out

def tracer(res, titre, fichier):
    fig, axes = plt.subplots(1, 2, figsize=(15, 6))
    for ax, b in zip(axes, "AB"):
        d = [r for r in res if r[0] == b]
        ax.bar(range(len(d)), [r[3] for r in d], color="#1f3864")
        ax.set_xticks(range(len(d))); ax.set_xticklabels([r[1] for r in d], rotation=40, ha="right", fontsize=8)
        ax.set_ylabel("Score (fréquence × poids)"); ax.set_title(f"Barème {b}")
        ax2 = ax.twinx(); ax2.plot(range(len(d)), [r[5] for r in d], "o-", color="#c55a11")
        ax2.axhline(80, ls="--", color="grey", lw=1); ax2.set_ylim(0, 105); ax2.set_ylabel("Cumul (%)")
    fig.suptitle(titre); fig.tight_layout(); fig.savefig(A / fichier, dpi=130); plt.close(fig)

def ecrire(res, fichier):
    with open(A / fichier, "w", encoding="utf-8", newline="") as f:
        w = csv.writer(f); w.writerow(["bareme", "motif", "frequence", "score", "part_pct", "cumul_pct"]); w.writerows(res)

if __name__ == "__main__":
    rows = lire()
    for nom, sel, png in (("pareto-resultats.csv", rows, "pareto.png"),
                          ("pareto-resultats-mesure-seule.csv", [r for r in rows if r["confiance"] == "mesuré"], "pareto-mesure-seule.png")):
        res = calcul(sel, "A") + calcul(sel, "B")
        ecrire(res, nom)
        tracer(res, "Pareto des défauts — " + ("toutes lignes (hors code smells Sonar)" if "mesure" not in nom else "lignes mesurées seules"), png)
        print(nom, "ok")

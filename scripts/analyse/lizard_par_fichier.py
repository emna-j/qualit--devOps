#!/usr/bin/env python3
"""Agrège la sortie Lizard V0 (CSV UTF-16 produit sous PowerShell 5.1) par fichier.
Entrée  : docs/mesures/v0/maintenabilite/lizard.csv  (lizard --csv, sans en-tête)
Sortie  : docs/analyse/lizard-par-fichier.csv  et  docs/analyse/lizard-synthese.json
Usage   : python3 scripts/analyse/lizard_par_fichier.py
Colonnes Lizard : nloc, ccn, token, param, length, location, fichier, fonction, nom long, début, fin."""
import csv, io, json, statistics
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "docs/mesures/v0/maintenabilite/lizard.csv"
OUT = ROOT / "docs/analyse"


def lire():
    raw = SRC.read_bytes()
    texte = raw.decode("utf-16") if raw[:2] in (b"\xff\xfe", b"\xfe\xff") else raw.decode("utf-8-sig")
    fns = []
    for r in csv.reader(io.StringIO(texte)):
        if len(r) < 11:
            continue
        fns.append({"nloc": int(r[0]), "ccn": int(r[1]), "length": int(r[4]),
                    "fichier": r[6].replace("\\", "/").lstrip("./"), "fonction": r[7],
                    "debut": int(r[9]), "fin": int(r[10])})
    return fns


def main():
    fns = lire()
    par = {}
    for f in fns:
        par.setdefault(f["fichier"], []).append(f)
    lignes = []
    for fic, l in par.items():
        lignes.append([fic, len(l), sum(x["nloc"] for x in l), round(statistics.mean(x["ccn"] for x in l), 1),
                       max(x["ccn"] for x in l), max(x["nloc"] for x in l),
                       sum(x["ccn"] > 10 for x in l), sum(x["ccn"] > 15 for x in l), sum(x["nloc"] > 50 for x in l)])
    lignes.sort(key=lambda r: (-r[7], -r[4], -r[5], r[0]))
    with open(OUT / "lizard-par-fichier.csv", "w", encoding="utf-8", newline="") as fh:
        w = csv.writer(fh)
        w.writerow(["fichier", "fonctions", "nloc_fonctions", "ccn_moyen", "ccn_max", "nloc_max_fonction",
                    "fonctions_ccn_sup_10", "fonctions_ccn_sup_15", "fonctions_nloc_sup_50"])
        w.writerows(lignes)
    n = len(fns)
    synthese = {
        "fonctions": n,
        "nloc_total_fonctions": sum(f["nloc"] for f in fns),
        "ccn_moyen": round(statistics.mean(f["ccn"] for f in fns), 2),
        "ccn_max": max(f["ccn"] for f in fns),
        "ANA-1_fonctions_ccn_sup_15": [f"{f['fichier']} ({f['fonction']}, CCN {f['ccn']}, lignes {f['debut']}-{f['fin']})" for f in fns if f["ccn"] > 15],
        "ANA-1_fonctions_ccn_sup_10": sum(f["ccn"] > 10 for f in fns),
        "ANA-1_part_ccn_inf_10_pct": round(100 * sum(f["ccn"] <= 10 for f in fns) / n, 1),
        "ANA-2_fonctions_nloc_sup_50": [f"{f['fichier']} ({f['fonction']}, {f['nloc']} NLOC)" for f in fns if f["nloc"] > 50],
        "ANA-2_part_nloc_inf_50_pct": round(100 * sum(f["nloc"] <= 50 for f in fns) / n, 1),
    }
    rep = [f for f in fns if f["fichier"] == "utils/report.js"]
    synthese["report_js_nloc_fonctions"] = sum(f["nloc"] for f in rep)
    synthese["report_js_deux_plus_grandes_nloc"] = sum(sorted((f["nloc"] for f in rep), reverse=True)[:2])
    (OUT / "lizard-synthese.json").write_text(json.dumps(synthese, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(synthese, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()

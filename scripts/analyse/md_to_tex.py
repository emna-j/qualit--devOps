#!/usr/bin/env python3
"""Convertit docs/rapport/analyze.md en docs/rapport/analyze.tex (chapitre pdfLaTeX à \\input dans le rapport).
Usage : python3 scripts/analyse/md_to_tex.py
Paquets requis dans le préambule du rapport : graphicx, float, booktabs, longtable, array, amssymb, pdflscape.
Les figures sont cherchées via \\analysefigdir (défini par \\providecommand, par défaut docs/analyse/)."""
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "docs/rapport/analyze.md"
DST = ROOT / "docs/rapport/analyze.tex"

LEGENDES = {
    "pareto.png": "Diagramme de Pareto des défauts (barèmes A et B, code smells Sonar exclus)",
    "pareto-mesure-seule.png": "Diagramme de Pareto, lignes produites par outil seules",
    "ishikawa-1-controle-acces.png": "Diagramme d'Ishikawa — contrôle d'accès et authentification insuffisants",
    "ishikawa-2-fiabilite.png": "Diagramme d'Ishikawa — défauts de fiabilité non détectés avant livraison",
    "ishikawa-3-maintenabilite.png": "Diagramme d'Ishikawa — maintenabilité dégradée",
}
LABELS = {"pareto.png": "fig:pareto", "pareto-mesure-seule.png": "fig:pareto-mesure",
          "ishikawa-1-controle-acces.png": "fig:ishikawa-1", "ishikawa-2-fiabilite.png": "fig:ishikawa-2",
          "ishikawa-3-maintenabilite.png": "fig:ishikawa-3"}

# Largeurs de colonnes selon le premier en-tête ; (police, paysage ?)
TABLES = {
    "Motif": ("\\small", False, ["p{5.2cm}", "r", "r", "r", "r", "r", "r", "r"], True),
    "Hypothèse": ("\\footnotesize", False, ["p{3.6cm}", "p{2.6cm}", "p{8.6cm}"], False),
    "Fichier / module": ("\\scriptsize", True, ["p{3.4cm}", "p{7.0cm}", "p{4.3cm}", "p{1.6cm}", "p{7.4cm}"], False),
    "Étape": ("\\footnotesize", False, ["p{1.9cm}", "p{7.0cm}", "p{3.2cm}", "p{3.4cm}"], False),
    "ID": ("\\tiny", True, ["p{0.7cm}", "p{2.3cm}", "p{4.6cm}", "p{4.6cm}", "p{4.2cm}", "p{4.0cm}", "p{1.3cm}", "p{0.7cm}"], False),
    "Action": ("\\scriptsize", False, ["p{1.2cm}", "p{4.8cm}", "p{6.0cm}", "p{2.2cm}"], False),
    "Élément": ("\\footnotesize", False, ["p{4.2cm}", "p{3.6cm}", "p{7.0cm}"], False),
}

UNI = {"→": "\\ensuremath{\\rightarrow}", "≥": "\\ensuremath{\\geq}", "≤": "\\ensuremath{\\leq}", "×": "\\ensuremath{\\times}",
       "≠": "\\ensuremath{\\neq}", "≈": "\\ensuremath{\\approx}", "\u00a0": "~", "\u202f": "\\,", "\u2011": "-", "\u2212": "-",
       "\u2009": "\\,", "\u200b": ""}


def esc(t):
    out = []
    for ch in t:
        if ch in UNI:
            out.append(UNI[ch])
        elif ch == "\\":
            out.append("\\textbackslash{}")
        elif ch in "&%$#_{}":
            out.append("\\" + ch)
        elif ch == "~":
            out.append("\\textasciitilde{}")
        elif ch == "^":
            out.append("\\textasciicircum{}")
        else:
            out.append(ch)
    return "".join(out)


def tt(code):
    s = esc(code)
    s = re.sub(r"([0-9a-f]{8})(?=[0-9a-f]{8})", r"\1\\allowbreak{}", s)
    for sep in ("/", "-", "\\_", ".", ":", ","):
        s = s.replace(sep, sep + "\\allowbreak{}")
    return "\\texttt{" + s + "}"


def inline(t):
    codes = []
    def keep(m):
        codes.append(tt(m.group(1)))
        return f"\x00{len(codes) - 1}\x00"
    t = re.sub(r"`([^`]+)`", keep, t)
    t = esc(t)
    t = re.sub(r"\*\*(.+?)\*\*", r"\\textbf{\1}", t)
    t = re.sub(r"(?<![\*\w])\*(?!\*)(.+?)(?<!\*)\*(?![\*\w])", r"\\emph{\1}", t)
    return re.sub(r"\x00(\d+)\x00", lambda m: codes[int(m.group(1))], t)


def split_row(line):
    cells = re.split(r"(?<!\\)\|", line.strip().strip("|"))
    return [c.strip().replace("\\|", "|") for c in cells]


def table(rows):
    head, body = rows[0], rows[2:]
    font, land, cols, small_num = TABLES.get(head[0], ("\\footnotesize", False, ["p{3cm}"] * len(head), False))
    colspec = "".join((">{\\raggedright\\arraybackslash}" + c) if c.startswith("p") else c for c in cols)
    out = []
    if land:
        out.append("\\begin{landscape}")
    out.append("{" + font)
    out.append("\\setlength{\\tabcolsep}{3pt}\\renewcommand{\\arraystretch}{1.15}")
    out.append("\\begin{longtable}{" + colspec + "}")
    hdr = " & ".join("\\textbf{" + inline(c) + "}" for c in head) + " \\\\"
    out += ["\\toprule", hdr, "\\midrule", "\\endfirsthead", "\\toprule", hdr, "\\midrule", "\\endhead",
            "\\bottomrule", "\\endfoot"]
    for r in body:
        r = (r + [""] * len(head))[:len(head)]
        out.append(" & ".join(inline(c) for c in r) + " \\\\")
        out.append("\\addlinespace[2pt]" if not small_num else "")
    out.append("\\end{longtable}")
    out.append("}")
    if land:
        out.append("\\end{landscape}")
    return "\n".join(x for x in out if x != "")


def figure(path):
    nom = Path(path).name
    leg = LEGENDES.get(nom, nom)
    return ("\\begin{figure}[H]\\centering\n\\includegraphics[width=\\linewidth,height=0.72\\textheight,keepaspectratio]{\\analysefigdir " + nom + "}\n"
            f"\\caption{{{esc(leg)}}}\\label{{{LABELS.get(nom, 'fig:' + nom)}}}\n\\end{{figure}}")


def convert(md):
    lines = md.splitlines()
    out = [
        "% Chapitre Analyze — généré par scripts/analyse/md_to_tex.py à partir de docs/rapport/analyze.md. Ne pas éditer à la main.",
        "% Paquets requis : graphicx, float, booktabs, longtable, array, amssymb, pdflscape.",
        "\\providecommand{\\analysefigdir}{docs/analyse/}",
        "",
    ]
    i = 0
    while i < len(lines):
        ln = lines[i]
        if not ln.strip() or ln.startswith(">"):
            i += 1
            continue
        if ln.startswith("# "):
            titre = re.sub(r"^Chapitre\s+\d+\s*[—-]\s*", "", ln[2:]).strip()
            out += ["\\chapter{" + inline(titre) + "}\\label{chap:analyze}", ""]
        elif ln.startswith("## "):
            out += ["\\section{" + inline(re.sub(r"^\d+\.\d+\s+", "", ln[3:]).strip()) + "}", ""]
        elif ln.startswith("### "):
            titre = "\\subsection{" + inline(ln[4:].strip()) + "}"
            j = i + 1
            while j < len(lines) and not lines[j].strip():
                j += 1
            m = re.match(r"!\[[^\]]*\]\(([^)]+ishikawa[^)]*)\)", lines[j]) if j < len(lines) else None
            if m:  # diagramme d'Ishikawa : titre et figure sur une page paysage, pour garder le texte lisible
                out += ["\\begin{landscape}", titre, figure(m.group(1)), "\\end{landscape}", ""]
                i = j + 1
                continue
            out += [titre, ""]
        elif ln.startswith("!["):
            m = re.match(r"!\[[^\]]*\]\(([^)]+)\)", ln)
            out += [figure(m.group(1)), ""]
        elif ln.startswith("|"):
            rows = []
            while i < len(lines) and lines[i].startswith("|"):
                rows.append(split_row(lines[i]))
                i += 1
            out += [table(rows), ""]
            continue
        elif ln.startswith("- "):
            out.append("\\begin{itemize}\\setlength{\\itemsep}{2pt}")
            while i < len(lines) and lines[i].startswith("- "):
                item = lines[i][2:]
                m = re.match(r"\[( |x)\]\s+(.*)", item)
                if m:
                    box = "\\ensuremath{\\boxtimes}" if m.group(1) == "x" else "\\ensuremath{\\square}"
                    out.append("\\item[" + box + "] " + inline(m.group(2)))
                else:
                    out.append("\\item " + inline(item))
                i += 1
            out += ["\\end{itemize}", ""]
            continue
        else:
            par = [ln]
            while i + 1 < len(lines) and lines[i + 1].strip() and not re.match(r"(#|\||- |!\[|>)", lines[i + 1]):
                i += 1
                par.append(lines[i])
            out += [inline(" ".join(par)), ""]
        i += 1
    return "\n".join(out) + "\n"


if __name__ == "__main__":
    DST.write_text(convert(SRC.read_text(encoding="utf-8")), encoding="utf-8")
    print("écrit", DST.relative_to(ROOT))

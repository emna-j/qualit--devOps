import json, csv
from collections import defaultdict

raw = open(r"..\mesures-v0\madge-graph.json", "rb").read()
enc = "utf-16" if raw[:2] in (b"\xff\xfe", b"\xfe\xff") else "utf-8-sig"
g = json.loads(raw.decode(enc))

fanin = defaultdict(int)
for k in g:
    fanin[k] += 0
for k, deps in g.items():
    for d in deps:
        fanin[d] += 1

rows = [(k, len(v), fanin[k]) for k, v in g.items()]
rows += [(k, 0, n) for k, n in fanin.items() if k not in g]

with open(r"..\mesures-v0\madge-couplage.csv", "w", newline="", encoding="utf-8") as f:
    w = csv.writer(f)
    w.writerow(["fichier", "fanout", "fanin"])
    w.writerows(rows)

print("Cles du graphe :", len(g))
print("Fan-out moyen :", round(sum(r[1] for r in rows) / len(rows), 2))
print("Fan-out max :", max(r[1] for r in rows))
print("Fan-in max :", max(r[2] for r in rows))
print("--- Top 5 fan-out")
for r in sorted(rows, key=lambda r: -r[1])[:5]:
    print(r[1], r[0])
print("--- Top 5 fan-in")
for r in sorted(rows, key=lambda r: -r[2])[:5]:
    print(r[2], r[0])

low = defaultdict(list)
for k in {r[0] for r in rows}:
    low[k.lower()].append(k)
print("--- Chemins qui ne different que par la casse")
for k, v in low.items():
    if len(v) > 1:
        print(v)

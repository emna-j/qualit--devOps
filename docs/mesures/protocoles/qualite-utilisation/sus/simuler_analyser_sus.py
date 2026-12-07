import csv
import random
import statistics
from pathlib import Path
from collections import defaultdict
from datetime import date

BASE = Path(__file__).parent
CSV_PATH = BASE / "sus-simulation-resultats.csv"
REPORT_PATH = BASE / "sus-simulation-rapport.md"

random.seed(2026)

PROFILES = (
    ["Etudiant"] * 10
    + ["Encadrant_universitaire"] * 5
    + ["Encadrant_entreprise"] * 5
)

# Niveau latent de satisfaction simulé, différent selon les participants.
# Il ne s'agit pas de réponses observées auprès de personnes réelles.
LATENT_LEVELS = [
    2.2, 2.5, 2.7, 2.9, 3.0,
    3.1, 3.2, 3.3, 3.4, 3.5,
    2.6, 2.9, 3.1, 3.4, 3.7,
    2.5, 2.8, 3.0, 3.3, 3.6
]

def clamp(value):
    return max(1, min(5, int(value)))

def generate_answers(level):
    answers = []
    for index in range(10):
        # Questions impaires : formulation positive.
        # Questions paires : formulation négative.
        expected = level if index % 2 == 0 else 6 - level
        answer = clamp(round(expected + random.choice([-1, 0, 0, 0, 1])))
        answers.append(answer)
    return answers

def calculate_sus(answers):
    if len(answers) != 10 or any(a not in range(1, 6) for a in answers):
        raise ValueError("Chaque questionnaire doit contenir 10 réponses entre 1 et 5.")

    total = 0
    for index, answer in enumerate(answers):
        total += answer - 1 if index % 2 == 0 else 5 - answer

    return round(total * 2.5, 2)

rows = []
scores_by_profile = defaultdict(list)

for index, (profile, level) in enumerate(zip(PROFILES, LATENT_LEVELS), start=1):
    answers = generate_answers(level)
    score = calculate_sus(answers)

    row = {
        "participant": f"SIM{index:02d}",
        "profil": profile,
        "Q1": answers[0],
        "Q2": answers[1],
        "Q3": answers[2],
        "Q4": answers[3],
        "Q5": answers[4],
        "Q6": answers[5],
        "Q7": answers[6],
        "Q8": answers[7],
        "Q9": answers[8],
        "Q10": answers[9],
        "score_sus": score,
    }
    rows.append(row)
    scores_by_profile[profile].append(score)

scores = [row["score_sus"] for row in rows]

with CSV_PATH.open("w", newline="", encoding="utf-8-sig") as file:
    writer = csv.DictWriter(file, fieldnames=rows[0].keys())
    writer.writeheader()
    writer.writerows(rows)

mean_score = statistics.mean(scores)
median_score = statistics.median(scores)
min_score = min(scores)
max_score = max(scores)

report = [
    "# Simulation expérimentale SUS — PFE Tracker",
    "",
    f"Date de génération : {date.today().isoformat()}",
    "",
    "## 1. Nature des données",
    "",
    "Ce jeu de données est une simulation informatique construite pour tester "
    "le calcul et l'analyse SUS. Les profils et réponses ne proviennent pas "
    "d'une collecte auprès d'utilisateurs réels.",
    "",
    "## 2. Composition du jeu de données",
    "",
    f"- Nombre de profils simulés : {len(rows)}",
    f"- Étudiants : {PROFILES.count('Etudiant')}",
    f"- Encadrants universitaires : {PROFILES.count('Encadrant_universitaire')}",
    f"- Encadrants en entreprise : {PROFILES.count('Encadrant_entreprise')}",
    "- Nombre de questions par profil : 10",
    "- Échelle de réponse : 1 à 5",
    "",
    "## 3. Résultats globaux simulés",
    "",
    f"- Moyenne SUS : {mean_score:.2f}/100",
    f"- Médiane : {median_score:.2f}/100",
    f"- Minimum : {min_score:.2f}/100",
    f"- Maximum : {max_score:.2f}/100",
    "",
    "## 4. Résultats par profil",
    "",
    "| Profil | Participants | Moyenne SUS |",
    "|---|---:|---:|",
]

for profile, profile_scores in scores_by_profile.items():
    report.append(
        f"| {profile} | {len(profile_scores)} | "
        f"{statistics.mean(profile_scores):.2f}/100 |"
    )

report += [
    "",
    "## 5. Interprétation et limites",
    "",
    "Les scores illustrent le fonctionnement de la chaîne de calcul et "
    "permettent de tester la production de statistiques par profil.",
    "Ils ne permettent pas de conclure sur l'utilisabilité réelle de "
    "PFE Tracker, car les réponses sont simulées.",
    "La moyenne obtenue ne doit donc pas être comparée à un résultat "
    "d'enquête réelle ni présentée comme une mesure empirique.",
    "",
    "## 6. Reproductibilité",
    "",
    "La génération utilise une graine fixe (2026), ce qui permet de "
    "reproduire le même jeu de données.",
    "",
    "Fichier de données : `sus-simulation-resultats.csv`",
]

REPORT_PATH.write_text("\n".join(report) + "\n", encoding="utf-8")

# Contrôles automatiques
with CSV_PATH.open(newline="", encoding="utf-8-sig") as file:
    loaded = list(csv.DictReader(file))

assert len(loaded) == 20
assert all(len([loaded[i][f"Q{q}"] for q in range(1, 11)]) == 10
           for i in range(len(loaded)))
assert all(0 <= float(row["score_sus"]) <= 100 for row in loaded)

print("=== SIMULATION SUS TERMINEE ===")
print(f"Profils générés : {len(rows)}")
print(f"Moyenne simulée : {mean_score:.2f}/100")
print(f"Médiane : {median_score:.2f}/100")
print(f"Minimum : {min_score:.2f}/100")
print(f"Maximum : {max_score:.2f}/100")
print(f"CSV : {CSV_PATH.resolve()}")
print(f"Rapport : {REPORT_PATH.resolve()}")
print("Contrôles automatiques : OK")

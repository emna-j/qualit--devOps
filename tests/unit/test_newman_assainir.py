#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Tests de ``scripts/analyse/newman_assainir.py`` (blocs A à M).

Exécution ::

    python tests/unit/test_newman_assainir.py

Aucune assertion n'écrit dans le dépôt : tout se passe dans un dossier
temporaire. Les jetons, cookies et secrets utilisés sont des faux, construits
pour ressembler aux vrais sans jamais en contenir.
"""

import codecs
import copy
import hashlib
import importlib.util
import json
import os
import subprocess
import sys
import tempfile
from pathlib import Path

sys.dont_write_bytecode = True

RACINE = Path(__file__).resolve().parents[2]
SCRIPT = RACINE / "scripts" / "analyse" / "newman_assainir.py"
RAPPORT_REEL = (
    RACINE / "docs" / "mesures" / "branche-travail" / "fiabilite"
    / "newman" / "rapport-execution-newman.json"
)

TOTAL = 0


def verifie(condition, libelle):
    global TOTAL
    TOTAL += 1
    if not condition:
        raise SystemExit(f"ECHEC ({TOTAL}) : {libelle}")
    print(f"  ok {TOTAL:02d} — {libelle}")


def _lancer(*arguments):
    """Lance le script dans un processus fils, en forçant l'UTF-8 des deux côtés."""
    environnement = dict(os.environ, PYTHONIOENCODING="utf-8", PYTHONUTF8="1")
    return subprocess.run(
        [sys.executable, str(SCRIPT), *[str(a) for a in arguments]],
        capture_output=True, text=True, encoding="utf-8", errors="replace",
        env=environnement,
    )


def _sha(chemin):
    return hashlib.sha256(Path(chemin).read_bytes()).hexdigest()


def _corps(reponse):
    """Corps de réponse, quelle que soit la forme retenue par Newman."""
    return reponse.get("body", reponse.get("stream"))


def _charger_module():
    spec = importlib.util.spec_from_file_location("newman_assainir", SCRIPT)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


# ---------------------------------------------------------------------------
# Faux secrets : structure réaliste, aucun contenu réel
# ---------------------------------------------------------------------------

JETON_A = (
    "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9"
    ".eyJzdWIiOiJmYWtlLXN0dWRlbnQiLCJpYXQiOjB9"
    ".c2lnbmF0dXJlLWZha2Utc3R1ZGVudA"
)
JETON_B = (
    "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9"
    ".eyJzdWIiOiJmYWtlLWNvbXBhbnkiLCJpYXQiOjB9"
    ".c2lnbmF0dXJlLWZha2UtY29tcGFueQ"
)

#: Jeton opaque non-JWT de 26 caractères (comme le littéral du rapport réel).
LITTERAL = "jeton-litteral-invalide001"

COOKIE_OPAQUE = "sess_9f2ac41d7be04d1f8e6c"
CSRF_OPAQUE = "csrf_7ab1c93e5d2f4a80b6d1"

#: Identifiants techniques factices (aucun secret réel).
OBJECTID = "507f1f77bcf86cd799439011"
UUID_FAUX = "123e4567-e89b-12d3-a456-426614174001"

URL = "http://localhost:4000/api/students/me"


def execution(nom, code, entetes, corps, cookies=None):
    return {
        "item": {"name": nom},
        "request": {
            "method": "GET",
            "url": URL,
            "header": entetes,
        },
        "response": {
            "code": code,
            "responseTime": 10 + code % 7,
            "header": [{"key": "Content-Type", "value": "application/json"}],
            "cookie": [] if cookies is None else cookies,
            "body": corps,
        },
        "assertions": [{"assertion": f"code {code}"}],
    }


def rapport_brut():
    """Fixture calquée sur le rapport réel, avec les nouveaux champs à couvrir."""
    return {
        "collection": {
            "info": {"name": "fiabilite"},
            "variable": [],
            "item": [
                {"name": "01 - Sans JWT",
                 "request": {"header": [{"key": "Accept", "value": "application/json"}]}},
                {"name": "02 - JWT malformé",
                 "request": {"header": [
                     {"key": "Authorization", "value": f"Bearer {LITTERAL}"}]}},
                {"name": "03 - JWT étudiant",
                 "request": {"header": [
                     {"key": "Authorization", "value": "Bearer {{studentToken}}"}]}},
                {"name": "04 - Dashboard entreprise",
                 "request": {"header": [
                     {"key": "Authorization", "value": "Bearer {{companyToken}}"}]}},
                {"name": "05 - Projets superviseur",
                 "request": {"header": [
                     {"key": "Authorization", "value": "Bearer {{studentToken}}"}]}},
            ],
        },
        "environment": {
            "id": "env-1",
            "name": "fiabilite",
            "values": [
                {"key": "baseUrl", "value": "http://localhost:4000",
                 "type": "default", "enabled": True},
                {"key": "studentToken", "value": JETON_A,
                 "type": "secret", "enabled": True},
                {"key": "companyToken", "value": JETON_B,
                 "type": "secret", "enabled": True},
                {"key": "studentEmail", "value": "etudiant@exemple.test",
                 "type": "default", "enabled": True},
                {"key": "nestedToken",
                 "value": {"opaque": COOKIE_OPAQUE, "scope": "api"},
                 "type": "secret", "enabled": True},
                {"key": "emptyToken", "value": None,
                 "type": "secret", "enabled": True},
            ],
        },
        "globals": {"id": "glob-1", "values": []},
        "run": {
            "stats": {"requests": {"total": 5}, "assertions": {"total": 5}},
            "timings": {"started": 1764986000000,
                        "completed": 1764986004321,
                        "responseAverage": 41.2},
            "executions": [
                execution("401 sans jeton", 401,
                          [{"key": "Accept", "value": "application/json"}],
                          '{"status":"error","message":"token manquant"}'),
                execution("500 erreur serveur", 500,
                          [{"key": "Authorization", "value": f"Bearer {JETON_A}"},
                           {"key": "Cookie", "value": f"sid={COOKIE_OPAQUE}"}],
                          '{"status":"error","message":"internal"}',
                          cookies=[
                              {"name": "sid", "value": COOKIE_OPAQUE,
                               "domain": "localhost", "path": "/",
                               "expires": "2030-01-01T00:00:00.000Z"},
                              {"name": "csrf", "value": CSRF_OPAQUE,
                               "domain": "localhost", "path": "/"},
                          ]),
                execution("liste projets étudiant", 200,
                          [{"key": "Authorization", "value": f"Bearer {JETON_B}"}],
                          '{"data":{"projectsCount":3,"projects":[]}}'),
                execution("réunions à venir", 200,
                          [{"key": "Authorization", "value": f"Bearer {JETON_A}"}],
                          '{"data":{"upcomingMeetings":[]}}'),
                execution("rapports récents", 200,
                          [{"key": "Authorization", "value": f"Bearer {LITTERAL}"}],
                          '{"data":{"recentReports":[]}}'),
            ],
        },
    }


#: Compteurs attendus pour ``rapport_brut()``.
RESUME_FIXTURE = "5 jwt, 5 entetes, 1 collection, 2 cookies, 3 env, 0 uri"
RESUME_FIXTURE_2E_PASSAGE = "0 jwt, 0 entetes, 0 collection, 0 cookies, 0 env, 0 uri"


def _rapport_propre():
    """Rapport sans aucun secret : la sortie doit être identique octet pour octet."""
    return {
        "collection": {"info": {"name": "vide"}, "item": []},
        "environment": {"values": [
            {"key": "baseUrl", "value": "http://localhost:4000"}]},
        "run": {
            "stats": {"requests": {"total": 1}},
            "timings": {"started": 1, "completed": 2},
            "executions": [{
                "item": {"name": "sans secret"},
                "request": {"url": "http://localhost:4000/api/students",
                            "header": [{"key": "Accept", "value": "application/json"}]},
                "response": {"code": 200, "responseTime": 4, "header": [],
                             "cookie": [], "body": "{}"},
            }],
        },
    }


# ---------------------------------------------------------------------------
# A. Refus de destination
# ---------------------------------------------------------------------------
def bloc_a(dossier):
    print("A. refus de destination")
    source = dossier / "rapport.brut.json"
    source.write_text(json.dumps(rapport_brut(), indent=2), encoding="utf-8")
    empreinte = _sha(source)

    resultat = _lancer(source, "--sortie", source)
    verifie(resultat.returncode == 1, "source == destination refusée (code 1)")
    verifie("Refus" in resultat.stderr, "refus expliqué sur stderr")

    resultat = _lancer(source, "--sortie", source, "--force")
    verifie(resultat.returncode == 1,
            "source == destination refusée même avec --force")

    resultat = _lancer(source, "--sortie", dossier / "sortie.brut.json")
    verifie(resultat.returncode == 1, "destination *.brut.json refusée")

    resultat = _lancer(source, "--sortie", dossier / "sortie.brut.json", "--force")
    verifie(resultat.returncode == 1,
            "destination *.brut.json refusée même avec --force")

    resultat = _lancer(source, "--sortie", dossier / "sortie.raw.json", "--force")
    verifie(resultat.returncode == 1,
            "destination *.raw.json refusée même avec --force")

    resultat = _lancer(source, "--sortie", dossier / "sortie.RAW.JSON", "--force")
    verifie(resultat.returncode == 1,
            "destination *.RAW.JSON refusée même avec --force (casse ignorée)")

    verifie(not (dossier / "sortie.brut.json").exists()
            and not (dossier / "sortie.raw.json").exists()
            and not (dossier / "sortie.RAW.JSON").exists(),
            "aucune destination brute créée")
    verifie(_sha(source) == empreinte, "rapport source intact après les refus")


# ---------------------------------------------------------------------------
# B. En-têtes des exécutions (requête ET réponse)
# ---------------------------------------------------------------------------
def bloc_b(module):
    print("B. en-têtes des exécutions")
    petit = {
        "environment": {"values": []},
        "collection": {"item": []},
        "run": {"executions": [{
            "request": {
                "url": "http://localhost:4000/api/x",
                "header": [
                    {"key": "Authorization", "value": f"Bearer {JETON_A}"},
                    {"key": "Cookie", "value": f"sid={COOKIE_OPAQUE}"},
                    {"key": "Accept", "value": "application/json"},
                ],
            },
            "response": {
                "code": 200, "responseTime": 5, "cookie": [],
                "header": [
                    {"key": "Set-Cookie", "value": f"sid={COOKIE_OPAQUE}; HttpOnly"},
                    {"key": "Content-Type", "value": "application/json"},
                ],
            },
        }]},
    }
    stats = module._assainir(petit)
    requete = petit["run"]["executions"][0]["request"]["header"]
    reponse = petit["run"]["executions"][0]["response"]["header"]

    verifie(requete[0]["value"] == "Bearer [MASQUE]",
            "Authorization de requête masquée, schéma conservé")
    verifie(requete[1]["value"] == "[MASQUE]", "Cookie de requête masqué")
    verifie(reponse[0]["value"] == "[MASQUE]", "Set-Cookie de réponse masqué")
    verifie(requete[2]["value"] == "application/json"
            and reponse[1]["value"] == "application/json",
            "en-têtes non sensibles inchangés")
    verifie(stats["entetes"] == 3 and stats["jwt"] == 1,
            "compteurs d'en-têtes cohérents (3 masqués, 1 JWT)")

    for libelle, structure in (
            ("structure d'en-têtes nulle tolérée", None),
            ("liste d'en-têtes vide tolérée", []),
            ("en-têtes sous forme de dict tolérés",
             {"key": "Authorization", "value": "Bearer x"}),
            ("entrée non dict tolérée", ["Authorization"]),
            ("entrée sans clé tolérée", [{"value": "Bearer x"}])):
        compteurs = {"jwt": 0, "entetes": 0, "collection": 0,
                     "cookies": 0, "env": 0, "uri": 0}
        module._masquer_entetes(structure, compteurs)
        verifie(compteurs["entetes"] == 0, libelle)


# ---------------------------------------------------------------------------
# C. En-têtes de la collection (items imbriqués compris)
# ---------------------------------------------------------------------------
def bloc_c(module):
    print("C. en-têtes de la collection")
    rapport = rapport_brut()
    stats = module._assainir(rapport)
    items = rapport["collection"]["item"]
    entetes = {item["name"]: item["request"]["header"][0]["value"] for item in items}

    verifie(entetes["02 - JWT malformé"] == "Bearer [MASQUE]",
            "littéral de 26 caractères masqué dans la collection")
    verifie(entetes["03 - JWT étudiant"] == "Bearer {{studentToken}}",
            "variable Postman conservée (aucun secret)")
    verifie(entetes["04 - Dashboard entreprise"] == "Bearer {{companyToken}}"
            and entetes["05 - Projets superviseur"] == "Bearer {{studentToken}}",
            "3 valeurs paramétrées conservées, aucune preuve perdue")
    verifie(stats["collection"] == 1 and stats["entetes"] == 5,
            "compteur collection = 1, exécutions = 5 (séparés)")
    verifie(stats["jwt"] == 5,
            "jwt = 5 : aucune occurrence eyJ dans la collection")

    imbrique = {"collection": {"item": [{
        "name": "dossier",
        "item": [{"name": "feuille", "request": {"header": [
            {"key": "Authorization", "value": f"Bearer {JETON_A}"}]}}],
    }]}, "environment": {"values": []}, "run": {"executions": []}}
    compteurs = module._assainir(imbrique)
    feuille = imbrique["collection"]["item"][0]["item"][0]["request"]["header"][0]
    verifie(feuille["value"] == "Bearer [MASQUE]" and compteurs["collection"] == 1,
            "item imbriqué (dossier) parcouru et masqué")

    # Révision : plus aucune tolérance de longueur dans la collection.
    court = {
        "collection": {"item": [{
            "name": "littéraux courts",
            "request": {"header": [
                {"key": "Authorization", "value": "Bearer x"},
                {"key": "X-Api-Key", "value": "abc123"},
                {"key": "Authorization", "value": "{{studentToken}}"},
                {"key": "Authorization", "value": "Bearer {{studentToken}}"},
                {"key": "Authorization", "value": "Basic {{creds}}"},
                {"key": "Authorization", "value": "Bearer prefix{{studentToken}}"},
                {"key": "Authorization", "value": "Bearer {{studentToken}}-x"},
            ],
        }}]},
        "environment": {"values": []},
        "run": {"executions": []},
    }
    compteurs = module._assainir(court)
    valeurs = [
        entete["value"]
        for entete in court["collection"]["item"][0]["request"]["header"]
    ]
    verifie(valeurs[0] == "Bearer [MASQUE]",
            "littéral court « Bearer x » masqué (plus de seuil de longueur)")
    verifie(valeurs[1] == "[MASQUE]",
            "littéral court « abc123 » masqué dans x-api-key")
    verifie(valeurs[2] == "{{studentToken}}"
            and valeurs[3] == "Bearer {{studentToken}}"
            and valeurs[4] == "Basic {{creds}}",
            "placeholders purs et schémas d'authentification conservés")
    verifie(valeurs[5] == "Bearer [MASQUE]" and valeurs[6] == "Bearer [MASQUE]",
            "placeholder noyé dans du littéral masqué (préfixe et suffixe)")
    verifie(compteurs["collection"] == 4,
            "compteur collection = 4 (quatre littéraux courts masqués)")
    verifie(not module._valeur_sans_secret("Bearer x")
            and not module._valeur_sans_secret("abc123")
            and not module._valeur_sans_secret("Bearer")
            and module._valeur_sans_secret("Bearer {{studentToken}}")
            and module._valeur_sans_secret("{{studentToken}}"),
            "_valeur_sans_secret : seuls les placeholders sont sûrs")


# ---------------------------------------------------------------------------
# D. Cookies de réponse
# ---------------------------------------------------------------------------
def bloc_d(module):
    print("D. cookies de réponse")
    arbre = {
        "environment": {"values": []},
        "collection": {"item": []},
        "run": {"executions": [{
            "request": {"url": "http://localhost:4000/api/x", "header": []},
            "response": {"code": 200, "responseTime": 3, "header": [], "cookie": [
                {"name": "sid", "value": COOKIE_OPAQUE, "domain": "localhost",
                 "path": "/", "expires": "2030-01-01T00:00:00.000Z"},
                {"name": "bad", "value": JETON_A, "domain": "localhost", "path": "/"},
                {"name": "vide", "value": None, "domain": "localhost", "path": "/"},
            ]},
        }]},
    }
    stats = module._assainir(arbre)
    cookies = arbre["run"]["executions"][0]["response"]["cookie"]

    verifie(cookies[0]["value"] == "[MASQUE]", "cookie opaque masqué")
    verifie(cookies[1]["value"] == "[MASQUE]" and stats["jwt"] == 1,
            "cookie contenant un JWT masqué et compté")
    verifie(cookies[0]["name"] == "sid" and cookies[0]["domain"] == "localhost"
            and cookies[0]["path"] == "/"
            and cookies[0]["expires"] == "2030-01-01T00:00:00.000Z",
            "métadonnées du cookie préservées (preuve de pose)")
    verifie(cookies[2]["value"] is None,
            "cookie à valeur nulle conservé tel quel")
    verifie(stats["cookies"] == 2 and stats["jwt"] == 1,
            "compteurs cookies = 2, jwt = 1")

    compteurs = {"jwt": 0, "entetes": 0, "collection": 0,
                 "cookies": 0, "env": 0, "uri": 0}
    for structure in (None, {"name": "x", "value": COOKIE_OPAQUE}, ["x"], []):
        module._masquer_cookies(structure, compteurs)
    verifie(compteurs["cookies"] == 0,
            "structure de cookies inattendue tolérée sans masquage")


# ---------------------------------------------------------------------------
# E. Variables d'environnement (toute valeur non nulle)
# ---------------------------------------------------------------------------
def bloc_e(module):
    print("E. variables d'environnement")
    environnement = {"values": [
        {"key": "studentToken", "value": JETON_A},
        {"key": "clientSecret", "value": {"opaque": COOKIE_OPAQUE}},
        {"key": "apiKey", "value": 12345},
        {"key": "refreshToken", "value": None},
        {"key": "baseUrl", "value": "http://localhost:4000"},
        {"key": "studentEmail", "value": "etudiant@exemple.test"},
    ]}
    compteurs = {"jwt": 0, "entetes": 0, "collection": 0,
                 "cookies": 0, "env": 0, "uri": 0}
    module._masquer_variables(environnement, compteurs)
    valeurs = {entree["key"]: entree["value"] for entree in environnement["values"]}

    verifie(valeurs["studentToken"] == "[MASQUE]", "variable texte (JWT) masquée")
    verifie(valeurs["clientSecret"] == "[MASQUE]",
            "valeur JSON objet masquée (forme inattendue couverte)")
    verifie(valeurs["apiKey"] == "[MASQUE]", "valeur JSON numérique masquée")
    verifie(valeurs["refreshToken"] is None,
            "valeur nulle conservée telle quelle")
    verifie(valeurs["baseUrl"] == "http://localhost:4000", "baseUrl préservé")
    verifie(valeurs["studentEmail"] == "etudiant@exemple.test",
            "variable non sensible préservée")
    verifie(compteurs["env"] == 3 and compteurs["jwt"] == 1,
            "compteurs env = 3, jwt = 1")

    en_dict = {"values": {"companyToken": JETON_B, "baseUrl": "http://x"}}
    compteurs = {"jwt": 0, "entetes": 0, "collection": 0,
                 "cookies": 0, "env": 0, "uri": 0}
    module._masquer_variables(en_dict, compteurs)
    verifie(en_dict["values"]["companyToken"] == "[MASQUE]"
            and en_dict["values"]["baseUrl"] == "http://x"
            and compteurs["env"] == 1,
            "environment.values sous forme de dict : masquage ciblé")


# ---------------------------------------------------------------------------
# F. Format : BOM, CRLF, saut final, indentation
# ---------------------------------------------------------------------------
def bloc_f(dossier):
    print("F. format")
    texte = json.dumps(_rapport_propre(), indent=2)
    contenu = codecs.BOM_UTF8 + texte.replace("\n", "\r\n").encode("utf-8")
    source = dossier / "propre.json"
    source.write_bytes(contenu)
    destination = dossier / "propre-sortie.json"

    resultat = _lancer(source, "--sortie", destination)
    octets = destination.read_bytes()
    lignes = octets.decode("utf-8-sig").split("\r\n")

    verifie(resultat.returncode == 0, "rapport sans secret assaini (code 0)")
    verifie(octets.startswith(codecs.BOM_UTF8), "BOM UTF-8 conservé")
    verifie(b"\r\n" in octets and b"\n" not in octets.replace(b"\r\n", b""),
            "fins de ligne CRLF conservées (aucun LF isolé)")
    verifie(not octets.endswith(b"\n"), "absence de saut de ligne final conservée")
    verifie(lignes[1].startswith('  "') and not lignes[1].startswith('    '),
            "indentation sur 2 espaces")
    verifie(octets == contenu, "re-sérialisation identique octet pour octet")


# ---------------------------------------------------------------------------
# G. Contrôles bloquants
# ---------------------------------------------------------------------------
def bloc_g(dossier):
    print("G. contrôles bloquants")
    rapport = rapport_brut()
    rapport["run"]["executions"][1]["response"]["body"] = '{"fuite":"' + JETON_A + '"}'
    source = dossier / "fuite.brut.json"
    source.write_text(json.dumps(rapport, indent=2), encoding="utf-8")

    destination = dossier / "fuite.json"
    resultat = _lancer(source, "--sortie", destination)
    verifie(resultat.returncode == 1 and "résiduel" in resultat.stderr,
            "jeton résiduel dans un corps de réponse : refus (code 1)")

    existante = dossier / "existante.json"
    existante.write_text("contenu precedent", encoding="utf-8")
    resultat = _lancer(source, "--sortie", existante, "--force")
    verifie(resultat.returncode == 1 and not destination.exists()
            and existante.read_text(encoding="utf-8") == "contenu precedent",
            "refus : aucune destination créée, existante intacte")

    verifie(not [chemin for chemin in dossier.iterdir()
                 if chemin.name.endswith(".tmp")],
            "aucun fichier temporaire résiduel après refus")

    invalide = dossier / "invalide.brut.json"
    invalide.write_text("{ pas du json", encoding="utf-8")
    resultat = _lancer(invalide, "--sortie", dossier / "invalide.json")
    verifie(resultat.returncode == 1 and "JSON" in resultat.stderr,
            "JSON invalide refusé (code 1)")


# ---------------------------------------------------------------------------
# H. Mode --verifier
# ---------------------------------------------------------------------------
def bloc_h(dossier):
    print("H. mode --verifier")
    source = dossier / "rapport.brut.json"
    avant = {chemin.name: chemin.stat().st_mtime_ns for chemin in dossier.iterdir()}
    empreinte = _sha(source)

    resultat = _lancer(source, "--verifier")

    apres = {chemin.name: chemin.stat().st_mtime_ns for chemin in dossier.iterdir()}
    verifie(resultat.returncode == 0, "--verifier retourne 0")
    verifie(f"Simulation OK: {RESUME_FIXTURE}" in resultat.stdout,
            "résumé de simulation exact")
    verifie(sorted(avant) == sorted(apres) and avant == apres,
            "--verifier ne crée, ne modifie ni ne supprime aucun fichier")
    verifie(_sha(source) == empreinte, "sha256 du rapport source inchangé")
    verifie(not [chemin for chemin in dossier.iterdir()
                 if chemin.name.endswith(".tmp")],
            "aucun fichier temporaire, même transitoire")


# ---------------------------------------------------------------------------
# I. Idempotence
# ---------------------------------------------------------------------------
def bloc_i(dossier):
    print("I. idempotence")
    source = dossier / "rapport.brut.json"
    premier = dossier / "assaini-1.json"
    second = dossier / "assaini-2.json"

    passage_1 = _lancer(source, "--sortie", premier)
    verifie(passage_1.returncode == 0 and RESUME_FIXTURE in passage_1.stdout,
            "premier passage : 5 JWT, 5 en-têtes, 1 collection, 2 cookies, 3 env")

    passage_2 = _lancer(premier, "--sortie", second)
    verifie(passage_2.returncode == 0
            and RESUME_FIXTURE_2E_PASSAGE in passage_2.stdout,
            "second passage : aucun secret restant à masquer")

    verifie(premier.read_bytes() == second.read_bytes(),
            "sorties identiques octet pour octet (idempotence)")
    verifie(b"eyJ" not in premier.read_bytes(),
            "aucun jeton résiduel dans la sortie publiée")


# ---------------------------------------------------------------------------
# J. Invariants et rapport réel
# ---------------------------------------------------------------------------
def bloc_j(module, dossier):
    print("J. invariants et rapport réel")
    rapport = rapport_brut()
    reference = copy.deepcopy(rapport)
    module._assainir(rapport)

    verifie(rapport["run"]["stats"] == reference["run"]["stats"]
            and rapport["run"]["timings"] == reference["run"]["timings"],
            "statistiques et timings strictement inchangés")
    verifie(
        [e["response"]["code"] for e in rapport["run"]["executions"]]
        == [e["response"]["code"] for e in reference["run"]["executions"]]
        and [e["response"]["responseTime"] for e in rapport["run"]["executions"]]
        == [e["response"]["responseTime"] for e in reference["run"]["executions"]]
        and [_corps(e["response"]) for e in rapport["run"]["executions"]]
        == [_corps(e["response"]) for e in reference["run"]["executions"]],
        "codes HTTP, temps de réponse et corps strictement inchangés",
    )
    verifie(len(LITTERAL) == 26 and not module.JWT.search(LITTERAL),
            "LITTERAL mesure 26 caractères et n'est pas un JWT")

    if not RAPPORT_REEL.is_file():
        print(f"  (rapport réel absent : {RAPPORT_REEL.name}, bloc J partiel)")
        return

    empreinte_origine = _sha(RAPPORT_REEL)
    copie = dossier / "reel.brut.json"
    copie.write_bytes(RAPPORT_REEL.read_bytes())
    assaini = dossier / "reel-assaini.json"

    resultat = _lancer(copie, "--sortie", assaini)
    verifie(resultat.returncode == 0
            and "5 jwt, 4 entetes, 1 collection, 0 cookies, 2 env, 0 uri"
            in resultat.stdout,
            "rapport réel : 5 jwt, 4 en-têtes, 1 collection, 2 env")
    verifie(_sha(RAPPORT_REEL) == empreinte_origine,
            "rapport Newman original strictement intact (sha256)")

    origine = json.loads(copie.read_text(encoding="utf-8-sig"))
    sortie = json.loads(assaini.read_text(encoding="utf-8-sig"))
    verifie(
        sortie["run"]["stats"] == origine["run"]["stats"]
        and sortie["run"]["timings"] == origine["run"]["timings"]
        and [e["response"]["code"] for e in sortie["run"]["executions"]]
        == [e["response"]["code"] for e in origine["run"]["executions"]]
        and [_corps(e["response"]) for e in sortie["run"]["executions"]]
        == [_corps(e["response"]) for e in origine["run"]["executions"]],
        "rapport réel : stats, timings, codes et 5 corps identiques",
    )
    verifie(b"eyJ" not in assaini.read_bytes(),
            "rapport réel assaini : aucun jeton résiduel")


# ---------------------------------------------------------------------------
# K. Liste blanche : le nom du champ doit être sensible
# ---------------------------------------------------------------------------
def bloc_k(module, rapport):
    print("K. invariants : nom du champ vérifié")
    reference = copy.deepcopy(rapport)
    assaini = copy.deepcopy(rapport)
    module._assainir(assaini)

    try:
        module._verifier_invariants(reference, assaini)
        accepte = True
    except module.Refus:
        accepte = False
    verifie(accepte, "assainissement légitime accepté par _verifier_invariants")

    def refuse(mutation, libelle):
        candidat = copy.deepcopy(assaini)
        mutation(candidat)
        try:
            module._verifier_invariants(reference, candidat)
        except module.Refus:
            verifie(True, libelle)
            return
        verifie(False, libelle)

    refuse(lambda r: r["run"]["executions"][0]["request"]["header"][0]
           .__setitem__("value", module.MASQUE),
           "en-tête Accept d'exécution transformé en [MASQUE] : refusé")
    refuse(lambda r: r["run"]["executions"][0]["response"]["header"][0]
           .__setitem__("value", module.MASQUE),
           "en-tête Content-Type de réponse masqué : refusé")
    refuse(lambda r: r["collection"]["item"][0]["request"]["header"][0]
           .__setitem__("value", module.MASQUE),
           "en-tête Accept de collection masqué : refusé")
    refuse(lambda r: r["environment"]["values"][0].__setitem__("value", module.MASQUE),
           "variable baseUrl masquée : refusée")
    refuse(lambda r: r["environment"]["values"][3].__setitem__("value", module.MASQUE),
           "variable studentEmail masquée : refusée")
    refuse(lambda r: r["run"]["executions"][1]["request"]["header"][0]
           .__setitem__("key", "X-Masque"),
           "renommage d'un en-tête sensible : refusé")
    refuse(lambda r: r["run"]["executions"][1]["response"]["cookie"][0]
           .__setitem__("domain", "exemple.test"),
           "métadonnée de cookie modifiée : refusée")
    refuse(lambda r: r["run"]["executions"][1]["request"]["header"][0]
           .__setitem__("value", "Bearer autre-valeur"),
           "valeur remplacée par autre chose qu'un masque : refusée")
    refuse(lambda r: r["run"]["stats"]["requests"].__setitem__("total", 99),
           "statistique modifiée : refusée")


# ---------------------------------------------------------------------------
# L. Variables de collection et variables globales
# ---------------------------------------------------------------------------
def bloc_l(module):
    print("L. variables de collection et globales")
    arbre = {
        "collection": {
            "info": {"name": "fiabilite"},
            "variable": [
                {"key": "studentToken", "value": COOKIE_OPAQUE, "type": "secret"},
                {"key": "baseUrl", "value": "http://localhost:4000",
                 "type": "default"},
                {"key": "apiKey", "value": "{{studentToken}}", "type": "secret"},
                {"key": "studentPassword", "value": None, "type": "secret"},
            ],
            "item": [{
                "name": "dossier",
                "variable": [{"key": "nestedSecret", "value": CSRF_OPAQUE}],
                "request": {"header": []},
                "item": [{
                    "name": "feuille",
                    "variable": [{"key": "deepToken", "value": LITTERAL}],
                    "request": {"header": []},
                }],
            }],
        },
        "globals": {"id": "glob-1", "values": [
            {"key": "globalToken", "value": JETON_B},
            {"key": "baseUrl", "value": "http://localhost:4000"},
        ]},
        "environment": {"values": []},
        "run": {"executions": []},
    }
    avant = copy.deepcopy(arbre)
    stats = module._assainir(arbre)

    variables = arbre["collection"]["variable"]
    dossier = arbre["collection"]["item"][0]
    globales = arbre["globals"]["values"]

    verifie(variables[0]["value"] == "[MASQUE]",
            "variable de collection sensible opaque masquée")
    verifie(variables[1]["value"] == "http://localhost:4000",
            "variable de collection non sensible (baseUrl) préservée")
    verifie(variables[2]["value"] == "{{studentToken}}",
            "variable entièrement paramétrée par un placeholder conservée")
    verifie(variables[3]["value"] is None,
            "variable sensible à valeur nulle conservée telle quelle")
    verifie(variables[0]["key"] == "studentToken"
            and variables[0].get("type") == "secret",
            "nom et métadonnées de la variable conservés (preuve)")
    verifie(dossier["variable"][0]["value"] == "[MASQUE]",
            "variable d'item imbriquée (niveau 1) masquée")
    verifie(dossier["item"][0]["variable"][0]["value"] == "[MASQUE]",
            "variable d'item imbriquée (niveau 2) masquée")
    verifie(globales[0]["value"] == "[MASQUE]",
            "variable globale sensible masquée")
    verifie(globales[1]["value"] == "http://localhost:4000",
            "variable globale non sensible préservée")
    verifie(stats["variables_collection"] == 4,
            "compteur distinct variables_collection = 4")
    verifie(stats["env"] == 0 and stats["jwt"] == 1,
            "compteur env inchangé (0) et 1 JWT compté dans les globales")

    instantane = copy.deepcopy(arbre)
    stats_2 = module._assainir(arbre)
    verifie(stats_2["variables_collection"] == 0
            and stats_2["jwt"] == 0,
            "idempotence : second passage ne masque plus rien")
    verifie(arbre == instantane,
            "idempotence : document strictement identique au second passage")

    try:
        module._verifier_invariants(avant, arbre)
        accepte = True
    except module.Refus:
        accepte = False
    verifie(accepte, "assainissement des variables accepté par _verifier_invariants")

    candidat = copy.deepcopy(avant)
    candidat["collection"]["variable"][0]["value"] = module.MASQUE
    try:
        module._verifier_invariants(avant, candidat)
        isole = True
    except module.Refus:
        isole = False
    verifie(isole, "masquage isolé d'une variable de collection sensible : accepté")

    def refuse(mutation, libelle):
        candidat = copy.deepcopy(avant)
        mutation(candidat)
        try:
            module._verifier_invariants(avant, candidat)
        except module.Refus:
            verifie(True, libelle)
            return
        verifie(False, libelle)

    refuse(lambda r: r["collection"]["variable"][1].__setitem__("value", module.MASQUE),
           "variable de collection non sensible (baseUrl) masquée : refusée")
    refuse(lambda r: r["globals"]["values"][1].__setitem__("value", module.MASQUE),
           "variable globale non sensible (baseUrl) masquée : refusée")
    refuse(lambda r: r["collection"]["item"][0]["variable"][0]
           .__setitem__("key", "studentEmail"),
           "renommage d'une variable d'item sensible : refusé")
    refuse(lambda r: r["collection"]["variable"][0].__setitem__("type", "default"),
           "métadonnée de variable modifiée : refusée")

    compteurs = {"jwt": 0, "entetes": 0, "collection": 0, "cookies": 0,
                 "env": 0, "variables_collection": 0, "uri": 0}
    module._masquer_liste_variables(
        {"studentToken": COOKIE_OPAQUE}, compteurs,
        compteur="variables_collection", garder_sans_secret=True,
    )
    verifie(compteurs["variables_collection"] == 1,
            "forme dict nom -> valeur masquée et comptée")

    for libelle, structure in (
            ("variable nulle tolérée", None),
            ("liste de variables vide tolérée", []),
            ("entrée non dict tolérée", ["studentToken"]),
            ("entrée sans clé tolérée", [{"value": COOKIE_OPAQUE}]),
            ("entrée sans valeur tolérée", [{"key": "studentToken"}]),
            ("globale non dict tolérée", "studentToken")):
        compteurs = {"jwt": 0, "entetes": 0, "collection": 0, "cookies": 0,
                     "env": 0, "variables_collection": 0, "uri": 0}
        module._masquer_liste_variables(
            structure, compteurs,
            compteur="variables_collection", garder_sans_secret=True,
        )
        verifie(compteurs["variables_collection"] == 0, libelle)


# ---------------------------------------------------------------------------
# M. Cookies : non-régression des métadonnées
# ---------------------------------------------------------------------------
def bloc_m(module):
    print("M. cookies : seule la valeur est masquée")
    arbre = {
        "collection": {"variable": [], "item": []},
        "environment": {"values": []},
        "globals": {"values": []},
        "run": {"executions": [{
            "request": {"url": URL, "header": []},
            "response": {"code": 200, "responseTime": 6, "header": [], "cookie": [
                {"name": "sid", "value": COOKIE_OPAQUE, "domain": "localhost",
                 "path": "/api", "expires": "2030-01-01T00:00:00.000Z",
                 "hostOnly": True, "httpOnly": True},
                {"name": "csrf", "value": CSRF_OPAQUE, "domain": "localhost",
                 "path": "/"},
            ]},
        }]},
    }
    avant = copy.deepcopy(arbre)
    stats = module._assainir(arbre)
    cookies = arbre["run"]["executions"][0]["response"]["cookie"]

    verifie(all(cookie["value"] == "[MASQUE]" for cookie in cookies),
            "seule la valeur de chaque cookie est masquée")
    verifie([cookie["name"] for cookie in cookies] == ["sid", "csrf"],
            "noms de cookies conservés")
    verifie([cookie["domain"] for cookie in cookies] == ["localhost", "localhost"],
            "domaines de cookies conservés")
    verifie(cookies[0]["path"] == "/api"
            and cookies[0]["expires"] == "2030-01-01T00:00:00.000Z",
            "path et expires du cookie conservés")
    verifie(cookies[0]["hostOnly"] is True and cookies[0]["httpOnly"] is True,
            "indicateurs hostOnly et httpOnly conservés")
    verifie(stats["cookies"] == 2 and stats["variables_collection"] == 0,
            "compteurs cookies = 2, variables_collection = 0")

    try:
        module._verifier_invariants(avant, arbre)
        accepte = True
    except module.Refus:
        accepte = False
    verifie(accepte, "masquage des valeurs de cookies accepté par les invariants")

    def refuse(mutation, libelle):
        candidat = copy.deepcopy(arbre)
        mutation(candidat)
        try:
            module._verifier_invariants(avant, candidat)
        except module.Refus:
            verifie(True, libelle)
            return
        verifie(False, libelle)

    refuse(lambda r: r["run"]["executions"][0]["response"]["cookie"][0]
           .__setitem__("name", "autre"),
           "modification du nom d'un cookie : refusée")
    refuse(lambda r: r["run"]["executions"][0]["response"]["cookie"][0]
           .__setitem__("domain", "exemple.test"),
           "modification du domaine d'un cookie : refusée")
    refuse(lambda r: r["run"]["executions"][0]["response"]["cookie"][0]
           .__setitem__("path", "/"),
           "modification du chemin d'un cookie : refusée")
    refuse(lambda r: r["run"]["executions"][0]["response"]["cookie"][1]
           .__setitem__("value", "autre-valeur"),
           "valeur de cookie remplacée par autre chose qu'un masque : refusée")


# ---------------------------------------------------------------------------
# N. URL Newman sous forme d'objet
# ---------------------------------------------------------------------------
def bloc_n(module):
    print("N. URL Newman sous forme d'objet")
    url = {
        "protocol": "http",
        "host": ["localhost"],
        "port": "4000",
        "path": ["api", "projects", OBJECTID, "detail"],
        "query": [
            {"key": "uuid", "value": UUID_FAUX},
            {"key": "nom", "value": "projet ordinaire"},
            {"key": "jeton", "value": JETON_A},
            {"key": "filtre", "value": "{{companyToken}}"},
        ],
        "variable": [{"key": "id", "value": OBJECTID}],
    }
    arbre = {
        "collection": {"variable": [], "item": []},
        "environment": {"values": []},
        "globals": {"values": []},
        "run": {"executions": [{
            "request": {"url": url, "header": []},
            "response": {"code": 200, "responseTime": 5, "header": [],
                         "cookie": []},
        }]},
    }
    avant = copy.deepcopy(arbre)
    stats = module._assainir(arbre)
    url_apres = arbre["run"]["executions"][0]["request"]["url"]

    verifie(url_apres["path"][2] == "[MASQUE]",
            "ObjectId dans un segment de path masqué")
    verifie(url_apres["query"][0]["value"] == "[MASQUE]",
            "UUID dans une valeur de query masqué")
    verifie(url_apres["query"][2]["value"] == "[MASQUE]",
            "JWT dans une valeur de query masqué")
    verifie(url_apres["variable"][0]["value"] == "[MASQUE]",
            "ObjectId dans une variable d'URL masqué")
    verifie(
        url_apres["path"][0] == "api" and url_apres["path"][1] == "projects"
        and url_apres["path"][3] == "detail"
        and url_apres["query"][1]["value"] == "projet ordinaire"
        and url_apres["query"][3]["value"] == "{{companyToken}}"
        and url_apres["host"] == ["localhost"]
        and url_apres["protocol"] == "http" and url_apres["port"] == "4000",
        "valeurs ordinaires, placeholder et champs techniques préservés",
    )
    verifie(stats["uri"] == 4 and stats["jwt"] == 1,
            "compteurs uri = 4, jwt = 1 (JWT de query compté)")
    verifie(list(url_apres) == list(avant["run"]["executions"][0]["request"]["url"]),
            "structure de l'URL objet conservée (aucune clé ajoutée)")

    instantane = copy.deepcopy(arbre)
    stats_2 = module._assainir(arbre)
    verifie(stats_2["uri"] == 0 and stats_2["jwt"] == 0
            and arbre == instantane,
            "idempotence : second passage sans effet sur l'URL objet")

    vierge = copy.deepcopy(avant)
    vierge["run"]["executions"][0]["request"]["url"] = {
        "protocol": "http", "host": ["localhost"], "port": "4000",
        "path": ["api", "students", "me"], "query": [], "variable": [],
    }
    reference = copy.deepcopy(vierge)
    compteurs = module._assainir(vierge)
    verifie(vierge == reference and compteurs["uri"] == 0,
            "URL objet sans identifiant strictement inchangée")

    chaine = copy.deepcopy(avant)
    chaine["run"]["executions"][0]["request"]["url"] = (
        f"http://localhost:4000/api/projects/{OBJECTID}")
    module._assainir(chaine)
    chemin_chaine = chaine["run"]["executions"][0]["request"]["url"]
    verifie(chemin_chaine == "http://localhost:4000/api/projects/[MASQUE]",
            "forme chaîne : ObjectId de path masqué (pas de régression)")

    try:
        module._verifier_invariants(avant, arbre)
        accepte = True
    except module.Refus:
        accepte = False
    verifie(accepte, "masquage des identifiants d'URL accepté par les invariants")

    def refuse(mutation, libelle):
        candidat = copy.deepcopy(arbre)
        mutation(candidat)
        try:
            module._verifier_invariants(avant, candidat)
        except module.Refus:
            verifie(True, libelle)
            return
        verifie(False, libelle)

    refuse(lambda r: r["run"]["executions"][0]["request"]["url"]["path"]
           .__setitem__(0, "[MASQUE]"),
           "segment de path ordinaire masqué : refusé")
    refuse(lambda r: r["run"]["executions"][0]["request"]["url"]["query"][1]
           .__setitem__("value", "[MASQUE]"),
           "valeur de query ordinaire masquée : refusée")
    refuse(lambda r: r["run"]["executions"][0]["request"]["url"]["query"][3]
           .__setitem__("value", "[MASQUE]"),
           "placeholder Postman masqué : refusé")
    refuse(lambda r: r["run"]["executions"][0]["request"]["url"]["host"]
           .__setitem__(0, "[MASQUE]"),
           "libellé de host ordinaire masqué : refusé")
    refuse(lambda r: r["run"]["executions"][0]["request"]["url"]
           .__setitem__("port", "[MASQUE]"),
           "port modifié : refusé")
    refuse(lambda r: r["run"]["executions"][0]["request"]["url"]
           .__setitem__("protocol", "https"),
           "protocole modifié : refusé")
    refuse(lambda r: r["run"]["executions"][0]["request"]["url"]["query"][0]
           .__setitem__("value", "valeur arbitraire"),
           "UUID remplacé par une valeur arbitraire : refusé")
    refuse(lambda r: r["run"]["executions"][0]["request"]["url"]
           .__setitem__("path", ["api"]),
           "liste de segments tronquée : refusée")


if __name__ == "__main__":
    for flux in (sys.stdout, sys.stderr):
        flux.reconfigure(encoding="utf-8", errors="replace")
    module = _charger_module()
    with tempfile.TemporaryDirectory(prefix="p082-") as temporaire:
        dossier = Path(temporaire)
        bloc_a(dossier)
        bloc_b(module)
        bloc_c(module)
        bloc_d(module)
        bloc_e(module)
        bloc_f(dossier)
        bloc_g(dossier)
        bloc_h(dossier)
        bloc_i(dossier)
        bloc_j(module, dossier)
        bloc_k(module, rapport_brut())
        bloc_l(module)
        bloc_m(module)
        bloc_n(module)
    print(f"\n{TOTAL} assertions vertes")

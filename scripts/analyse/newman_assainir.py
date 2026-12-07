#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Assainit un rapport d'exécution Newman avant publication.

Le rapport exporté par ``newman --reporter-json-export`` contient des jetons
d'authentification et des en-têtes sensibles qui ne doivent jamais être
versionnés. Ce script en produit une copie assainie sans toucher aux
statistiques, aux timings, aux codes HTTP ni aux corps de réponse.

Zones traitées
--------------
* ``environment.values[]`` et ``globals.values[]`` : variables dont le nom
  désigne un secret (``baseUrl`` excepté), quelle que soit la forme JSON de
  leur valeur.
* ``collection.variable[]`` et ``collection.item[].variable[]`` (items imbriqués
  compris) : variables dont le nom désigne un secret. Les valeurs entièrement
  paramétrées par des placeholders Postman sont conservées.
* ``collection.item[].request.header[]`` (items imbriqués compris) : en-têtes
  sensibles. Seules les valeurs réduites à des placeholders Postman
  (``Bearer {{studentToken}}``) sont conservées : toute valeur littérale, même
  courte, est masquée.
* ``run.executions[].request|response.header[]`` : en-têtes sensibles, masqués
  systématiquement (les valeurs y sont résolues).
* ``run.executions[].response.cookie[]`` : valeur de chaque cookie, y compris
  opaque.
* ``run.executions[].request.url`` : identifiants techniques (ObjectId, UUID,
  JWT) présents dans l'URL, que Newman la sérialise en chaîne ou en objet
  (``host``, ``path``, ``query``, ``variable``).

Exemples
--------
    python scripts/analyse/newman_assainir.py rapport.brut.json \\
        --sortie docs/mesures/branche-travail/fiabilite/newman/rapport-execution-newman.json

    python scripts/analyse/newman_assainir.py rapport.brut.json --verifier

Codes de retour
---------------
    0  assainissement (ou simulation) réussi
    1  refus explicite : rien n'a été écrit
    2  erreur d'arguments (argparse)
"""

from __future__ import annotations

import argparse
import codecs
import copy
import hashlib
import json
import os
import re
import sys
import tempfile
from pathlib import Path

#: Marqueur de remplacement. Il conserve la structure du document et sert de
#: preuve : on voit *qu'un* secret a été retiré, jamais sa valeur.
MASQUE = "[MASQUE]"

#: Suffixes refusés en destination, même avec ``--force`` : ce sont les
#: rapports bruts, non assainis, qui ne doivent jamais être publiés.
SUFFIXES_INTERDITS = (".brut.json", ".raw.json")

#: En-têtes dont la valeur ne doit jamais être publiée (requête ou réponse).
ENTETES_SENSIBLES = frozenset({
    "authorization",
    "proxy-authorization",
    "cookie",
    "set-cookie",
    "x-api-key",
})

#: Motifs de noms de variables d'environnement Postman à masquer.
MOTIFS_VARIABLES = (
    "token", "password", "passwd", "secret",
    "apikey", "api_key", "authorization", "cookie",
)

#: Variables d'environnement à ne jamais masquer : elles ne portent aucun secret.
VARIABLES_PRESERVEES = frozenset({"baseurl"})

#: Jeton JWT (en-tête, charge utile, signature en base64url).
JWT = re.compile(r"eyJ[A-Za-z0-9_-]{4,}\.[A-Za-z0-9_-]{4,}\.[A-Za-z0-9_-]{4,}")

#: Variable Postman ``{{nom}}``.
PLACEHOLDER = re.compile(r"\{\{[^{}]+\}\}")

#: Schéma d'authentification d'une valeur d'en-tête (« Bearer », « Basic »…).
SCHEMA_AUTH = re.compile(r"^(?P<schema>[A-Za-z][A-Za-z0-9+.\-]*)\s+(?P<reste>\S.*)$")

#: Schémas d'authentification connus : eux seuls peuvent précéder des
#: placeholders dans une valeur conservée, car ils ne portent aucun secret.
SCHEMAS_AUTH = frozenset({
    "bearer", "basic", "token", "digest",
    "negotiate", "apikey", "oauth", "jwt", "hmac",
})

#: Identifiants techniques susceptibles d'apparaître dans une URL.
_IDENTIFIANTS = (
    r"(?:"
    r"[0-9a-fA-F]{24}"                                                  # ObjectId Mongo
    r"|[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-"
    r"[0-9a-fA-F]{4}-[0-9a-fA-F]{12}"                                   # UUID
    r"|eyJ[A-Za-z0-9_.-]{8,}"                                           # JWT en clair
    r")"
)

#: Le lookahead négatif garantit l'idempotence : une valeur déjà masquée
#: (``/[MASQUE]``) ne peut pas être remasquée.
URL_IDS = re.compile(rf"(?P<separateur>[/=]){_IDENTIFIANTS}(?!\[MASQUE\])")

#: Identifiant technique isolé : segment de ``path``, valeur de ``query`` ou de
#: ``variable`` d'une URL objet. Même lookahead négatif que ``URL_IDS``, pour
#: que le second passage ne remasque pas ce qui l'est déjà.
IDENTIFIANT = re.compile(rf"{_IDENTIFIANTS}(?!\[MASQUE\])", re.IGNORECASE)


class Refus(Exception):
    """Erreur bloquante : le script s'arrête sans rien écrire."""


# ---------------------------------------------------------------------------
# Chemins et lecture
# ---------------------------------------------------------------------------

def _meme_chemin(gauche: Path, droite: Path) -> bool:
    """Compare deux chemins de façon fiable, y compris sous Windows."""
    return os.path.normcase(str(gauche.resolve())) == os.path.normcase(str(droite.resolve()))


def _nom_interdit(chemin: Path) -> bool:
    """Vrai si le nom de destination est un rapport brut."""
    nom = chemin.name.lower()
    return any(nom.endswith(suffixe) for suffixe in SUFFIXES_INTERDITS)


def _lire(chemin: Path):
    """Lit le rapport en conservant BOM, style de fin de ligne et saut final."""
    octets = chemin.read_bytes()
    bom = octets.startswith(codecs.BOM_UTF8)
    texte = octets.decode("utf-8-sig")
    fin_ligne = "\r\n" if "\r\n" in texte else "\n"
    saut_final = texte.endswith("\n")
    return octets, texte, bom, fin_ligne, saut_final


def _charger(texte: str, source: Path):
    """Analyse le JSON et vérifie la structure minimale d'un rapport Newman."""
    try:
        objet = json.loads(texte)
    except json.JSONDecodeError as erreur:
        raise Refus(
            f"Refus : {source.name} n'est pas un JSON valide "
            f"({erreur.msg}, ligne {erreur.lineno})"
        ) from erreur
    if not isinstance(objet, dict) or "run" not in objet:
        raise Refus(
            f"Refus : {source.name} n'a pas la structure d'un rapport Newman "
            f"(clé « run » absente)"
        )
    return objet


def _serialiser(objet, fin_ligne: str, saut_final: bool) -> str:
    """Sérialise en ``indent=2`` en restituant CRLF et le saut final d'origine."""
    texte = json.dumps(objet, indent=2, ensure_ascii=False)
    if fin_ligne != "\n":
        texte = texte.replace("\n", fin_ligne)
    if saut_final:
        texte += fin_ligne
    return texte


# ---------------------------------------------------------------------------
# Masquage
# ---------------------------------------------------------------------------

def _entete_sensible(nom) -> bool:
    return isinstance(nom, str) and nom.strip().lower() in ENTETES_SENSIBLES


def _variable_sensible(nom) -> bool:
    """Vrai si la variable d'environnement porte un secret (``baseUrl`` exclue)."""
    if not isinstance(nom, str):
        return False
    normalise = nom.strip().lower()
    if normalise in VARIABLES_PRESERVEES:
        return False
    return any(motif in normalise for motif in MOTIFS_VARIABLES)


def _valeur_sans_secret(valeur: str) -> bool:
    """Vrai si la valeur ne porte aucun matériel secret.

    Aucune tolérance de longueur : une valeur littérale, même courte
    (``Bearer x``, ``abc123``), est masquée. Seules les valeurs entièrement
    paramétrées par des placeholders Postman (``{{…}}``) sont conservées, avec
    au plus le schéma d'authentification qui les documente :
    ``Bearer {{studentToken}}`` et ``{{studentToken}}`` passent,
    ``Bearer prefix{{studentToken}}``, ``Bearer {{token}}-x`` et ``Bearer eyJ…``
    sont masqués.
    """
    if not isinstance(valeur, str) or JWT.search(valeur):
        return False
    if not PLACEHOLDER.search(valeur):
        return False          # aucune variable : valeur littérale, donc masquée
    reste = PLACEHOLDER.sub("", valeur).strip()
    if not reste:
        return True           # valeur entièrement paramétrée
    # Seul un schéma d'authentification connu peut accompagner les placeholders.
    return reste.lower() in SCHEMAS_AUTH


def _deja_masque(valeur) -> bool:
    """Vrai si la valeur porte déjà le marqueur : second passage sans effet."""
    if not isinstance(valeur, str):
        return valeur == MASQUE
    return valeur == MASQUE or valeur.endswith(" " + MASQUE)


def _masquer_entete(valeur: str) -> str:
    """Masque une valeur d'en-tête en conservant le schéma d'authentification."""
    correspondance = SCHEMA_AUTH.match(valeur.strip())
    if correspondance:
        return f"{correspondance.group('schema')} {MASQUE}"
    return MASQUE


def _masquer_uri(valeur: str):
    """Masque les identifiants présents dans une URL. Retourne (texte, nombre)."""
    return URL_IDS.subn(lambda m: f"{m.group('separateur')}{MASQUE}", valeur)


def _masquer_identifiants(valeur: str, stats=None):
    """Masque les identifiants techniques isolés d'un texte.

    Retourne ``(texte, nombre)``. Une valeur ordinaire ou un placeholder
    Postman est conservé tel quel : seuls les ObjectId, UUID et JWT reconnus
    sont remplacés. ``stats`` permet de comptabiliser les JWT rencontrés.
    """
    if not isinstance(valeur, str):
        return valeur, 0
    if stats is not None:
        stats["jwt"] += len(JWT.findall(valeur))
    return IDENTIFIANT.subn(MASQUE, valeur)


def _assainir_url(bloc, stats: dict) -> None:
    """Masque les identifiants d'une URL : chaîne brute ou objet Postman.

    Newman sérialise ``request.url`` tantôt en chaîne, tantôt en objet
    ``{host, path, port, protocol, query, variable}``. Les deux formes sont
    couvertes, et ``host`` y est une liste de libellés. Seuls les identifiants
    techniques reconnus sont remplacés : valeurs ordinaires, placeholders et
    champs techniques (``port``, ``protocol``) restent intacts.
    """
    url = bloc.get("url")
    if isinstance(url, str):
        stats["jwt"] += len(JWT.findall(url))
        url_assainie, nombre = _masquer_uri(url)
        if nombre:
            bloc["url"] = url_assainie
            stats["uri"] += nombre
        return
    if not isinstance(url, dict):
        return

    masques = 0

    hote = url.get("host")
    if isinstance(hote, str):
        hote_assaini, nombre = _masquer_identifiants(hote, stats)
        if nombre:
            url["host"] = hote_assaini
            masques += nombre
    elif isinstance(hote, list):
        for indice, libelle in enumerate(hote):
            if not isinstance(libelle, str):
                continue
            libelle_assaini, nombre = _masquer_identifiants(libelle, stats)
            if nombre:
                hote[indice] = libelle_assaini
                masques += nombre

    segments = url.get("path")
    if isinstance(segments, list):
        for indice, segment in enumerate(segments):
            if not isinstance(segment, str):
                continue
            segment_assaini, nombre = _masquer_identifiants(segment, stats)
            if nombre:
                segments[indice] = segment_assaini
                masques += nombre

    for cle in ("query", "variable"):
        entrees = url.get(cle)
        if not isinstance(entrees, list):
            continue
        for entree in entrees:
            if not isinstance(entree, dict):
                continue
            valeur = entree.get("value")
            if not isinstance(valeur, str):
                continue
            valeur_assainie, nombre = _masquer_identifiants(valeur, stats)
            if nombre:
                entree["value"] = valeur_assainie
                masques += nombre

    stats["uri"] += masques


def _masquer_entetes(liste, stats: dict, compteur: str = "entetes",
                     garder_sans_secret: bool = False) -> None:
    """Masque les en-têtes sensibles d'une liste ``[{key, value, ...}]``.

    Une structure inattendue (``None``, liste vide, dict, entrée non dict,
    entrée sans ``key``, ``value`` nulle) est ignorée sans lever d'exception :
    le rapport reste exploitable, et le contrôle de jetons résiduels bloque la
    publication si un secret a malgré tout échappé au masquage.

    ``garder_sans_secret`` n'est utilisé que pour ``collection`` : une valeur
    entièrement paramétrée y est conservée telle quelle.
    """
    if not isinstance(liste, list):
        return
    for entete in liste:
        if not isinstance(entete, dict):
            continue
        if not _entete_sensible(entete.get("key", entete.get("name"))):
            continue
        valeur = entete.get("value")
        if valeur is None:
            continue
        if not isinstance(valeur, str):
            valeur = str(valeur)
        if _deja_masque(valeur):
            continue
        if garder_sans_secret and _valeur_sans_secret(valeur):
            continue
        stats["jwt"] += len(JWT.findall(valeur))
        entete["value"] = _masquer_entete(valeur)
        stats[compteur] += 1


def _masquer_collection(noeud, stats: dict) -> None:
    """Parcourt récursivement ``collection.item[]``.

    Masque, à chaque nœud, les variables de collection (``variable[]``) puis
    les en-têtes de requête. Les deux règles de conservation diffèrent : un
    en-tête peut garder un schéma d'authentification, une variable sensible ne
    garde que le nom.
    """
    if not isinstance(noeud, dict):
        return
    _masquer_liste_variables(
        noeud.get("variable"), stats,
        compteur="variables_collection", garder_sans_secret=True,
    )
    request = noeud.get("request")
    if isinstance(request, dict):
        for cle in ("header", "headers"):
            _masquer_entetes(
                request.get(cle), stats,
                compteur="collection", garder_sans_secret=True,
            )
    items = noeud.get("item")
    if isinstance(items, list):
        for enfant in items:
            _masquer_collection(enfant, stats)


def _masquer_cookies(liste, stats: dict) -> None:
    """Masque la valeur de chaque cookie de réponse, y compris opaque.

    Seule ``value`` est remplacée : ``name``, ``domain``, ``path``, ``expires``
    et les autres métadonnées restent inchangés, ce qui préserve la preuve que
    le cookie a bien été posé.
    """
    if not isinstance(liste, list):
        return
    for cookie in liste:
        if not isinstance(cookie, dict):
            continue
        valeur = cookie.get("value")
        if valeur is None or _deja_masque(valeur):
            continue
        if isinstance(valeur, str):
            stats["jwt"] += len(JWT.findall(valeur))
        cookie["value"] = MASQUE
        stats["cookies"] += 1


def _masquer_liste_variables(valeurs, stats: dict, compteur: str = "env",
                             garder_sans_secret: bool = False) -> None:
    """Masque les variables sensibles d'une liste ou d'un dict d'entrées.

    Utilisé pour ``environment.values``, ``globals.values``,
    ``collection.variable`` et ``collection.item[].variable``. Toute valeur
    JSON non nulle est remplacée, y compris les valeurs qui ne sont pas des
    chaînes (liste, objet, nombre, booléen) : une forme inattendue ne doit
    jamais laisser fuiter un secret. Une structure inattendue est ignorée sans
    exception.

    ``garder_sans_secret`` conserve les valeurs entièrement paramétrées par des
    placeholders Postman : elles ne portent aucun secret et documentent la
    collection. Il n'est pas utilisé pour l'environnement, dont les valeurs
    sont résolues à l'exécution.
    """
    # Forme inattendue mais plausible : un dictionnaire nom -> valeur.
    if isinstance(valeurs, dict):
        for nom, valeur in list(valeurs.items()):
            if not _variable_sensible(nom) or valeur is None or _deja_masque(valeur):
                continue
            if (garder_sans_secret and isinstance(valeur, str)
                    and _valeur_sans_secret(valeur)):
                continue
            if isinstance(valeur, str):
                stats["jwt"] += len(JWT.findall(valeur))
            valeurs[nom] = MASQUE
            stats[compteur] += 1
        return

    if not isinstance(valeurs, list):
        return

    for entree in valeurs:
        if not isinstance(entree, dict):
            continue
        if not _variable_sensible(entree.get("key", entree.get("name"))):
            continue
        if "value" not in entree:
            continue
        valeur = entree["value"]
        if valeur is None or _deja_masque(valeur):
            continue
        if (garder_sans_secret and isinstance(valeur, str)
                and _valeur_sans_secret(valeur)):
            continue
        if isinstance(valeur, str):
            stats["jwt"] += len(JWT.findall(valeur))
        entree["value"] = MASQUE
        stats[compteur] += 1


def _masquer_variables(environnement, stats: dict) -> None:
    """Masque les variables d'environnement sensibles (``baseUrl`` préservé)."""
    if not isinstance(environnement, dict):
        return
    _masquer_liste_variables(environnement.get("values"), stats, "env")


def _masquer_globals(globale, stats: dict) -> None:
    """Masque les variables globales sensibles (``globals.values``)."""
    if not isinstance(globale, dict):
        return
    _masquer_liste_variables(
        globale.get("values"), stats,
        compteur="variables_collection", garder_sans_secret=True,
    )


def _assainir(rapport) -> dict:
    """Masque secrets, en-têtes et cookies en place. Retourne les compteurs.

    Le compteur ``jwt`` est incrémenté *avant* remplacement : il compte donc
    les occurrences réellement présentes dans le rapport source.
    """
    stats = {"jwt": 0, "entetes": 0, "collection": 0,
             "cookies": 0, "env": 0, "variables_collection": 0, "uri": 0}
    if not isinstance(rapport, dict):
        raise Refus("Refus : le rapport n'est pas un objet JSON Newman")

    _masquer_variables(rapport.get("environment"), stats)
    _masquer_collection(rapport.get("collection"), stats)
    _masquer_globals(rapport.get("globals"), stats)

    execution_run = rapport.get("run")
    executions = execution_run.get("executions") if isinstance(execution_run, dict) else None
    if executions is None:
        return stats
    if not isinstance(executions, list):
        raise Refus("Refus : run.executions n'est pas une liste")

    for execution in executions:
        if not isinstance(execution, dict):
            continue
        for cote in ("request", "response"):
            bloc = execution.get(cote)
            if not isinstance(bloc, dict):
                continue
            for cle in ("header", "headers"):
                _masquer_entetes(bloc.get(cle), stats)
            if cote == "request":
                _assainir_url(bloc, stats)
            else:
                _masquer_cookies(bloc.get("cookie"), stats)

    return stats


# ---------------------------------------------------------------------------
# Contrôles
# ---------------------------------------------------------------------------

def _chemin_collection(parties) -> bool:
    """``$.collection.item[i](.item[j])*.request.header[k].value``."""
    if len(parties) < 6:
        return False
    if parties[0] != "collection" or parties[1] != "item":
        return False
    if parties[-1] != "value" or not isinstance(parties[-2], int):
        return False
    if parties[-3] not in ("header", "headers") or parties[-4] != "request":
        return False
    # Tête : ["collection", "item", i] puis ("item", j) répétés pour chaque
    # dossier imbriqué, d'où une longueur impaire et l'alternance int / "item".
    corps = parties[2:-4]
    if len(corps) % 2 != 1:
        return False
    if not all(isinstance(corps[rang], int) for rang in range(0, len(corps), 2)):
        return False
    return all(corps[rang] == "item" for rang in range(1, len(corps), 2))


def _chemin_execution(parties) -> bool:
    """Chemins maskables sous ``$.run.executions[i]``."""
    if len(parties) < 5 or parties[0] != "run" or parties[1] != "executions":
        return False
    if not isinstance(parties[2], int):
        return False
    # $.run.executions[i].request.url
    if len(parties) == 5:
        return parties[3] == "request" and parties[4] == "url"
    # $.run.executions[i].request.url.host (host sous forme de chaîne)
    if len(parties) == 6:
        return (parties[3] == "request" and parties[4] == "url"
                and parties[5] == "host")
    # $.run.executions[i].request.url.host[j] et .path[j]
    if len(parties) == 7:
        if (parties[3] == "request" and parties[4] == "url"
                and parties[5] in ("host", "path")
                and isinstance(parties[6], int)):
            return True
        return (
            parties[3] in ("request", "response")
            and parties[4] in ("header", "headers", "cookie")
            and isinstance(parties[5], int)
            and parties[6] == "value"
        )
    # $.run.executions[i].request.url.query[j].value et .variable[j].value
    if len(parties) == 8:
        return (
            parties[3] == "request"
            and parties[4] == "url"
            and parties[5] in ("query", "variable")
            and isinstance(parties[6], int)
            and parties[7] == "value"
        )
    return False


def _chemin_variable(parties) -> bool:
    """``$.environment.values[i].value`` ou ``$.environment.values.<nom>``."""
    if len(parties) < 3 or parties[0] != "environment" or parties[1] != "values":
        return False
    reste = parties[2:]
    if len(reste) == 2:
        return isinstance(reste[0], int) and reste[1] == "value"
    if len(reste) == 1:
        return isinstance(reste[0], str)
    return False


def _chemin_globale(parties) -> bool:
    """``$.globals.values[i].value`` ou ``$.globals.values.<nom>``."""
    if len(parties) < 3 or parties[0] != "globals" or parties[1] != "values":
        return False
    reste = parties[2:]
    if len(reste) == 2:
        return isinstance(reste[0], int) and reste[1] == "value"
    if len(reste) == 1:
        return isinstance(reste[0], str)
    return False


def _chemin_variable_collection(parties) -> bool:
    """Chemins des variables de collection, y compris items imbriqués.

    ``$.collection.variable[i].value``, ``$.collection.variable.<nom>`` et
    ``$.collection.item[i](.item[j])*.variable[i].value``.
    """
    if len(parties) == 4:
        return (parties[0] == "collection" and parties[1] == "variable"
                and isinstance(parties[2], int) and parties[3] == "value")
    if len(parties) == 3:
        return (parties[0] == "collection" and parties[1] == "variable"
                and isinstance(parties[2], str))
    if len(parties) < 6:
        return False
    if (parties[-3] != "variable" or parties[-1] != "value"
            or not isinstance(parties[-2], int)):
        return False
    if parties[0] != "collection" or parties[1] != "item":
        return False
    corps = parties[2:-3]
    if len(corps) % 2 != 1:
        return False
    if not all(isinstance(corps[rang], int) for rang in range(0, len(corps), 2)):
        return False
    return all(corps[rang] == "item" for rang in range(1, len(corps), 2))


def _chemin_en_nom(chemin) -> bool:
    """Chemins ``<conteneur>.<nom>`` dont le nom est porté par le chemin."""
    if len(chemin) != 3 or not isinstance(chemin[-1], str):
        return False
    if chemin[1] == "values" and chemin[0] in ("environment", "globals"):
        return True
    return chemin[0] == "collection" and chemin[1] == "variable"


def _noeud_parent(racine, chemin):
    """Nœud qui contient le champ ``chemin[-1]`` (``None`` si introuvable)."""
    if not chemin:
        return None
    noeud = racine
    for partie in chemin[:-1]:
        if isinstance(noeud, dict) and partie in noeud:
            noeud = noeud[partie]
        elif (isinstance(noeud, list) and isinstance(partie, int)
              and 0 <= partie < len(noeud)):
            noeud = noeud[partie]
        else:
            return None
    return noeud


def _nom_champ(chemin, racine):
    """Nom déclaré du champ modifié : en-tête, variable ou cookie.

    Le nom est relu dans le document d'origine (``key``, à défaut ``name``), ou
    directement dans le chemin pour les formes ``<conteneur>.<nom>``.
    """
    if not chemin:
        return None
    if _chemin_en_nom(chemin):
        return chemin[-1]
    parent = _noeud_parent(racine, chemin)
    if not isinstance(parent, dict):
        return None
    nom = parent.get("key", parent.get("name"))
    return nom if isinstance(nom, str) else None


def _champ_modifiable(chemin, racine) -> bool:
    """Liste blanche : chemin masquable *et* nom réellement sensible.

    Le nom est relu dans le document d'origine : masquer la valeur d'un en-tête
    ``Accept``, d'une variable ``baseUrl`` ou d'une variable de collection
    ``studentEmail`` est refusé, quelle que soit la forme du chemin JSON.
    """
    nom = _nom_champ(chemin, racine)
    if (_chemin_variable(chemin) or _chemin_globale(chemin)
            or _chemin_variable_collection(chemin)):
        return _variable_sensible(nom)
    if _chemin_collection(chemin):
        return _entete_sensible(nom)
    if not _chemin_execution(chemin):
        return False
    if len(chemin) == 5:            # $.run.executions[i].request.url
        return True
    if chemin[4] in ("url", "cookie"):
        # Valeur de cookie ou élément d'URL objet : ``_masquage_attendu``
        # n'accepte que la substitution d'un identifiant reconnu.
        return True
    return _entete_sensible(nom)


def _masquage_attendu(avant, apres, chemin=()) -> bool:
    """Vrai si ``apres`` est exactement une forme masquée de ``avant``.

    Pour un élément d'URL objet (``host``, ``path``, ``query``, ``variable``),
    seule la substitution d'un identifiant reconnu est admise : remplacer un
    libellé ordinaire par ``[MASQUE]`` reste refusé.
    """
    if len(chemin) > 5 and chemin[4] == "url":
        return (isinstance(avant, str)
                and apres == IDENTIFIANT.sub(MASQUE, avant))
    if apres == MASQUE:
        return True
    if not isinstance(avant, str) or not isinstance(apres, str):
        return False
    if apres == _masquer_entete(avant):
        return True
    return apres == _masquer_uri(avant)[0]


def _verifier_invariants(avant, apres, chemin: tuple = (), racine=None) -> None:
    """Refuse toute différence hors des zones masquables réellement sensibles.

    Deux conditions sont exigées : le chemin JSON doit être masquable *et* le
    nom du champ (en-tête, variable d'environnement, variable de collection,
    variable globale, cookie) doit être sensible. Un en-tête ``Accept`` ou une
    variable ``baseUrl`` ne peuvent donc jamais devenir ``[MASQUE]`` : la
    modification est refusée avant toute publication.

    C'est aussi le contrôle qui garantit que statistiques, timings, codes HTTP,
    corps de réponse, métadonnées de cookies, noms d'items et assertions
    restent strictement identiques.
    """
    if racine is None:
        racine = avant
    emplacement = "$" + "".join(
        f"[{partie}]" if isinstance(partie, int) else f".{partie}"
        for partie in chemin
    )
    if isinstance(avant, dict) and isinstance(apres, dict):
        if list(avant.keys()) != list(apres.keys()):
            raise Refus(f"Refus : clés modifiées en {emplacement}")
        for cle in avant:
            _verifier_invariants(avant[cle], apres[cle], chemin + (cle,), racine)
        return
    if isinstance(avant, list) and isinstance(apres, list):
        if len(avant) != len(apres):
            raise Refus(f"Refus : taille de liste modifiée en {emplacement}")
        for indice, (element_avant, element_apres) in enumerate(zip(avant, apres)):
            _verifier_invariants(
                element_avant, element_apres, chemin + (indice,), racine
            )
        return
    if avant == apres:
        return
    if (_champ_modifiable(chemin, racine)
            and _masquage_attendu(avant, apres, chemin)):
        return
    raise Refus(f"Refus : valeur modifiée hors zone masquable en {emplacement}")


def _controle_jetons_residuels(texte: str, origine: str) -> None:
    residuels = JWT.findall(texte)
    if residuels:
        raise Refus(
            f"Refus : {len(residuels)} jeton(s) JWT résiduel(s) détecté(s) dans {origine}"
        )


# ---------------------------------------------------------------------------
# Écriture atomique
# ---------------------------------------------------------------------------

def _ecrire(destination: Path, contenu: bytes, attendu) -> None:
    """Écrit dans un fichier temporaire du même dossier, valide, puis remplace.

    ``os.replace`` est atomique sur le même système de fichiers : un échec de
    validation laisse la destination intacte et ne laisse aucun ``.tmp``.
    """
    dossier = destination.parent
    if not dossier.is_dir():
        raise Refus(f"Refus : dossier de destination inexistant : {dossier}")

    descripteur, temporaire = tempfile.mkstemp(
        prefix=f".{destination.name}.", suffix=".tmp", dir=str(dossier)
    )
    chemin_temporaire = Path(temporaire)
    try:
        with os.fdopen(descripteur, "wb") as flux:
            flux.write(contenu)
            flux.flush()
            os.fsync(flux.fileno())

        # Relecture depuis le disque : ce qui sera publié est ce qui est validé.
        relu = chemin_temporaire.read_bytes()
        if relu != contenu:
            raise Refus("Refus : relecture du fichier temporaire différente du contenu calculé")
        texte_relu = relu.decode("utf-8-sig")
        _controle_jetons_residuels(texte_relu, "le fichier temporaire")
        if json.loads(texte_relu) != attendu:
            raise Refus("Refus : la relecture du fichier temporaire diffère de l'objet assaini")

        os.replace(chemin_temporaire, destination)
    except BaseException:
        if chemin_temporaire.exists():
            chemin_temporaire.unlink()
        raise


# ---------------------------------------------------------------------------
# Interface
# ---------------------------------------------------------------------------

def _resume(stats: dict) -> str:
    return (
        f"{stats['jwt']} jwt, {stats['entetes']} entetes, "
        f"{stats['collection']} collection, {stats['cookies']} cookies, "
        f"{stats['env']} env, {stats['uri']} uri, "
        f"{stats['variables_collection']} var-collection"
    )


def _analyseur_arguments() -> argparse.ArgumentParser:
    analyseur = argparse.ArgumentParser(
        prog="newman_assainir.py",
        description="Assainit un rapport d'exécution Newman avant publication.",
    )
    analyseur.add_argument(
        "source", help="rapport Newman brut exporté par --reporter-json-export"
    )
    analyseur.add_argument(
        "--sortie", "-s",
        help="destination du rapport assaini (obligatoire hors mode --verifier)",
    )
    analyseur.add_argument(
        "--force", action="store_true",
        help="autorise l'écrasement d'une destination existante",
    )
    analyseur.add_argument(
        "--verifier", action="store_true",
        help="simulation : compte les secrets sans rien écrire",
    )
    return analyseur


def _simuler(source: Path, octets_avant: bytes, bom: bool, stats: dict) -> int:
    """Mode vérification : aucune écriture, même temporaire."""
    empreinte_avant = hashlib.sha256(octets_avant).hexdigest()
    stat_avant = source.stat()

    octets_apres = source.read_bytes()
    stat_apres = source.stat()

    if (
        hashlib.sha256(octets_apres).hexdigest() != empreinte_avant
        or stat_avant.st_mtime_ns != stat_apres.st_mtime_ns
    ):
        raise Refus("Refus : le rapport source a été modifié pendant la simulation")

    print(f"Simulation OK: {_resume(stats)}")
    print(f"  aucune écriture — sha256 du rapport inchangé : {empreinte_avant}")
    print(f"  BOM : {'oui' if bom else 'non'}")
    return 0


def _executer(arguments=None) -> int:
    options = _analyseur_arguments().parse_args(arguments)

    source = Path(options.source)
    if not source.is_file():
        print(f"Refus : rapport source introuvable : {source}", file=sys.stderr)
        return 1

    octets_source, texte_source, bom, fin_ligne, saut_final = _lire(source)

    rapport = _charger(texte_source, source)
    reference = copy.deepcopy(rapport)
    stats = _assainir(rapport)
    _verifier_invariants(reference, rapport)

    texte = _serialiser(rapport, fin_ligne, saut_final)
    _controle_jetons_residuels(texte, "le rapport assaini")

    if options.verifier:
        return _simuler(source, octets_source, bom, stats)

    if not options.sortie:
        print("Refus : --sortie est obligatoire hors mode --verifier", file=sys.stderr)
        return 1

    destination = Path(options.sortie)

    # Refus absolus : jamais contournables, ni par --force ni autrement.
    if _nom_interdit(destination):
        raise Refus(
            f"Refus : destination interdite (rapport brut non assaini) : {destination.name}"
        )
    if _meme_chemin(source, destination):
        raise Refus("Refus : la source et la destination sont le même fichier")

    # --force ne sert qu'à autoriser l'écrasement d'une destination existante.
    if destination.exists() and not options.force:
        raise Refus(
            f"Refus : destination déjà présente (utiliser --force) : {destination.name}"
        )

    contenu = (codecs.BOM_UTF8 if bom else b"") + texte.encode("utf-8")
    _ecrire(destination, contenu, rapport)

    print(f"Assainissement OK : {_resume(stats)}")
    print(f"  source      : {source}")
    print(f"  destination : {destination}")
    return 0


def main(arguments=None) -> int:
    try:
        return _executer(arguments)
    except Refus as refus:
        print(str(refus), file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())

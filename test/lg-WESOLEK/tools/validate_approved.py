#!/usr/bin/env python3
"""Read-only validation of additional WESOŁEK cards for the existing web/LG loader."""
import argparse
import json
import re
import sys
import unicodedata
from pathlib import Path
from urllib.parse import urlsplit

ALLOWED = {"id", "approved", "category", "title", "text", "credit", "url",
           "rights_basis", "rights_detail"}
CATEGORIES = {"net", "literature", "film", "own"}
RIGHTS = {"public_domain", "open_license", "permission", "original"}
ID = re.compile(r"^[A-Za-z0-9][A-Za-z0-9._-]{0,99}$")

def normalized(value):
    return " ".join(unicodedata.normalize("NFC", value).casefold().split())

def valid_url(value):
    if not isinstance(value, str) or not value.startswith("https://"):
        return False
    if len(value) > 2048 or any(c.isspace() or c in "<>\\" for c in value):
        return False
    try:
        parts = urlsplit(value)
        return bool(parts.hostname) and parts.username is None and parts.password is None
    except ValueError:
        return False

def validate(data):
    if not isinstance(data, list):
        return ["JSON musi być tablicą kart."]
    errors, ids, texts = [], set(), set()
    for i, card in enumerate(data, 1):
        prefix = f"Karta {i}: "
        def err(msg):
            errors.append(prefix + msg)
        if not isinstance(card, dict):
            err("oczekiwano obiektu")
            continue
        if set(card) - ALLOWED:
            err("nieznane pola (możliwe metadane prywatne): " + ", ".join(sorted(set(card) - ALLOWED)))
        if card.get("approved") is not True:
            err("approved musi być true; szkice nie mogą trafić do publicznego pliku")
        ident = card.get("id")
        if not isinstance(ident, str) or not ID.fullmatch(ident):
            err("wymagany trwały identyfikator id")
        elif ident in ids:
            err("powtórzony id")
        else:
            ids.add(ident)
        category = card.get("category")
        if not isinstance(category, str) or category not in CATEGORIES:
            err("nieobsługiwana kategoria: net, literature, film, own")
        for field in ("title", "text", "credit", "rights_detail"):
            value = card.get(field)
            if not isinstance(value, str) or not value.strip():
                err(f"{field} musi być niepustym tekstem")
        value = card.get("text")
        if isinstance(value, str):
            # Match JavaScript String.length (UTF-16), not Python code-point count.
            try:
                if len(value.encode("utf-16-le")) // 2 > 900:
                    err("text przekracza 900 jednostek UTF-16")
            except UnicodeEncodeError:
                err("text zawiera nieprawidłową sekwencję Unicode")
            key = normalized(value)
            if key and key in texts:
                err("powtórzony tekst")
            texts.add(key)
        url = card.get("url", "")
        if url != "" and not valid_url(url):
            err("url musi być poprawnym adresem HTTPS bez danych logowania")
        if category != "own" and not valid_url(url):
            err("źródło zewnętrzne wymaga url HTTPS")
        rights = card.get("rights_basis")
        if not isinstance(rights, str) or rights not in RIGHTS:
            err("wymagana podstawa praw: public_domain, open_license, permission, original")
        elif rights == "original" and category != "own":
            err("original jest zarezerwowane dla utworu własnego")
    return errors

def self_test():
    base = {"id":"example-001","approved":True,"category":"own","title":"Test",
            "text":"Przykładowy wpis testowy", "credit":"Test",
            "rights_basis":"original","rights_detail":"Fixture, nie do publikacji"}
    assert not validate([])
    assert not validate([base])
    assert validate([base, dict(base, id="example-002")])
    assert validate([dict(base, approved=False)])
    assert validate([dict(base, text="😀"*451)])
    assert validate([dict(base, category="literature", rights_basis="public_domain")])
    assert validate([dict(base, rights_basis="rights_pending")])
    assert validate([dict(base, private_notes="not public")])
    external = dict(base, category="literature", url="https://example.org/source",
                    rights_basis="public_domain")
    assert not validate([external])
    assert validate([dict(external, url="https://user:pass@example.org/source")])
    print("Testy walidatora: OK")

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("path", nargs="?", type=Path,
                        default=Path(__file__).resolve().parents[1] / "approved.json")
    parser.add_argument("--self-test", action="store_true")
    args = parser.parse_args()
    if args.self_test:
        self_test()
    def unique_keys(pairs):
        result = {}
        for k, v in pairs:
            if k in result:
                raise ValueError(f"Powtórzony klucz JSON: {k}")
            result[k] = v
        return result
    try:
        data = json.loads(args.path.read_text(encoding="utf-8"), object_pairs_hook=unique_keys)
        errors = validate(data)
    except (OSError, UnicodeError, ValueError) as exc:
        print(f"Błąd odczytu JSON: {exc}", file=sys.stderr)
        return 1
    if errors:
        print("\n".join(errors), file=sys.stderr)
        return 1
    print(f"approved.json: {len(data)} dodatkowych kart; format OK.")
    print("Walidacja techniczna nie oznacza zatwierdzenia praw autorskich ani treści.")
    return 0

if __name__ == "__main__":
    raise SystemExit(main())

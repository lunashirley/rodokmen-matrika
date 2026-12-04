"""Testy rozšířeného exportu (tools/export_struktura.py) na tvarech, které v data/osoby.py opravdu jsou.
Spuštění z kořene projektu:  python -I -X utf8 -m pytest tests/export/test_export_struktura.py -q"""
import importlib.util, os

_spec = importlib.util.spec_from_file_location(
    "export_struktura", os.path.join(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "skills", "rodokmen", "tools"), "export_struktura.py"))
es = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(es)

MISTA = {
    "Holice": {"re": "Holic", "lat": 1, "lon": 1},
    "Lhota": {"re": "Lhot", "lat": 1, "lon": 1},
    "Horní Branná": {"re": "Horní Bran", "lat": 1, "lon": 1},
    "Staré Město": {"re": r"Star\w* Měst", "lat": 1, "lon": 1},
    "Ostřetín": {"re": "Ostřetín", "lat": 1, "lon": 1},
    "Ústí nad Orlicí": {"re": "Ústí nad Orl", "lat": 1, "lon": 1},
    "Pardubice": {"re": "Pardubice", "lat": 1, "lon": 1},
}
PL = es.Places(MISTA)


def fact(s):
    return es.parse_fact(s, PL)


# ---------------------------------------------------------------- dates

def test_exact_date():
    assert es.parse_date("12. 3. 1873 Hořice")[0] == dict(y=1873, m=3, d=12, q="exact")


def test_qualifiers():
    assert es.parse_date("asi 1845 (26 let)")[0] == dict(y=1845, q="approx")
    assert es.parse_date("před 10. 7. 1883")[0] == dict(y=1883, m=7, d=10, q="before")
    assert es.parse_date("mezi 1881 a 1907")[0] == dict(y=1881, y2=1907, q="range")
    assert es.parse_date("po 1921")[0] == dict(y=1921, q="after")


def test_month_forms():
    assert es.parse_date("asi 4/1976 (od rodiny)")[0] == dict(y=1976, m=4, q="approx")
    assert es.parse_date("V 1845 Anežka")[0] == dict(y=1845, m=5, q="exact")   # římský měsíc
    assert es.parse_date("asi 1851/52 (20 let)")[0] == dict(y=1851, y2=1852, q="approx")


def test_uncertain_reading():
    d, rest = es.parse_date("1789 (?) Holice")
    assert d == dict(y=1789, q="exact", uncertain=True) and rest.strip() == "Holice"


def test_years_field():
    assert es.parse_years_field("1850–1910") == (dict(y=1850, q="exact"), dict(y=1910, q="exact"))
    assert es.parse_years_field("asi 1720 – před 1785") == (dict(y=1720, q="approx"), dict(y=1785, q="before"))
    assert es.parse_years_field("* 1931") == (dict(y=1931, q="exact"), None)
    assert es.parse_years_field("? – před 1743") == (None, dict(y=1743, q="before"))
    assert es.parse_years_field("?") == (None, None)


# ---------------------------------------------------------------- facts

def test_birth_with_place_and_house():
    e = fact("* 28. 1. 1822 Holice čp. 7")
    assert (e["type"], e["date"]["d"], e["place"], e["house"], e["text"]) == ("birth", 28, "holice", 7, "")


def test_death_keeps_cause_and_notes():
    e = fact("† 22. 9. 1867 Staré Město čp. 57 na choleru, 30 let (pohřeb 24. 9.)")
    assert e["place"] == "stare-mesto" and e["house"] == 57
    assert e["text"] == "na choleru, 30 let" and e["notes"] == ["pohřeb 24. 9."]


def test_multiword_place_and_preposition():
    e = fact("pohřben v Ústí nad Orlicí (společný hrob Nováků a Dvořáků)")
    assert (e["type"], e["place"], e["text"], e["sourceKind"]) == ("burial", "usti-nad-orlici", "", "grave")


def test_place_off_map_is_named():
    e = fact("* 11. 2. 1902 Nová Ves čp. 57")
    assert e.get("place") is None and e["placeName"] == "Nová Ves" and e["house"] == 57


def test_marriage_partner_and_order():
    e = fact("× (1.) 5. 6. 1900 Ostřetín Josef Svoboda z Vysokého čp. 10 († 7. 3. 1903 na zánět ledvin, 29 let)")
    assert e["nth"] == 1 and e["partner"] == {"name": "Josef Svoboda"} and "house" not in e
    e = fact("× 16. 10. 1948 Pardubice (P. Maria) Marta Svobodová")
    assert e["place"] == "pardubice" and e["partner"]["name"] == "Marta Svobodová" and e["notes"] == ["P. Maria"]


def test_occupation_with_attested_years():
    e = fact("arcibiskupský hajný na Lhotě (1922)")
    assert (e["type"], e["years"], e["place"]) == ("occupation", [1922], "lhota")
    assert "date" not in e


def test_date_inside_parentheses_is_not_the_event_date():
    e = fact("1. manželka Alžběta († 25. 8. 1812 Holice čp. 7, 27 (?) let)")
    assert "date" not in e and e["type"] == "other"


def test_origin_and_residence():
    assert fact("ze Starého Města")["type"] == "origin"
    assert fact("bydlela ve Lhotě čp. 133 (1883)")["type"] == "residence"


# ---------------------------------------------------------------- names

def test_names():
    assert es.parse_name("Jana Dvořáková (Johana Smith)") == dict(
        nameUncertain=False, knownAs="Johana Smith", given="Jana", surname="Dvořáková")
    assert es.parse_name("Pavel (?) Horáček")["nameUncertain"] is True
    assert es.parse_name("Rozálie (rodné příjmení nečitelné)") == dict(
        nameUncertain=False, nameNote="rodné příjmení nečitelné", given="Rozálie", surname=None)
    n = es.parse_name("Eva Kovács, roz. Procházková")
    assert (n["given"], n["surname"], n["birthSurname"]) == ("Eva", "Kovács", "Procházková")


def test_people_finder_needs_unique_or_dated_match():
    people = {
        "josef-horacek-1789": dict(given="Josef", surname="Horáček", lifeEst={"from": 1789, "to": 1860}),
        "josef-horacek-1838": dict(given="Josef", surname="Horáček", lifeEst={"from": 1838, "to": 1881}),
        "jan-dolezal-1822": dict(given="Jan", surname="Doležal", lifeEst={"from": 1822, "to": 1880}),
    }
    slugs = {120: "josef-horacek-1789", 60: "josef-horacek-1838", 122: "jan-dolezal-1822"}
    f = es.PeopleFinder({}, slugs, people)
    assert f.find("Jana Doležala") == ["jan-dolezal-1822"]                  # skloňované
    assert f.find("Josefa Horáčka") == []                                  # dva kandidáti, bez roku nic
    assert f.find("Josefa Horáčka", 1870) == ["josef-horacek-1838"]        # rok příběhu rozhodne
    assert f.find("Josef Horáček (1789)") == ["josef-horacek-1789"]        # rok narození v závorce

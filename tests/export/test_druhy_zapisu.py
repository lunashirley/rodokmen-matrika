"""Každý druh zápisu z exportu (KINDS v export_web.py) musí znát i web: seznam druhů a název česky, slovensky i anglicky.
Bez názvu spadne `npm run build`, jakmile je takový zápis v datech (sčítání 1921 v ukázce)."""
import ast, pathlib, re

SKILL = pathlib.Path(__file__).resolve().parents[2] / "skills" / "rodokmen"
SRC = SKILL / "template" / "web" / "src"


def druhy():
    strom = ast.parse((SKILL / "tools" / "export_web.py").read_text(encoding="utf-8"))
    return next(set(ast.literal_eval(n.value)) for n in strom.body
                if isinstance(n, ast.Assign) and n.targets[0].id == "KINDS")


def test_web_zna_kazdy_druh():
    seznam = re.search(r"RECORD_KINDS = \[([^\]]+)\]", (SRC / "lib" / "site.ts").read_text(encoding="utf-8")).group(1)
    assert set(re.findall(r"'(\w)'", seznam)) == druhy()


def test_kazdy_druh_ma_nazev():
    for jazyk in ("cs", "sk", "en"):
        nazvy = set(re.findall(r"'rec\.kind_(\w)':", (SRC / "i18n" / f"{jazyk}.ts").read_text(encoding="utf-8")))
        assert nazvy == druhy(), jazyk

"""Testy geometrie tools/dnes_domy.py (bez sítě).
Spuštění z kořene projektu:  python -I -X utf8 -m pytest tests/export/test_dnes_domy.py -q"""
import importlib.util, math, os, sys

_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "skills", "rodokmen", "tools")
sys.path.insert(0, _dir)                      # dnes_domy importuje brzdu slusne ze stejné složky
_spec = importlib.util.spec_from_file_location("dnes_domy", os.path.join(_dir, "dnes_domy.py"))
dd = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(dd)

# skutečné kontrolní body jednoho výřezu skici (domy.json)
BODY = [
    {"px": [420, 313], "lat": 49.533497, "lon": 18.39767, "co": "dům: čp. 57"},
    {"px": [0, 0], "lat": 49.534545, "lon": 18.395609, "co": "levý horní roh"},
    {"px": [755, 0], "lat": 49.534468, "lon": 18.399379, "co": "pravý horní roh"},
    {"px": [755, 1032], "lat": 49.531157, "lon": 18.399254, "co": "pravý dolní roh"},
    {"px": [0, 1032], "lat": 49.531233, "lon": 18.395484, "co": "levý dolní roh"},
]


def test_rozmery_podle_rohu():
    assert dd.rozmery_rohu(BODY) == (755, 1032)


def test_bod_domu_jako_zlomky():
    assert dd.bod_domu(BODY) == [round(420 / 755, 4), round(313 / 1032, 4)]
    assert dd.bod_domu([b for b in BODY if not b["co"].startswith("dům")]) is None


def test_ramec_obsahuje_rohy_a_zachova_meritko():
    box, (W, H), pary = dd.ramec(BODY, 755, 1032)
    for (x, y), _ in pary:                     # všechny tři rohy leží uvnitř staženého snímku
        assert 0 < x < W and 0 < y < H
    (x0, y0), (x1, y1) = pary[0][0], pary[1][0]
    assert abs(math.hypot(x1 - x0, y1 - y0) - 755) < 1   # horní hrana výřezu má ve staženém snímku 755 px
    assert [p[1] for p in pary] == [(0, 0), (755, 0), (0, 1032)]


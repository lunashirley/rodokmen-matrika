"""Testy převodu souřadnic a rámce v tools/stara_mapa.py (bez sítě).
Spuštění z kořene projektu:  python -I -X utf8 -m pytest tests/export/test_stara_mapa.py -q"""
import importlib.util, os, sys

_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "skills", "rodokmen", "tools")
sys.path.insert(0, _dir)                      # stara_mapa importuje brzdu slusne ze stejné složky
_spec = importlib.util.spec_from_file_location("stara_mapa", os.path.join(_dir, "stara_mapa.py"))
sm = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(sm)

# adresní body RÚIAN (ags.cuzk.gov.cz RUIAN/MapServer/1, outSR 4326 a 5514), 2026-11-15
RUIAN = [
    (49.54924166188002, 18.33879882077945, -469271.79, -1133636.70),   # adresní bod RÚIAN
]


def test_do_jtsk_na_adresnim_bodu():
    for lat, lon, x, y in RUIAN:
        px, py = sm.do_jtsk(lat, lon)
        assert abs(px - x) < 1 and abs(py - y) < 1


def test_z_jtsk_je_obracene():
    lat, lon = sm.z_jtsk(-460193.0, -1140542.0)
    x, y = sm.do_jtsk(lat, lon)
    assert abs(x + 460193.0) < 0.01 and abs(y + 1140542.0) < 0.01


def test_ramec_ma_okraj_a_cele_pixely():
    rohy = [(49.549, 18.338), (49.548, 18.340)]
    xmin, ymin, xmax, ymax = sm.ramec(rohy)
    assert xmax - xmin >= 2 * sm.MIN_OKRAJ and ymax - ymin >= 2 * sm.MIN_OKRAJ
    assert all(abs(v / sm.M_PX - round(v / sm.M_PX)) < 1e-9 for v in (xmin, ymin, xmax, ymax))
    for lat, lon in rohy:
        x, y = sm.do_jtsk(lat, lon)
        assert xmin < x < xmax and ymin < y < ymax

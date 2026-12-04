"""kontrola.py a gruntovní knihy (druh „G“): zápis čtený na skenu smí dokládat „doc“, opis ne.
Spuštění: python -I -X utf8 -m pytest tests/export/test_kontrola.py -q"""
import json, os, shutil, subprocess, sys

TOOLS = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "skills", "rodokmen", "tools")


def run(tmp_path, cteno, st="doc", folio="fol. 97", druh="G"):
    (tmp_path / "tools").mkdir()
    shutil.copy(os.path.join(TOOLS, "kontrola.py"), tmp_path / "tools" / "kontrola.py")
    data = tmp_path / "data"
    data.mkdir()
    (data / "osoby.py").write_text(
        "P = {1: dict(n='Ego', y='* 1989', st='fam', sex='F', f=[], r=[], note='Žijící: údaje jen základní.'),\n"
        f"     2: dict(n='Jan Novák', y='1750–1800', st='{st}', f=[], r=['g_1783'])}}\n", encoding="utf-8")
    zapis = dict(klic="g_1783", svazek="g1", snimek=105, druh=druh, datum="25. 1. 1783", nazev="Kup", shrnuti="Kup gruntu",
                 odkaz="https://example.invalid/x", **({"cteno": cteno} if cteno else {}), **({"folio": folio} if folio else {}))
    (data / "zaznamy.json").write_text(json.dumps([zapis]), encoding="utf-8")
    (data / "svazky.json").write_text(json.dumps({"g1": {"archiv": "A", "svazek": "Gruntovní kniha"}}), encoding="utf-8")
    r = subprocess.run([sys.executable, "-I", "-X", "utf8", str(tmp_path / "tools" / "kontrola.py")],
                       capture_output=True, text=True, encoding="utf-8")
    return r.returncode, r.stdout + r.stderr


def test_land_book_read_on_scan_supports_doc(tmp_path):
    code, out = run(tmp_path, "sken")
    assert code == 0, out
    assert "jen podle opisu" not in out


def test_land_book_known_from_transcription_cannot_make_doc(tmp_path):
    code, out = run(tmp_path, "opis")
    assert code == 1
    assert "jen podle opisu gruntovní knihy" in out


def test_transcription_is_fine_for_prob(tmp_path):
    code, out = run(tmp_path, "opis", st="prob")
    assert "jen podle opisu" not in out


def test_land_book_needs_cteno_and_folio(tmp_path):
    code, out = run(tmp_path, None, folio=None)
    assert code == 1
    assert "potřebuje „cteno“" in out
    assert "bez „folio“" in out


def test_unknown_kind_is_an_error(tmp_path):
    code, out = run(tmp_path, None, folio=None, druh="X")
    assert "neznámý druh „X“" in out

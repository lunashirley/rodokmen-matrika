"""web.json "jazyky": export zná jen cs, sk a en a překlep zastaví se srozumitelnou hláškou."""
import json, pathlib, subprocess, sys

SKILL = pathlib.Path(__file__).resolve().parents[2] / "skills" / "rodokmen"


def test_neznamy_jazyk_zastavi_export(tmp_path):
    def py(*args):
        return subprocess.run([sys.executable, "-I", "-X", "utf8", *map(str, args)], cwd=tmp_path,
                              capture_output=True, encoding="utf-8")
    projekt = tmp_path / "projekt"
    assert py(SKILL / "tools" / "novy_projekt.py", projekt, "--ukazka").returncode == 0
    cesta = projekt / "data" / "web.json"
    cfg = json.loads(cesta.read_text(encoding="utf-8"))
    for spatne in (["cs", "de"], "sk"):
        cesta.write_text(json.dumps({**cfg, "jazyky": spatne}, ensure_ascii=False), encoding="utf-8")
        r = py(projekt / "tools" / "export_web.py")
        assert r.returncode != 0 and 'CHYBA: "jazyky"' in r.stderr, r.stdout + r.stderr


def test_prihlaseni_mimo_cloudflare_ma_stejnou_obalku(tmp_path):
    def py(*args):
        return subprocess.run([sys.executable, "-I", "-X", "utf8", *map(str, args)], cwd=tmp_path,
                              capture_output=True, encoding="utf-8")
    projekt = tmp_path / "projekt"
    assert py(SKILL / "tools" / "novy_projekt.py", projekt, "--ukazka").returncode == 0
    r = py(projekt / "tools" / "export_web.py")
    assert r.returncode == 0, r.stdout + r.stderr
    html = (projekt / "web" / "public" / "prihlaseni.html").read_text(encoding="utf-8")
    assert 'class="cover"' in html and 'class="fan"' in html and "@font-face" in html
    assert "{{" not in html and "kovář)" in html

    (projekt / "web" / "brana" / "dvere.js").write_text("export const STYLE = 1;", encoding="utf-8")
    r = py(projekt / "tools" / "export_web.py")
    assert r.returncode != 0 and "CHYBA: ve web/brana/dvere.js" in r.stderr, r.stdout + r.stderr

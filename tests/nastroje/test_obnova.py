"""tools/obnova.py: narovnání, čištění bez zásahu do tváří a uložení bez přepsání originálu. Fotku kreslí test sám."""
import importlib.util
import shutil
import subprocess
import sys
from pathlib import Path

import pytest

np = pytest.importorskip("numpy")
from PIL import Image, ImageDraw  # noqa: E402

NASTROJ = Path(__file__).resolve().parents[2] / "skills" / "rodokmen" / "tools" / "obnova.py"
spec = importlib.util.spec_from_file_location("obnova", NASTROJ)
obnova = importlib.util.module_from_spec(spec)
spec.loader.exec_module(obnova)


@pytest.fixture()
def projekt(tmp_path):
    (tmp_path / "tools").mkdir()
    (tmp_path / "dokumenty").mkdir()
    shutil.copy(NASTROJ, tmp_path / "tools")
    return tmp_path


def spust(d, *a):
    return subprocess.run([sys.executable, "-I", "-X", "utf8", "tools/obnova.py", *map(str, a)],
                          capture_output=True, text=True, encoding="utf-8", cwd=d)


def sken(d, rohy=((90, 70), (690, 110), (640, 930), (60, 880))):
    """Fotka 600 × 800 s kruhem uprostřed, vyfocená šikmo na světlém stole."""
    f = Image.new("RGB", (600, 800), (95, 90, 80))
    ImageDraw.Draw(f).ellipse((150, 250, 450, 550), fill=(170, 160, 145))
    A, c = [], []
    for (u, v), (x, y) in zip([(0, 0), (600, 0), (600, 800), (0, 800)], rohy):
        A += [[x, y, 1, 0, 0, 0, -u * x, -u * y], [0, 0, 0, x, y, 1, -v * x, -v * y]]
        c += [u, v]
    k = tuple(np.linalg.solve(np.array(A, float), np.array(c, float)))
    stul = Image.new("RGB", (760, 1000), (225, 222, 215))
    maska = Image.new("L", f.size, 255).transform(stul.size, Image.PERSPECTIVE, k)
    stul.paste(f.transform(stul.size, Image.PERSPECTIVE, k, Image.BICUBIC), (0, 0), maska)
    cesta = d / "dokumenty" / "foto.jpg"
    stul.save(cesta, quality=95)
    return cesta, " ".join(f"{x / 760},{y / 1000}" for x, y in rohy)


def test_narovna_i_z_nepresnych_rohu(projekt):
    cesta, _ = sken(projekt)
    nepresne = "0.13,0.06 0.90,0.12 0.85,0.94 0.07,0.87"      # až o 9 px vedle
    r = spust(projekt, "zkus", cesta, "foto", "--rohy", nepresne, "--bez-tonu")
    assert r.returncode == 0, r.stderr
    assert r.stdout.count("změřená") == 4, r.stdout
    a = np.asarray(Image.open(projekt / "pracovni/obnova/foto.jpg").convert("L"), float)
    kruh = a > 125
    assert not kruh[:40].any() and not kruh[:, :40].any(), "zbyl okraj stolu"
    ys, xs = np.nonzero(kruh)
    assert abs(np.ptp(xs) / np.ptp(ys) - 1) < 0.05, "kruh není kulatý, poměr stran nesedí"


def test_prach_jen_mimo_chranenou_oblast():
    img = np.full((300, 300, 3), 120.0)
    img[60:63, 60:63] = img[200:203, 200:203] = 235
    obnova.prach(img, [[0.6, 0.6, 0.75, 0.75]])
    assert img[61, 61, 0] < 130
    assert img[201, 201, 0] == 235, "smítko v chráněné oblasti (odlesk v oku) musí zůstat"


def test_bez_chran_se_prach_necisti(projekt):
    cesta, _ = sken(projekt)
    r = spust(projekt, "zkus", cesta, "foto")
    assert "přeskočen" in r.stdout
    assert not (projekt / "pracovni/obnova/foto_prach.jpg").exists()


def test_skvrna_se_doplni_z_okoli():
    prechod = np.repeat(np.linspace(60, 160, 300)[None, :, None], 300, 0).repeat(3, 2)
    img = prechod.copy()
    img[140:160, 140:160] = (20, 30, 220)
    obnova.zahlad_skvrnu(img, [0.42, 0.42, 0.58, 0.58])
    assert np.abs(img - prechod)[126:174, 126:174].max() < 12


def test_vzor_papiru_zmizi_a_kresba_zustane():
    y, x = np.mgrid[0:400, 0:400]
    kresba = 120 + 40 * np.sin(x / 25) + 30 * (y > 200)
    vzor = 10 * np.sin(2 * np.pi * (x + y) / 6) + 10 * np.sin(2 * np.pi * (x - y) / 6)
    sum_ = np.random.default_rng(1).normal(0, 2, kresba.shape)
    img = np.repeat((kresba + vzor + sum_)[..., None], 3, 2)
    out, spicky = obnova.vzor_papiru(img)
    zbytek = (out[..., 0] - kresba)[30:-30, 30:-30]
    assert spicky and zbytek.std() < 4 < 9 < (vzor + sum_).std()
    cista = np.repeat((kresba + sum_)[..., None], 3, 2)
    assert obnova.vzor_papiru(cista)[1] == 0


@pytest.mark.parametrize("volby, hlaska", [
    (["--skvrna", "0.1,0.1,0.5,0.5"], "2 %"),
    (["--chran", "0.4,0.4,0.6,0.6", "--skvrna", "0.55,0.55,0.62,0.62"], "chráněné"),
    (["--rohy", "0,0 0,1 1,1 1,0"], "po směru"),
    (["--orez", "10,10,200,200"], "zlomky"),
])
def test_odmitne(projekt, volby, hlaska):
    cesta, _ = sken(projekt)
    r = spust(projekt, "zkus", cesta, "foto", *volby)
    assert r.returncode and hlaska in r.stderr
    assert not (projekt / "pracovni").exists()


def test_uloz_necha_original_a_neprepise_cizi(projekt):
    cesta, _ = sken(projekt)
    assert spust(projekt, "uloz", "foto").returncode, "bez zkoušky není co uložit"
    assert spust(projekt, "zkus", cesta, "foto", "--orez", "0.1,0.1,0.9,0.9").returncode == 0
    r = spust(projekt, "uloz", "foto")
    assert r.returncode == 0, r.stderr
    zkouska = (projekt / "pracovni/obnova/foto.jpg").read_bytes()
    assert (projekt / "vyrezy/foto.jpg").read_bytes() == zkouska == (projekt / "kniha/obrazky/foto.jpg").read_bytes()
    original = projekt / "zdroje/foto.jpg"
    assert Image.open(original).size == Image.open(cesta).size
    pred = original.read_bytes()
    r = spust(projekt, "uloz", "foto")
    assert r.returncode and "Originál nepřepíšu" in r.stderr
    assert spust(projekt, "zkus", "zdroje/foto.jpg", "foto").returncode == 0
    assert spust(projekt, "uloz", "foto").returncode == 0
    assert original.read_bytes() == pred
    assert spust(projekt, "zkus", "vyrezy/foto.jpg", "foto").returncode, "upravená fotka se znovu neupravuje"


def test_original_bez_polohy(projekt):
    cesta, _ = sken(projekt)
    im = Image.open(cesta)
    exif = Image.Exif()
    exif[0x0112] = 6                                          # na výšku focený mobil
    exif.get_ifd(0x8825)[1] = "N"
    im.save(cesta, exif=exif)
    assert spust(projekt, "zkus", cesta, "foto").returncode == 0
    assert spust(projekt, "uloz", "foto").returncode == 0
    ulozeny = Image.open(projekt / "zdroje/foto.jpg")
    assert ulozeny.size == (im.height, im.width) and not ulozeny.getexif()


def test_klip_ma_format_a_celou_fotku(projekt):
    cesta, _ = sken(projekt)
    assert spust(projekt, "zkus", cesta, "foto", "--klip", "9:16").returncode == 0
    f, k = (Image.open(projekt / "pracovni/obnova" / n) for n in ("foto.jpg", "foto_klip.jpg"))
    assert abs(k.width / k.height - 9 / 16) < 0.002 and k.width >= f.width and k.height >= f.height

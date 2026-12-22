#!/usr/bin/env python3
"""SOA Litoměřice: brzda drží 8 s mezi snímky, ne mezi dlaždicemi jednoho snímku.

Nic nestahuje a nečeká (čas je umělý), stav brzdy je v dočasné složce.

    python3 -I tests/brzda/test_dlazdice.py skills/rodokmen/tools/slusne.py
"""
import importlib.util, os, sys, tempfile

os.environ["SLUSNE_STAV"] = tempfile.mkdtemp(prefix="test_dlazdice_")
spec = importlib.util.spec_from_file_location("slusne_dlazdice", os.path.abspath(sys.argv[1]))
slusne = importlib.util.module_from_spec(spec)
spec.loader.exec_module(slusne)
SNIMEK = "https://images.soalitomerice.cz/ximage/matriky/zoomify/0701/a.jpg"
cas, cekani, vysledky = [1_800_000_000.0], [], []


def spi(s):
    cekani.append(s)
    cas[0] += s


class Cas:
    time = staticmethod(lambda: cas[0])
    sleep = staticmethod(spi)
    strftime = staticmethod(slusne.time.strftime)


slusne.time = Cas


def over(nazev, podminka, info=""):
    vysledky.append(podminka)
    print(f"[{'OK ' if podminka else 'CHYBA'}] {nazev} {info}")


slusne.pockej(SNIMEK + "/ImageProperties.xml")
for i in range(50):
    slusne.pockej(f"{SNIMEK}/TileGroup0/5-{i}-0.jpg")
over("50 dlaždic jednoho snímku bez dlouhých pauz", sum(cekani) < 6, f"{sum(cekani):.1f} s")
cekani.clear()
slusne.pockej(SNIMEK + "/ImageProperties.xml")
over("další snímek počká 8 s od poslední dlaždice", 7.5 < sum(cekani) <= 8, f"{sum(cekani):.1f} s")

cesta = slusne._cesta("images.soalitomerice.cz")
st = slusne._nacti(cesta)
st["dalsi_dotaz"] = cas[0] + 24
slusne._uloz(cesta, st)
slusne.pockej(f"{SNIMEK}/TileGroup0/5-0-1.jpg")
over("dlaždice nezkrátí pořadí dalším procesům ve frontě", slusne._nacti(cesta)["dalsi_dotaz"] >= cas[0] + 20)

over("ImageProperties.xml jiných archivů je dál obrázek", slusne.je_obrazek("https://katalog.ahmp.cz/zoomify/a/ImageProperties.xml"))
over("cesta bez webu (http.client) se pozná podle webu spojení",
     not slusne.je_obrazek("/zoomify/a/ImageProperties.xml", "images.soalitomerice.cz")
     and slusne.je_obrazek("/zoomify/a/ImageProperties.xml", "katalog.ahmp.cz"))

print(f"\n{sum(vysledky)} z {len(vysledky)} testů prošlo")
sys.exit(0 if all(vysledky) else 1)

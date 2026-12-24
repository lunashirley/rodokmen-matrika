"""Pravidla archivů v brzdě: zákazy, pauza Genetky, délka stopky a Retry-After. Bez sítě a bez čekání (čas je umělý).
Spuštění: python -I -X utf8 -m pytest tests/brzda/test_setrnost.py -q"""
import http.client, importlib.util, os, time

import pytest

TOOLS = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "skills", "rodokmen", "tools")
RANO, VECER = time.mktime((2026, 12, 23, 9, 0, 0, 0, 0, -1)), time.mktime((2026, 12, 23, 22, 30, 0, 0, 0, -1))


@pytest.fixture
def brzda(tmp_path, monkeypatch):
    monkeypatch.setenv("SLUSNE_STAV", str(tmp_path))
    spec = importlib.util.spec_from_file_location("slusne_setrnost", os.path.join(TOOLS, "slusne.py"))
    slusne = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(slusne)
    slusne.cas, slusne.cekani = [RANO], []

    def spi(s):
        slusne.cekani.append(s)
        slusne.cas[0] += s
    monkeypatch.setattr(slusne.time, "time", lambda: slusne.cas[0])
    monkeypatch.setattr(slusne.time, "sleep", spi)
    return slusne


@pytest.mark.parametrize("url", [
    "https://digi.soalitomerice.cz/digitalnibadatelna/", "https://images.soalitomerice.cz/ximage/a/ImageProperties.xml",
    "https://digi.nacr.cz/prihlasky2/", "https://vademecum.nacr.cz/vademecum/",
    "https://data.matricula-online.eu/de/", "https://img.data.matricula-online.eu/x",
    "https://content.slovakiana.sk/imageserver-proxy/public/x/default.jpg", "https://www.virtualnycintorin.sk/hrob/1"])
def test_zakazane_archivy(brzda, url):
    with pytest.raises(SystemExit):
        brzda.pockej(url)
    assert not brzda.cekani


def test_slovakiana_ma_odstup_10_s(brzda):
    for _ in range(2):
        brzda.pockej("https://slovakiana.sk/scitacie-harky")
    assert sum(brzda.cekani) >= 10


@pytest.mark.parametrize("host, zacatek", [
    ("overpass-api.de", "rodokmen ("), ("overpass.kumi.systems", "rodokmen ("),   # „Mozilla“ odmítá (406)
    ("www.portafontium.eu", "Mozilla/5.0 (compatible; rodokmen;")])             # bez „Mozilla“ vrací 403
def test_jmeno_podle_webu(brzda, host, zacatek):
    spojeni, poslano = http.client.HTTPSConnection(host), []
    spojeni.send = poslano.append
    spojeni.putrequest("GET", "/")
    spojeni.putheader("User-Agent", "cokoli")
    spojeni.endheaders()
    jmena = [r[12:] for r in b"".join(poslano).decode().split("\r\n") if r.lower().startswith("user-agent: ")]
    assert len(jmena) == 1 and jmena[0].startswith(zacatek)


def test_geneteka_dve_minuty(brzda):
    for _ in range(2):
        brzda.pockej("https://geneteka.genealodzy.pl/api/getAct.php?w=01mz")
    assert sum(brzda.cekani) == pytest.approx(120)


def test_ukoncene_cekani_neodsune_dalsi_dotaz(brzda, monkeypatch):
    url = "https://geneteka.genealodzy.pl/api/getAct.php?w=01mz"
    brzda.pockej(url)

    def ukonceno(s):
        raise KeyboardInterrupt
    with monkeypatch.context() as m:
        m.setattr(brzda.time, "sleep", ukonceno)
        for _ in range(3):
            with pytest.raises(KeyboardInterrupt):
                brzda.pockej(url)
    brzda.pockej(url)
    assert sum(brzda.cekani) == pytest.approx(120)


def konec(brzda, *a):
    with pytest.raises(SystemExit):
        brzda.kontroluj_odpoved("archiv.cz", *a)
    return brzda._nacti(brzda._cesta("archiv.cz"))["stop"]


def test_druhe_odmitnuti_konci_den(brzda):
    assert konec(brzda, 429) == RANO + 1800
    brzda.cas[0] = RANO + 3600
    assert time.localtime(konec(brzda, 403))[:5] == (2026, 12, 24, 0, 0)


def test_pozde_vecer_aspon_osm_hodin(brzda):
    brzda.cas[0] = VECER
    konec(brzda, 503)
    brzda.cas[0] += 1800
    assert konec(brzda, 503) == VECER + 1800 + 8 * 3600


@pytest.mark.parametrize("hlavicka, sekund", [("7200", 7200), ("60", 1800), ("Wed, 23 Dec 2026 23:00:00 GMT", None),
                                             ("nesmysl", 1800), ("-5", 1800), ("", 1800), (None, 1800)])
def test_retry_after(brzda, hlavicka, sekund):
    if sekund is None:
        import calendar
        sekund = calendar.timegm((2026, 12, 23, 23, 0, 0)) - RANO
    assert konec(brzda, 429, None, None, hlavicka) == RANO + sekund


def test_delsi_pauza_prodlouzi_bezici_stopku(brzda):
    konec(brzda, 429)
    assert konec(brzda, 429, None, None, "7200") == RANO + 7200
    st = brzda._nacti(brzda._cesta("archiv.cz"))
    assert st["poradi"] == 1 and len(st["odmitnuti"]) == 1


@pytest.mark.parametrize("bezi", [False, True])
def test_zastav_do_dalsiho_dne(brzda, bezi):
    if bezi:
        konec(brzda, 429)
    with pytest.raises(SystemExit):
        brzda.main(["zastav", "archiv.cz", "varování 1 z 5", "--den"])
    st = brzda._nacti(brzda._cesta("archiv.cz"))
    assert time.localtime(st["stop"])[:5] == (2026, 12, 24, 0, 0) and st["duvod"] == "ručně: varování 1 z 5"


def test_neverejne_dilo_v_krameriu_neni_odmitnuti(brzda):
    brzda.kontroluj_odpoved("kramerius.nkp.cz", 403, None, "/search/api/v5.0/item/uuid:1/streams/IMG_FULL")
    assert not brzda._nacti(brzda._cesta("kramerius.nkp.cz")).get("stop")

#!/usr/bin/env python3
"""Šetrná obnova staré fotky bez generativní AI: narovnat, zbavit prachu a struktury papíru, srovnat tón.

Použití:
  obnova.py zkus <fotka.jpg> <klic> [volby]   vyzkouší: pracovni/obnova/<klic>.jpg a vedle <klic>_pred_po.jpg
  obnova.py uloz <klic>                       schválenou zkoušku uloží do zdroje/ a vyrezy/ (web, kniha, GEDCOM);
                                              originál zůstane v dokumenty/, na web se nedostane
Geometrie:
  --rohy "x,y x,y x,y x,y"  rohy fotky na snímku (levý horní, pravý horní, pravý dolní, levý dolní) jako zlomky 0..1,
                            stačí od oka: hranu nástroj doměří sám, narovná perspektivu a poměr stran
                            dopočítá podle náklonu mobilu
  --otoc <stupně>           jen pootočí (kladně = proti směru hodinových ručiček), když hrany fotky nejsou vidět
  --orez x0,y0,x1,y1        ořez narovnané fotky (zlomky)
Čištění (oblasti = zlomky VÝSLEDKU, ne snímku; x0,y0,x1,y1, volbu lze opakovat):
  --chran <oblast>          oči, ústa, šperky: prach, škrábance ani skvrny se jich nedotknou. Teprve s --chran se odstraní prach (tečka v oku
                            vypadá jako smítko); fotka bez lidí: --chran nic
  --skvrna <oblast>         jedna kaňka nebo odřenina: přechod z okolí. Ne přes chráněnou oblast, nejvýš 2 % fotky, všechny 5 %
  --skrabance               škrábance a drobky na celé fotce. Na zhnědlé je pozná podle barvy; na černobílé bez nádechu
                            jen podle tvaru, tam chraň i ruce, knoflíky, krajky a vzorované látky
  --vzor                    odstraní pravidelnou strukturu papíru (plástev, rastr) z celé fotky, i z chráněných míst
  --zesvetli                ztmavlá fotka: zvedne stíny a střední tóny
  --bez-tonu                nechá barvy, kontrast a ostrost, jak jsou
Pro oživení:
  --klip 16:9 | 9:16        navíc <klic>_klip.jpg: celá fotka na formátu klipu, zbytek tmavé pruhy

Každý bod výsledku pochází z fotky nebo z průměru jejího okolí, nic se nedomýšlí. Výsledek má nejvýš 1800 px.
Potřebuje Pillow a numpy (reference/instalace.md).
"""
import argparse, filecmp, glob, io, json, os, re, shutil, sys, time
for _s in (sys.stdout, sys.stderr):
    if hasattr(_s, "reconfigure"):
        _s.reconfigure(encoding="utf-8", errors="replace")
try:
    import numpy as np
    from PIL import Image, ImageCms, ImageFilter, ImageOps
except ImportError:
    sys.exit("Obnova fotek potřebuje Python balíky Pillow a numpy: python3 -m pip install --user numpy Pillow")

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ZKOUSKY = os.path.join(ROOT, "pracovni", "obnova")
MAX = 1800      # prahy čištění níže jsou v bodech a platí pro tuhle velikost
OKRAJ = 5       # tolik bodů dovnitř od změřené hrany


def oblast(s):
    try:
        v = [float(x) for x in s.split(",")]
        if len(v) == 4 and 0 <= v[0] < v[2] <= 1 and 0 <= v[1] < v[3] <= 1:
            return v
    except ValueError:
        pass
    raise argparse.ArgumentTypeError(f"{s}: čekám x0,y0,x1,y1 jako zlomky 0..1 (x0 < x1, y0 < y1), ne pixely")


def chranena(s):
    return None if s == "nic" else oblast(s)


def ctyri_rohy(s):
    try:
        b = [tuple(float(x) for x in p.split(",")) for p in s.split()]
    except ValueError:
        b = []
    if len(b) != 4 or any(len(p) != 2 or not all(-0.3 <= x <= 1.3 for x in p) for p in b):
        raise argparse.ArgumentTypeError('čekám čtyři body "x,y x,y x,y x,y" jako zlomky 0..1')
    smer = [(b[(i + 1) % 4][0] - b[i][0]) * (b[(i + 2) % 4][1] - b[(i + 1) % 4][1])
            - (b[(i + 1) % 4][1] - b[i][1]) * (b[(i + 2) % 4][0] - b[(i + 1) % 4][0]) for i in range(4)]
    if min(smer) <= 0:
        raise argparse.ArgumentTypeError("rohy patří po směru hodinových ručiček: levý horní, pravý horní, "
                                         "pravý dolní, levý dolní")
    return b


def nacti(cesta):
    try:
        im = Image.open(cesta)
        icc = im.info.get("icc_profile")
        f35 = im.getexif().get_ifd(0x8769).get(0xA405) or 28
        im = ImageOps.exif_transpose(im)
        if "A" in im.getbands() or "transparency" in im.info:
            im = im.convert("RGBA")
            im = Image.alpha_composite(Image.new("RGBA", im.size, "white"), im).convert("RGB")
        if im.mode in ("I;16", "I;16B", "I"):      # 16bitový sken; Pillow by ho při převodu ořízl do bílé
            im = Image.fromarray((np.asarray(im).astype(float) / 257).clip(0, 255).astype(np.uint8))
        if icc and im.mode == "RGB":               # fotky z mobilu mívají širší barvy než web
            try:
                im = ImageCms.profileToProfile(im, ImageCms.ImageCmsProfile(io.BytesIO(icc)),
                                               ImageCms.createProfile("sRGB"))
            except ImageCms.PyCMSError:
                pass
        im = im.convert("RGB")
        im.info = {"ohnisko": float(f35) / 43.27 * np.hypot(*im.size)}   # v bodech; bez údaje 28 mm jako běžný mobil
        return im
    except (OSError, SyntaxError, ValueError) as e:
        sys.exit(f"Fotku {cesta} nejde otevřít: {e}")


# ── pomocné filtry ──
def rozmaz(a, s):
    """Gaussovo rozmazání v desetinných číslech (Pillow umí jen celé odstíny)."""
    if s >= 4:                                               # třikrát čtvercový průměr: pro velká s totéž, a rychle
        if a.ndim == 3:
            return np.stack([rozmaz(a[..., c], s) for c in range(a.shape[2])], 2)
        r = max(1, round((np.sqrt(4 * s * s + 1) - 1) / 2))
        for _ in range(3):
            a = soucet(a, r) / (2 * r + 1) ** 2
        return a
    k = int(3 * s + 0.5)
    g = np.exp(-np.arange(-k, k + 1) ** 2 / (2 * s * s))
    g /= g.sum()
    for osa in (0, 1):
        n = a.shape[osa]
        p = np.pad(a, [(k, k) if i == osa else (0, 0) for i in range(a.ndim)], mode="edge")
        a = g[0] * (p[:n] if osa == 0 else p[:, :n])
        for i in range(1, 2 * k + 1):
            a += g[i] * (p[i:i + n] if osa == 0 else p[:, i:i + n])
    return a


def soucet(m, r):
    """Součet ve čtverci o straně 2r+1 kolem každého bodu."""
    c = np.pad(m.astype(np.float64), r + 1, mode="edge").cumsum(0).cumsum(1)
    k = 2 * r + 1
    return (c[k:, k:] - c[:-k, k:] - c[k:, :-k] + c[:-k, :-k])[:m.shape[0], :m.shape[1]]


def median(a, n):
    return np.asarray(Image.fromarray(a.clip(0, 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(n)), float)


def obrazek(a):
    return Image.fromarray((a + 0.5).clip(0, 255).astype(np.uint8))


def na_body(ob, tvar):
    h, w = tvar[:2]
    return (int(ob[1] * h), max(int(ob[1] * h) + 1, round(ob[3] * h)),
            int(ob[0] * w), max(int(ob[0] * w) + 1, round(ob[2] * w)))


# ── geometrie ──
def domer(lum, p, q):
    """Hrana fotky poblíž úsečky p–q: bod a směr přímky, podíl míst, kde leží, a posun; None, když není vidět."""
    h, w = lum.shape
    p, q = np.array(p, float), np.array(q, float)
    d = (q - p) / np.hypot(*(q - p))
    kolmo = np.array([-d[1], d[0]])
    dosah = 0.025 * max(h, w)
    t = np.linspace(0.06, 0.94, 90) * np.hypot(*(q - p))
    o = np.arange(-dosah, dosah + 1)
    body = p + t[:, None, None] * d + o[None, :, None] * kolmo
    prof = np.zeros(body.shape[:2])
    uvnitr = np.ones(len(t), bool)
    for posun in range(-4, 5, 2):                   # průměr podél hrany potlačí zrno
        x, y = np.moveaxis(body + posun * d, 2, 0)
        uvnitr &= (x.min(1) >= 0) & (x.max(1) <= w - 1) & (y.min(1) >= 0) & (y.max(1) <= h - 1)
        prof += lum[y.round().astype(int).clip(0, h - 1), x.round().astype(int).clip(0, w - 1)] / 5
    if uvnitr.sum() < 25:
        return None
    t, prof = t[uvnitr], prof[uvnitr]
    skok = prof[:, 3:] - prof[:, :-3]
    stred = o[:-3] + 1.5
    vaha = 1 - 0.5 * np.abs(stred) / dosah
    nej = None
    for znak in (1, -1):                            # fotka je po celé hraně buď světlejší, nebo tmavší než okolí
        s = znak * skok * vaha
        kde = stred[s.argmax(1)]
        sila = s.max(1)
        ok = sila > 8
        if ok.sum() < 20:
            continue
        # přímka, na které leží nejvíc nalezených míst
        i, j = np.triu_indices(len(t), 15)
        i, j = i[ok[i] & ok[j]], j[ok[i] & ok[j]]
        if not len(i):
            continue
        sm = (kde[j] - kde[i]) / (t[j] - t[i])
        pocet = ((np.abs(kde[i][:, None] + sm[:, None] * (t - t[i][:, None]) - kde) < 2.5) & ok).sum(1)
        n = pocet.argmax()
        na = (np.abs(kde[i[n]] + sm[n] * (t - t[i[n]]) - kde) < 2.5) & ok
        body_skore = na.sum() * np.median(sila[na])
        if nej is None or body_skore > nej[0]:
            nej = (body_skore, np.polyfit(t[na], kde[na], 1), na.mean())
    if nej is None or nej[2] < 0.4:
        return None
    a, b = nej[1]
    return p + b * kolmo, d + a * kolmo, nej[2], abs(a * np.hypot(*(q - p)) / 2 + b)


def prusecik(a, b):
    k = np.linalg.solve(np.array([a[1], -b[1]]).T, b[0] - a[0])
    return a[0] + k[0] * a[1]


def nejvetsi_vyrez(ok):
    """Obdélník bez prázdných míst: odebírá stranu, na které jich je nejvíc."""
    y0, y1, x0, x1 = 0, ok.shape[0], 0, ok.shape[1]
    while y1 - y0 > 1 and x1 - x0 > 1:
        s = ok[y0:y1, x0:x1]
        chybi = [(~s[0]).mean(), (~s[-1]).mean(), (~s[:, 0]).mean(), (~s[:, -1]).mean()]
        i = int(np.argmax(chybi))
        if not chybi[i]:
            break
        y0, y1, x0, x1 = y0 + (i == 0), y1 - (i == 1), x0 + (i == 2), x1 - (i == 3)
    return x0, y0, x1, y1


def strany(r):
    d = [np.hypot(*(np.array(r[(i + 1) % 4]) - r[i])) for i in range(4)]
    return (d[0] + d[2]) / 2, (d[1] + d[3]) / 2


def rozmery(r, ohnisko, stred):
    """Skutečný poměr stran: šikmo focená fotka je v obraze zkrácená, průměr délek stran by tváře zploštil."""
    A, c = [], []
    for (u, v), p in zip([(0, 0), (1, 0), (1, 1), (0, 1)], r):
        x, y = (np.array(p) - stred) / ohnisko
        A += [[u, v, 1, 0, 0, 0, -x * u, -x * v], [0, 0, 0, u, v, 1, -y * u, -y * v]]
        c += [x, y]
    k = np.linalg.solve(np.array(A), np.array(c))
    pomer = np.linalg.norm(k[[0, 3, 6]]) / np.linalg.norm(k[[1, 4, 7]])
    W, H = strany(r)
    return round(np.sqrt(W * H * pomer)), round(np.sqrt(W * H / pomer))


def narovnej(im, rohy):
    w, h = im.size
    ohnisko = im.info["ohnisko"]
    r = [np.array([x * w, y * h]) for x, y in rohy]
    mira = min(1, MAX / max(strany(r)))
    if mira < 1:
        im = im.resize((round(w * mira), round(h * mira)), Image.LANCZOS)
        r = [x * mira for x in r]
        ohnisko *= mira
    lum = np.asarray(im, float).mean(2)
    hrany = []
    for i, jmeno in enumerate(("horní", "pravá", "dolní", "levá")):
        p, q = r[i], r[(i + 1) % 4]
        m = domer(lum, p, q)
        hrany.append(m[:2] if m else (p, q - p))
        print(f"  {jmeno} hrana: " + (f"změřená ({m[2]:.0%} míst sedí, posun {m[3]:.0f} px)" if m else
                                      "není zřetelná, beru zadané rohy – zkontroluj ji na výsledku"))
    nove = [prusecik(hrany[i - 1], hrany[i]) for i in range(4)]
    W, H = rozmery(nove, ohnisko, np.array(im.size) / 2)
    A, c = [], []
    for (u, v), (x, y) in zip([(0, 0), (W, 0), (W, H), (0, H)], nove):
        A += [[u, v, 1, 0, 0, 0, -x * u, -x * v], [0, 0, 0, u, v, 1, -y * u, -y * v]]
        c += [x, y]
    k = np.linalg.solve(np.array(A, float), np.array(c, float))
    out = im.transform((W, H), Image.PERSPECTIVE, tuple(k), Image.BICUBIC)
    ok = np.asarray(Image.new("L", im.size, 255).transform((W, H), Image.PERSPECTIVE, tuple(k), Image.NEAREST)) > 0
    ok = ok.copy()
    ok[:OKRAJ] = ok[-OKRAJ:] = ok[:, :OKRAJ] = ok[:, -OKRAJ:] = False
    return out.crop(nejvetsi_vyrez(ok))


def pootoc(im, uhel):
    ok = Image.new("L", im.size, 255).rotate(uhel, Image.NEAREST, expand=True)
    return im.rotate(uhel, Image.BICUBIC, expand=True).crop(nejvetsi_vyrez(np.asarray(ok) > 0))


# ── čištění ──
def zahlad_skvrnu(img, ob):
    y0, y1, x0, x1 = na_body(ob, img.shape)
    y0, x0 = max(y0, 1), max(x0, 1)
    y1, x1 = min(y1, img.shape[0] - 1), min(x1, img.shape[1] - 1)
    vys = img[y0 - 1:y1 + 1, x0 - 1:x1 + 1].copy()          # s okrajem jednoho bodu, ze kterého se vychází
    orig = vys.copy()
    H, W = vys.shape[:2]

    def vypln(m):
        a = orig.copy()
        t, s = np.linspace(0, 1, H)[:, None, None], np.linspace(0, 1, W)[None, :, None]
        a[m] = (((1 - t) * orig[:1] + t * orig[-1:] + (1 - s) * orig[:, :1] + s * orig[:, -1:]) / 2)[m]
        for _ in range(1500):
            a[1:-1, 1:-1] = np.where(m[1:-1, 1:-1, None],
                                     (a[:-2, 1:-1] + a[2:, 1:-1] + a[1:-1, :-2] + a[1:-1, 2:]) / 4, a[1:-1, 1:-1])
        return a

    vnitrek = np.zeros((H, W), bool)
    vnitrek[1:-1, 1:-1] = True
    odchylka = np.abs(orig - vypln(vnitrek)).max(2)
    m = (soucet(odchylka > 18, 3) > 0) & vnitrek            # jen to, co se od okolí liší, i s měkkým lemem
    a = vypln(m)
    if m.any() and (~m).sum() > 20:
        lum = orig.mean(2)
        zrno = (lum - rozmaz(lum, 1.5))[~m]
        a[m] += np.random.default_rng(0).normal(0, min(zrno.std(), 6), m.shape)[m][:, None]
    img[y0:y1, x0:x1] = a[1:-1, 1:-1]
    return int(m.sum())


def vzor_papiru(img):
    """Maska spektra bez špiček pravidelné struktury (perioda pod 10 px; delší by brala i záhyby látek a proužky)."""
    k = 64                                                   # zrcadlový okraj: jinak se do spektra otiskne rám fotky
    p = np.pad(img, ((k, k), (k, k), (0, 0)), mode="reflect")
    h, w = p.shape[:2]
    F = np.fft.fft2(p, axes=(0, 1))
    lum = np.log1p(np.abs(np.fft.fftshift(F.mean(2))))
    y, x = np.arange(h) - h // 2, np.arange(w) - w // 2
    f = np.hypot(y[:, None] / h, x[None, :] / w)
    spicky = (lum - soucet(lum, 12) / 625 > 1.6) & (f > 0.1) & (np.abs(y)[:, None] > 3) & (np.abs(x)[None, :] > 3)
    # vzor = shluk špiček na pár místech; jednotlivé body jsou šum
    spicky &= soucet(spicky, 2) >= 3
    m = 1 - (soucet(soucet(spicky, 3) > 0, 3) / 49 * 1.5).clip(0, 1)
    m = np.minimum(m, np.roll(m[::-1, ::-1], ((h + 1) % 2, (w + 1) % 2), (0, 1)))
    if not spicky.any():
        return img, 0
    out = np.fft.ifft2(F * np.fft.ifftshift(m)[..., None], axes=(0, 1)).real
    return out[k:-k, k:-k], int(spicky.sum())


def prach(img, chran):
    """Malá osamocená smítka na hladkých místech: nahradí je medián okolí."""
    lum = img.mean(2)
    d = lum - median(lum, 9)
    ruch = rozmaz(np.abs(d), 6)
    hladke = np.hypot(*np.gradient(rozmaz(lum, 3))) < 2.5
    m = (((np.abs(d) > 18) & (ruch < 5)) | (((d < -12) | (d > 16)) & (ruch < 3))) & hladke
    m = soucet(m & (soucet(m, 5) <= 45), 2) > 0
    for ob in chran:
        y0, y1, x0, x1 = na_body(ob, img.shape)
        m[y0:y1, x0:x1] = False
    ys, xs = np.nonzero(m)
    p = np.pad(img, ((6, 6), (6, 6), (0, 0)), mode="edge")
    j, i = np.mgrid[0:13, 0:13]
    nove = [np.median(p[ys[z:z + 5000, None, None] + j, xs[z:z + 5000, None, None] + i], axis=(1, 2))
            for z in range(0, len(ys), 5000)]
    if nove:
        img[ys, xs] = np.concatenate(nove)
    return m


def krajni(a, n, f):
    """Nejmenší (np.minimum) nebo největší (np.maximum) hodnota ve čtverci n × n, n liché."""
    for osa in (0, 1):
        a = np.pad(a, [(n // 2, n // 2) if i == osa else (0, 0) for i in (0, 1)], mode="edge")
        sirka = 1
        while sirka < n:
            k = min(sirka, n - sirka)
            a = f(a[k:], a[:-k]) if osa == 0 else f(a[:, k:], a[:, :-k])
            sirka += k
    return a


def tenke(lum, n):
    """O kolik jsou místa světlejší a o kolik tmavší než okolí, jen u kresby užší než n bodů (škrábance, drobky)."""
    return (lum - krajni(krajni(lum, n, np.minimum), n, np.maximum),
            krajni(krajni(lum, n, np.maximum), n, np.minimum) - lum)


def tonova_krivka(img):
    """Jak hnědá (červená minus modrá) je fotka v každém jasu. None, když nádech nemá, nebo není jednobarevná."""
    lum, hneda = img.mean(2), img[..., 0] - img[..., 2]
    pasmo = (lum.clip(0, 255) // 8).astype(int)
    body = [(i * 8 + 4, *np.percentile(hneda[pasmo == i], (10, 60, 90)))
            for i in range(32) if (pasmo == i).sum() > lum.size / 5000]
    x, dole, stred, nahore = np.array(body).T
    if np.ptp(stred) < 20 or np.median(nahore - dole) > 30:
        return None
    return lambda jas: np.interp(jas, x, stred)


def dopln(img, m):
    """Vyplní označená místa průměrem nejbližšího nepoškozeného okolí a zrnem, jaké má fotka kolem."""
    dobre = (~m).astype(float)
    lum = img.mean(2)
    zrno = np.sqrt(rozmaz((lum - rozmaz(lum, 1.5)) ** 2 * dobre, 12) / rozmaz(dobre, 12).clip(1e-3))
    zbyva = m.copy()
    vys = img.copy()
    for s in (1.5, 3, 6, 12, 25):                            # větší místa až z širšího okolí
        v = rozmaz(dobre, s)
        ted = zbyva & (v > (0.15 if s < 25 else 0.01))
        vys[ted] = (rozmaz(img * dobre[..., None], s) / v.clip(1e-6)[..., None])[ted]
        zbyva &= ~ted
    m = m & ~zbyva
    vys[m] += (np.random.default_rng(0).normal(0, 1, m.shape) * zrno)[m][:, None]
    img[m] = vys[m]
    return m


def skrabance(img, chran):
    """Škrábance a drobky mimo chráněné oblasti; vrací masku a zda rozhodla barva.
    Zhnědlá fotka: škrábanec nemá její nádech, takže proužek látky, knoflík ani piha nevadí. Fotka bez nádechu: rozhoduje
    jen tvar, a ten od knoflíku ani krajky škrábanec nepozná."""
    lum = rozmaz(img.mean(2), 0.7)
    krivka = tonova_krivka(img)
    if krivka:
        cizi = krivka(lum) - rozmaz(img[..., 0] - img[..., 2], 0.9)
        svetla = tenke(lum, 31)[0]
        jadro = (svetla > 12) & (cizi > 9)
        m = soucet((svetla > 7) & (cizi > 5) & (soucet(jadro, 3) > 0), 1) > 0
        bod = (tenke(lum, 9)[0] > 6) & (lum < 90)            # vpichy ve stínech, kde nádech není znát: malé a osamocené
        m |= soucet(bod & (soucet(bod, 5) <= 22), 1) > 0
    else:
        m = np.zeros(lum.shape, bool)
        for d, nejmin, krat in zip(tenke(lum, 13), (12, 18), (3, 3.5)):
            m |= d > (krat * rozmaz(d, 15)).clip(nejmin, 2.5 * nejmin)
        m = soucet(m, 2) > 0
    for ob in chran:
        y0, y1, x0, x1 = na_body(ob, img.shape)
        m[y0:y1, x0:x1] = False
    return dopln(img, m), krivka is not None


def srovnej_barvu(img, zavoj):
    """Jednobarevná fotka: vyhladí barevné zrno, se `zavoj` i modravý závoj po škrábancích. Jas se nemění."""
    krivka = tonova_krivka(img) if zavoj else None           # bez --skrabance by se tak odbarvila ruční kolorace
    lum = img.mean(2)
    pasmo = (lum.clip(0, 255) // 8).astype(int)
    odstin = rozmaz(img - lum[..., None], 4)
    if krivka:
        plati = [i for i in range(32) if (pasmo == i).sum() > lum.size / 5000]
        cil = np.stack([np.interp(lum, [i * 8 + 4 for i in plati],
                                  [np.median((img[..., c] - lum)[pasmo == i]) for i in plati]) for c in range(3)], 2)
        podil = ((krivka(lum) - (odstin[..., 0] - odstin[..., 2])) / 8).clip(0, 1)[..., None]
        odstin = odstin * (1 - podil) + cil * podil
    return lum[..., None] + odstin


def srovnej_ton(img, zesvetlit=False, zavoj=False):
    lum = median(img.mean(2), 5)                             # bez smítek, ta by určila bílou i černou
    lo, hi = np.percentile(lum, [0.2, 99.95])
    zisk = min(228 / max(hi - lo, 1), 1.8)                   # hodně vybledlou fotku nenatahovat až do šumu
    prumer = img.reshape(-1, 3).mean(0)
    barevnost = (img - lum[..., None] * prumer / prumer.mean()).std()
    if barevnost < 9:                                        # černobílá fotka: nádech napůl; barevné se nemění
        img = srovnej_barvu(img, zavoj)
        lum = img.mean(2, keepdims=True)                     # odečíst od jasu, ne násobit kanály: stíny by zmodraly
        img = lum + (img - lum) * 0.55
    img = 12 + (img - lo) * zisk
    x = (img / 255).clip(0, 1)
    if zesvetlit:                                            # stíny a střed nahoru, bílá zůstane
        jas = x.mean(2)
        stin = (1 - jas / 0.4).clip(0, 1)
        hladka = rozmaz(jas, 1.4)
        jas2 = (jas - 0.6 * stin * (jas - hladka)).clip(1e-3, 1)     # zrno ve stínech by se zesvětlilo s nimi
        x = (x * (jas2 ** 0.78 / jas.clip(1e-3)).clip(0, 3)[..., None]).clip(0, 1)
    img = 255 * (x + 0.04 * (x - 0.5) * (1 - np.abs(2 * x - 1)))
    img = img + 0.30 * (img - rozmaz(img, 1.6))
    return img + 0.12 * (img - rozmaz(img, 0.8)), barevnost < 9


# ── příkazy ──
def cesta_klice(klic):
    if not re.fullmatch(r"[\w-]+", klic):
        sys.exit(f"Klíč {klic}: jen písmena, číslice, _ a - (např. foto_svatba_1919), bez přípony.")
    return os.path.join(ZKOUSKY, klic)


def stejna_cesta(a, b):
    return os.path.normcase(os.path.realpath(a)) == os.path.normcase(os.path.realpath(b))


def stejny_obsah(a, b):
    return os.path.exists(a) and os.path.exists(b) and filecmp.cmp(a, b, shallow=False)


def zaznam(klic):
    try:
        with open(cesta_klice(klic) + ".json", encoding="utf-8") as f:
            return json.load(f)
    except (OSError, ValueError):
        return {}


def ma_original(klic, fotka):
    dok = os.path.join(glob.escape(os.path.join(ROOT, "dokumenty")), "")
    puvodni = zaznam(klic).get("fotka")
    return bool(puvodni and not stejna_cesta(puvodni, fotka) and not stejny_obsah(puvodni, fotka) or glob.glob(dok + klic + ".*")
                or glob.glob(dok + os.path.join("originaly", klic + ".*")))


def zkus(a):
    ven = cesta_klice(a.klic)
    vyrez, zdroj = (os.path.join(ROOT, d, a.klic + ".jpg") for d in ("vyrezy", "zdroje"))
    if any(stejna_cesta(a.fotka, c) for c in (vyrez, zdroj)) and stejny_obsah(zdroj, vyrez) and ma_original(a.klic, a.fotka):
        sys.exit(f"{a.fotka} je už upravená fotka. Obnovuj z originálu (dokumenty/ nebo dokumenty/originaly/).")
    chran = [c for c in a.chran or [] if c]
    for s in a.skvrna or []:
        if (s[2] - s[0]) * (s[3] - s[1]) > 0.02:
            sys.exit("Skvrna je větší než 2 % fotky. Tolik obrazu by se muselo domyslet, to nástroj nedělá.")
        if any(s[0] < c[2] and c[0] < s[2] and s[1] < c[3] and c[1] < s[3] for c in chran):
            sys.exit("Skvrna zasahuje do chráněné oblasti (tvář). Zmenši ji, nebo ji na fotce nech.")
    if sum((s[2] - s[0]) * (s[3] - s[1]) for s in a.skvrna or []) > 0.05:
        sys.exit("Skvrny mají dohromady přes 5 % fotky. Tolik obrazu nástroj nedoplňuje, nech je na fotce.")
    if a.skrabance and not a.chran:
        sys.exit("--skrabance potřebuje --chran: aspoň oči a ústa (odlesk v oku vypadá jako drobek), nebo --chran nic.")
    puvodni = nacti(a.fotka)
    print(f"{a.fotka}: {puvodni.width} × {puvodni.height} px")
    im = narovnej(puvodni, a.rohy) if a.rohy else pootoc(puvodni, a.otoc) if a.otoc else puvodni
    if a.orez:
        y0, y1, x0, x1 = na_body(a.orez, (im.height, im.width))
        im = im.crop((x0, y0, x1, y1))
    if max(im.size) > MAX:
        im = ImageOps.contain(im, (MAX, MAX), Image.LANCZOS)
    if min(im.size) < 100:
        sys.exit(f"Z fotky by zbylo jen {im.width} × {im.height} px. Zkontroluj rohy a ořez.")
    img = np.asarray(im, float).copy()
    for s in a.skvrna or []:
        print(f"  skvrna: doplněno {zahlad_skvrnu(img, s)} bodů z okolí")
    bez_vzoru, spicky = vzor_papiru(img)
    if a.vzor:
        img = bez_vzoru
        print(f"  struktura papíru: potlačena ({spicky} bodů spektra)" if spicky else
              "  struktura papíru: žádná pravidelná se nenašla, nic se neměnilo")
    elif spicky > 40:
        print("  fotka má pravidelnou strukturu (papír, rastr): zkus --vzor a porovnej látky a vlasy")
    os.makedirs(ZKOUSKY, exist_ok=True)
    maska = None
    if a.chran:
        if a.skrabance:
            maska, barvou = skrabance(img, chran)
            print("  škrábance poznány podle " + ("barvy: nemají nádech fotky" if barvou else
                  "tvaru: fotka nemá nádech, ohraď i ruce, knoflíky, krajky a vzorované látky"))
        if not a.skrabance or not barvou:
            maska = prach(img, chran) | (maska if a.skrabance else False)
        print(f"  prach{' a škrábance' if a.skrabance else ''}: {maska.sum()} bodů ({maska.mean():.1%}), červeně v "
              f"{a.klic}_prach.jpg" + (" – hodně, prohlédni, jestli nemizí kresba" if maska.mean() > 0.01 else ""))
    else:
        print("  prach: přeskočen, chybí --chran (oči a ústa, nebo nic)")
    if not a.bez_tonu:
        img, cb = srovnej_ton(img, a.zesvetli, a.skrabance)
        print("  tón: " + ("černobílá, nádech zmírněn napůl" if cb else "barevná, barvy beze změny") + ", kontrast a ostrost mírně")
    hotova = obrazek(img)
    for pripona in ("_prach.jpg", "_klip.jpg"):              # z předchozí zkoušky, k téhle nepatří
        if os.path.exists(ven + pripona):
            os.remove(ven + pripona)
    hotova.save(ven + ".jpg", quality=93)
    if maska is not None:
        ukaz = np.asarray(hotova).copy()
        ukaz[maska] = (255, 0, 0)
        Image.fromarray(ukaz).save(ven + "_prach.jpg", quality=88)
    v = 1000
    vedle = [x.resize((round(x.width * v / x.height), v), Image.LANCZOS) for x in (puvodni, hotova)]
    list_ = Image.new("RGB", (vedle[0].width + 16 + vedle[1].width, v), "white")
    list_.paste(vedle[0], (0, 0))
    list_.paste(vedle[1], (vedle[0].width + 16, 0))
    list_.save(ven + "_pred_po.jpg", quality=90)
    if a.klip:
        p, q = (int(x) for x in a.klip.split(":"))
        W, H = max(hotova.width, round(hotova.height * p / q)), max(hotova.height, round(hotova.width * q / p))
        platno = Image.new("RGB", (W, H), (20, 20, 20))
        platno.paste(hotova, ((W - hotova.width) // 2, (H - hotova.height) // 2))
        platno.save(ven + "_klip.jpg", quality=93)
    with open(ven + ".json", "w", encoding="utf-8") as f:
        json.dump({"fotka": os.path.abspath(a.fotka), "volby": sys.argv[4:]}, f, ensure_ascii=False, indent=1)
    print(f"zkouška {hotova.width} × {hotova.height} px: pracovni/obnova/{a.klic}.jpg, porovnání {a.klic}_pred_po.jpg\n"
          f"Ukaž porovnání uživateli; až ho schválí: obnova.py uloz {a.klic}")


def uloz(a):
    ven = cesta_klice(a.klic)
    udaje = zaznam(a.klic)
    fotka = udaje.get("fotka")
    if not fotka or not os.path.exists(ven + ".jpg"):
        sys.exit(f"Zkouška {a.klic} není. Nejdřív: obnova.py zkus <fotka> {a.klic}")
    if not os.path.exists(fotka):
        sys.exit(f"Originál {fotka} už na místě není. Bez něj neukládám, vrať ho a spusť zkoušku znovu.")
    dok = os.path.join(ROOT, "dokumenty")
    if not os.path.realpath(fotka).startswith(os.path.realpath(dok) + os.sep):
        original = os.path.join(dok, "originaly", a.klic + os.path.splitext(fotka)[1].lower())
        if os.path.exists(original) and not stejny_obsah(original, fotka):
            sys.exit(f"dokumenty/originaly/ už má pod klíčem {a.klic} jinou fotku. Originál nepřepíšu, zvol jiný klíč.")
        os.makedirs(os.path.dirname(original), exist_ok=True)
        with open(os.path.join(os.path.dirname(original), ".gitignore"), "w", encoding="utf-8") as f:
            f.write("*\n")                                   # projekty ze starší šablony složku v .gitignore nemají
        shutil.copyfile(fotka, original)
        fotka = original
        with open(ven + ".json", "w", encoding="utf-8") as f:
            json.dump({**udaje, "fotka": os.path.abspath(original)}, f, ensure_ascii=False, indent=1)
    cile = ["zdroje", "vyrezy"]
    if (glob.glob(os.path.join(glob.escape(dok), a.klic + ".*"))
            or os.path.exists(os.path.join(ROOT, "kniha", "obrazky", a.klic + ".jpg"))):
        cile.append(os.path.join("kniha", "obrazky"))        # kniha.py by jinak vzala stejnojmenný originál z dokumenty/
    for slozka in cile:
        cil = os.path.join(ROOT, slozka, a.klic + ".jpg")
        os.makedirs(os.path.dirname(cil), exist_ok=True)
        if os.path.exists(cil) and not stejny_obsah(cil, ven + ".jpg"):
            zaloha = os.path.join(ZKOUSKY, "zaloha", f"{time.strftime('%Y%m%d-%H%M%S')}_{os.path.basename(slozka)}_{a.klic}.jpg")
            os.makedirs(os.path.dirname(zaloha), exist_ok=True)
            shutil.copyfile(cil, zaloha)
            print(f"  předchozí {slozka}/{a.klic}.jpg: záloha {os.path.relpath(zaloha, ROOT)}".replace(os.sep, "/"))
        shutil.copyfile(ven + ".jpg", cil)
    print(f"uloženo: {', '.join(f'{c}/{a.klic}.jpg' for c in cile)}; originál {os.path.relpath(fotka, ROOT)}".replace(os.sep, "/"))


def main():
    if len(sys.argv) < 2 or sys.argv[1] in ("-h", "--help"):
        sys.exit(__doc__)
    ap = argparse.ArgumentParser(usage="obnova.py zkus <fotka> <klic> [volby] | uloz <klic> (nápověda: --help)")
    sub = ap.add_subparsers(dest="prikaz", required=True)
    z = sub.add_parser("zkus")
    z.add_argument("fotka")
    z.add_argument("klic")
    g = z.add_mutually_exclusive_group()
    g.add_argument("--rohy", type=ctyri_rohy)
    g.add_argument("--otoc", type=float)
    z.add_argument("--orez", type=oblast)
    z.add_argument("--chran", type=chranena, action="append")
    z.add_argument("--skvrna", type=oblast, action="append")
    z.add_argument("--skrabance", action="store_true")
    z.add_argument("--vzor", action="store_true")
    z.add_argument("--zesvetli", action="store_true")
    z.add_argument("--bez-tonu", action="store_true")
    z.add_argument("--klip", choices=("16:9", "9:16"))
    u = sub.add_parser("uloz")
    u.add_argument("klic")
    a = ap.parse_args()
    (zkus if a.prikaz == "zkus" else uloz)(a)


if __name__ == "__main__":
    main()

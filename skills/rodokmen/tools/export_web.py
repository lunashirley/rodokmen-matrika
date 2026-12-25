#!/usr/bin/env python3
"""Export dat rodokmenu (data/*) do webu ve složce web/.

Čte data/osoby.py, data/zaznamy.json, data/svazky.json, data/prepisy.json, data/zvyrazneni.json,
data/mista.json, data/web.json, data/dokumenty.json a markdownové poznámky. Zapisuje
web/src/data/site.json, web/src/generated/*, web/public/{img,zdroje}, web/public/prihlaseni.html,
web/nginx.conf, web/apache.htaccess a web/netlify/edge-functions/brana.js.

Spouští se z web/ příkazem `npm run data` (nebo přímo `python3 -I tools/export_web.py`, na Windows `python -I -X utf8 …`).
"""
import datetime, hashlib, html, json, os, re, shutil, subprocess, sys, unicodedata
if sys.argv[1:2] in (["-h"], ["--help"]):   # nápověda místo pádu
    sys.exit(__doc__.strip())
for _s in (sys.stdout, sys.stderr):   # UTF-8 výstup i na Windows bez -X utf8 (cp1250 neumí třeba „→“)
    if hasattr(_s, "reconfigure"):
        _s.reconfigure(encoding="utf-8", errors="replace")

TOOLS = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(TOOLS)
DATA = os.path.join(ROOT, "data")
# sourozenci jako společný kořen (web.json „sourozenci“): osoba 1 je pak „jedna z nás tří sourozenců“
WEB_SIBS = len((json.load(open(os.path.join(DATA, "web.json"), encoding="utf-8-sig")).get("sourozenci") or {}).get("osoby") or []) if os.path.exists(os.path.join(DATA, "web.json")) else 0
WEB = os.path.join(ROOT, "web")
P_SEX1 = "M"   # pohlaví výchozí osoby, nastaví main()
VYREZY = os.path.join(ROOT, "vyrezy")      # výřezy zápisů a dokumentů (asi 1800 px) – zobrazují se na webu
ZDROJE = os.path.join(ROOT, "zdroje")      # tytéž výřezy v plném rozlišení (proklik)

LINE_COLORS = {8: "#EFB45F", 9: "#F09A78", 10: "#E58AA6", 11: "#B99AE0",
               12: "#86B8E8", 13: "#6FCBB9", 14: "#9CD17A", 15: "#D3D46A"}
STATUS = {"doc": "doloženo matrikou", "prob": "pravděpodobné", "fam": "údaj od rodiny",
          "mh": "jen z cizího rodokmenu", "unk": "neznámé"}
KINDS = {"N": "křest / narození", "O": "sňatek", "Z": "úmrtí", "G": "gruntovní kniha", "I": "rejstřík", "S": "sčítání lidu",
         "J": "jiný pramen"}


def jload(name, default):
    path = os.path.join(DATA, name)
    if not os.path.exists(path):
        return default
    with open(path, encoding="utf-8-sig") as f:
        return json.load(f)


def load_people():
    ns = {}
    exec(open(os.path.join(DATA, "osoby.py"), encoding="utf-8-sig").read(), ns)
    for name, default in (("P", {}), ("SIDE", []), ("LINES", {}), ("ISSUES", []), ("HYPOTEZY", []), ("SAME", {}), ("ZIJICI", [])):
        ns.setdefault(name, default)
    return ns


def record_rows():
    svazky = jload("svazky.json", {})
    rows = []
    for z in jload("zaznamy.json", []):
        sv = svazky.get(z.get("svazek", ""), {})
        key = z["klic"]
        rows.append(dict(
            key=key, kind=z.get("druh", "J"), date=z.get("datum", ""), title=z.get("nazev", key),
            summary=z.get("shrnuti", ""), scan=z.get("snimek", ""),
            archive=sv.get("archiv", ""), volume=sv.get("svazek", ""), vdesc=sv.get("popis", ""),
            portal=sv.get("portal", "archivu"), url=z.get("odkaz") or sv.get("url", ""),
            folio=z.get("folio", ""), read=z.get("cteno", ""),   # gruntovní kniha: list a jak čteno (sken / opis)
            img=os.path.exists(os.path.join(VYREZY, key + ".jpg")),
            full=os.path.exists(os.path.join(ZDROJE, key + ".jpg")),
        ))
    return rows


def strip_comments(md):
    """Poznámky <!-- … --> v markdownu jsou pro Clauda, ne pro web."""
    return scrub(re.sub(r"<!--.*?-->\n?", "", md, flags=re.S))


def slugify(text):
    t = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", "-", t).strip("-")


def norm_answer(text):
    """Stejná normalizace jako v prihlaseni.html: bez diakritiky, malá písmena, jen a-z0-9."""
    t = unicodedata.normalize("NFD", text)
    t = "".join(c for c in t if not unicodedata.combining(c)).lower()
    return re.sub(r"[^a-z0-9]", "", t)


def years(y):
    y = (y or "").strip()
    ys = re.findall(r"\d{4}", y)
    if not ys:
        return ""
    asi = lambda s: "asi " if re.search(r"asi|≈", s) else ""   # „asi“, „(?)“ a „mezi X a Y“ jdou na web tak, jak jsou v údaji
    head, dash, tail = y.partition("–")
    if y.startswith(("?", "†")) or (dash and not re.search(r"\d", head)) or re.match(r"po\b", y):
        # neznámé narození: ukázat jen úmrtí („? – před 1743“ → „† před 1743“, „– po 1921“ → „žil 1921“)
        if re.search(r"\bpo\b", tail or y):
            return "žil " + ys[-1]
        return "† " + ("před " if "před" in y else "") + ys[-1]
    if y.startswith("*"):   # „* asi 1652–1657“ = rozmezí narození; „* asi 1633 – † 1716“ = celý život
        if not re.search(r"†.*\d{4}", tail):
            return "* " + asi(head) + ys[0]
        tail = tail.replace("†", "")
    birth = asi(head) + ys[0] + (" (?)" if "(?)" in head else "")
    if len(ys) == 1:
        return birth
    if "mezi" in tail and len(ys) >= 3:
        death = f"mezi {ys[1]} a {ys[2]}"
    elif "před" in tail:
        death = "před " + ys[-1]
    elif re.search(r"\bpo\b", tail):
        death = "po " + ys[-1]
    else:
        death = asi(tail) + ys[-1] + (" (?)" if "(?)" in tail else "")
    plain = re.fullmatch(r"\d{4}", birth) and re.fullmatch(r"\d{4}|\?", death)
    return f"{birth}–{death}" if plain else f"{birth} – {death}"


_ID = r"(?:[A-Za-z][A-Za-z0-9]*-)?\d+"   # 28 nebo BA-1
DENIK_REF = rf"deník\s+{_ID}(?:\s*[,–]\s*{_ID})*"


def scrub(obj):
    """Odkazy „deník N“ patří do výzkumného deníku, který na web nejde: z veřejných textů je odstraní."""
    if isinstance(obj, str):
        t = re.sub(rf"\s*\(\s*{DENIK_REF}\s*\)", "", obj)       # „… (deník 28)“
        t = re.sub(rf"\s*,\s*{DENIK_REF}", "", t)                 # „(křest 1878, deník 106)“
        t = re.sub(rf"\s*[–-]\s*{DENIK_REF}", "", t)
        t = re.sub(rf"\s*\bDeník {_ID}\.", "", t)
        return t
    if isinstance(obj, list):
        return [scrub(x) for x in obj]
    if isinstance(obj, dict):
        return {k: scrub(v) for k, v in obj.items()}
    return obj


# Na mapu jen obce, kde osoba sama žila. Údaje zmiňují i cizí obce: faru („fara Prčice“), okres, přívlastek
# („Chlum u Hořic“), rodnou obec matky („roz. Nováková z Bašnic“, „a Juliany z Hovězí“, „a Rosiny, dcery sedláka
# z Hovězí“) a u muže obec nevěsty („× 1758 Hořice Kateřina z Bašnic“). U ženy obec muže zůstává – po svatbě
# obvykle žila u něj. Nejisté jméno „(?)“ vzor nepřeruší („a Marie Josífkové (?) z Humpolce“).
MISTO_CIZI = re.compile(r"(?:\bu|\bfara|\bokres|\boddíl|\bsňatků|\brodu z)\s+$")
FARA = re.compile(r"\bfara\s+$")
_Q = r"(?:\s*\(\?\))?"
_JMENO = r"[A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ]\w+"
# Rodná obec matky jen ve větě o rodičích („syn Jana a Marie roz. Nováková z Bašnic“, „matka Marie z Bašnic“); vlastní
# původ osoby („roz. Nováková z Bašnic“ u ženy, „rodem z Hořic“, „rozený v Hořicích“) na mapě zůstává.
# Obec původu končí i před vlastním údajem bez čárky („ze Lhoty do Hořic“, „z Bašnic žil v Hořicích“).
_Z = r"\bze?\s+[^,;()]+?(?=\s+(?:do|žil|žila|bydlel|bydlela|přišel|přišla)\s|[,;()]|$)"
RODINA = re.compile(rf"\b(?:a|matka)\s+{_JMENO}(?:\s+{_JMENO}){{0,3}}{_Q}(?:\s+roz\.\s+\w+{_Q})?\s+{_Z}"
                    rf"|\ba\s+{_JMENO}{_Q},\s+dcery\b[^;]*?{_Z}")


NEVESTA = re.compile(rf"(^×[^,;()]*\(ze?\s+[^()]+\)(?=\s+{_JMENO}))|(?<!ženich ){_Z}")


# Kmotr, svědek ani oddávající není osoba sama („kmotr Jan Kolář z Lhoty“). Vynechá se text do středníku, do konce závorky,
# ve které stojí, nebo do místa, kde se údaj vrací k osobě („…, později žil v Hořicích“, „…, zemřel v Lhotě“).
_ZPET = (r"[,.]\s*(?:a\s+)?(?:(?:později|potom|pak|poté|nato|sám|sama|od\s+(?:roku|r\.)\s*\d+)\s+(?:\w+\s+){0,2})?"
         r"(?:žil|bydlel|bydlí|přiš|odeš|přesídl|přestěh|pracoval|slouž|hospoda|koupil|zemřel)")
KOLEM_ZAPISU = re.compile(r"(?i)\b(?:kmot[rř]|svěd(?:ek|k|ci|čil)|oddal(?!i\s+se\b)|oddáva|(?:po)?křtil)"
                          rf"(?:\([^()]*\)|[^;()])*?(?={_ZPET}|[;)]|$)")


def vlastni_text(fakty, muz):
    """Údaje osoby bez obcí kmotrů a svědků, bez rodných obcí matky (a u muže bez obce nevěsty ve sňatku) – z toho se hledají obce na mapu."""
    out = []
    for f in fakty:
        f = KOLEM_ZAPISU.sub("", RODINA.sub("", f))
        if muz:   # jen sňatek až do středníku; „ženich ze …“ je muž sám
            # a „× 1653 Rakovník (ze Šanova) Justýna“ – závorka před jménem nevěsty – je také původ ženicha
            f = re.sub(r"×[^;]*", lambda m: NEVESTA.sub(lambda n: n.group(1) or "", m.group()), f)
        out.append(f)
    return " ".join(out)


def zil_v(text, rx, fary=False):
    """Obec `rx` je ve vlastním textu osoby jinde než za „fara“, „okres“, „u“ (Chlum u Hořic)…
    S `fary` (web.json: mapa_fary) se počítá i obec za „fara“ – místo křtu nebo sňatku."""
    return any(fary and FARA.search(text[:m.start()]) or not MISTO_CIZI.search(text[:m.start()]) for m in rx.finditer(text))


def gen(k):
    return k.bit_length() - 1


def relation(k):
    g, male = gen(k), (k % 2 == 0)
    if g == 0:
        if WEB_SIBS > 1:
            pocet = {2: "dvou", 3: "tří", 4: "čtyř", 5: "pěti", 6: "šesti", 7: "sedmi"}.get(WEB_SIBS, str(WEB_SIBS))
            return f"{'jedna' if P_SEX1 == 'F' else 'jeden'} z nás {pocet} sourozenců"
        return "výchozí osoba rodokmenu"
    if g == 1:
        return "otec" if male else "matka"
    base = "dědeček" if male else "babička"
    if g <= 5:
        return "pra" * (g - 2) + base
    return f"{'předek' if male else 'předkyně'} v {g}. generaci ({'pra' * (g - 2)}{base})"


def placeholder(p):
    return p["n"].startswith(("otec neuveden", "matka neuvedena")) or p["n"] in ("", "?")


def magick_bin():   # ImageMagick 7 (magick), jinak 6 (convert) – ten ale ne na Windows, tam je convert.exe jiný program
    return shutil.which("magick") or (os.name != "nt" and shutil.which("convert")) or None


def size(path):
    w, h = subprocess.run([magick_bin(), path + "[0]", "-format", "%w %h", "info:"],
                          capture_output=True, text=True, check=True).stdout.split()
    return int(w), int(h)


def draw_boxes(src, dst, boxes, small):
    """Kopie výřezu v plném rozlišení s nakreslenými rámečky (pokud má stejný poměr stran jako webový výřez,
    na kterém se rámečky měřily). Vrací False, pak se kopíruje bez rámečků."""
    if not os.path.exists(small) or not magick_bin():
        return False
    (W, H), (w, h) = size(src), size(small)
    if abs(W / H - w / h) > 0.015 * (w / h):
        return False
    sw = max(4, round(W / 450))
    cmd = [magick_bin(), src, "-fill", "none", "-stroke", "#d7302a", "-strokewidth", str(sw)]
    for x0, y0, x1, y1 in boxes:
        cmd += ["-draw", f"rectangle {x0 * W:.0f},{y0 * H:.0f},{x1 * W:.0f},{y1 * H:.0f}"]
    subprocess.run(cmd + ["-quality", "90", dst], check=True)
    return True


def write(path, text):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8", newline="\n") as f:
        f.write(text)


def odpovedi(login):
    """Přijímané odpovědi na rodinnou otázku (jedna, nebo seznam), normalizované jako v prihlaseni.html."""
    o = login.get("odpoved", "")
    return list(dict.fromkeys(filter(None, (norm_answer(str(x)) for x in (o if isinstance(o, list) else [o]) if x is not None))))


def login_files(cfg):
    """Přihlašovací brána: otázka na webu, na serveru (nginx i Netlify) jen otisk odpovědi (SHA-256).
    Stejný otisk spočítá přihlašovací stránka a uloží ho do cookie – samotná odpověď se nikam neukládá."""
    tpl_path = os.path.join(WEB, "prihlaseni.sablona.html")
    if not os.path.exists(tpl_path):   # nový web (od 2026-11-10) má vlastní bránu web/brana/worker.js, šablony starého webu nejsou
        return False
    login = cfg.get("prihlaseni") or {}
    answer = odpovedi(login)
    tpl = open(tpl_path, encoding="utf-8").read()
    if "rodokmen:" not in tpl:   # stará šablona (do 0.4.0) ukládá do cookie odpověď – s novou bránou by se nikdo nepřihlásil
        sys.exit("CHYBA: web/ má starou šablonu přihlášení. Aktualizujte projekt: python3 -I <skill>/tools/novy_projekt.py <složka projektu>")
    contact = cfg.get("kontakt") or {}
    hint = "Nevíte? Zeptejte se toho, kdo vám odkaz poslal."
    if contact.get("email"):
        hint = (f'Neznáte odpověď? Napište {html.escape(contact.get("jmeno", ""))} na '
                f'<a href="mailto:{html.escape(contact["email"])}">{html.escape(contact["email"])}</a>.')
    if "{{STYL}}" in tpl:   # vzhled mají obě přihlašovací stránky společný (web/brana/dvere.js)
        soubor = os.path.join(WEB, "brana", "dvere.js")
        dvere = open(soubor, encoding="utf-8").read() if os.path.exists(soubor) else ""
        for znacka, jmeno in (("{{STYL}}", "STYLE"), ("{{OBALKA}}", "COVER")):
            cast = re.search(rf"export const {jmeno} = `([^`]*)`", dvere)
            if not cast:
                sys.exit(f"CHYBA: ve web/brana/dvere.js chybí vzhled přihlášení ({jmeno}). Vraťte tam řádek „export const {jmeno} = `…`“, "
                         "nebo soubor obnovte ze skillu (template/web/brana/dvere.js).")
            tpl = tpl.replace(znacka, cast.group(1))
    page = (tpl.replace("{{NAZEV}}", html.escape(cfg.get("nazev", "Rodokmen")))
               .replace("{{UVOD}}", html.escape(login.get("uvod", "Tenhle web je jen pro rodinu a příbuzné.")))
               .replace("{{OTAZKA}}", html.escape(login.get("otazka", "Odpověď na rodinnou otázku")))
               .replace("{{NAPOVEDA}}", hint))
    write(os.path.join(WEB, "public", "prihlaseni.html"), page)

    edge = os.path.join(WEB, "netlify", "edge-functions", "brana.js")
    if answer:
        digests = [hashlib.sha256(("rodokmen:" + a).encode()).hexdigest() for a in answer]
        nginx_map = "\n".join(f'  "{d}" 1;' for d in digests)
        write(edge, open(os.path.join(WEB, "netlify", "brana.sablona.js"), encoding="utf-8").read().replace("{{HASH}}", ",".join(digests)))
    else:   # bez přihlášení – web je otevřený
        nginx_map = "  default 1;"
        if os.path.exists(edge):
            os.remove(edge)
    nginx = open(os.path.join(WEB, "nginx.sablona.conf"), encoding="utf-8").read()
    if not answer:   # otevřený web: default 0 v mapě přihlášení nahradí default 1 (dva default nginx odmítne)
        nginx = re.sub(r"(map \$cookie_rodokmen \$rodokmen_ok \{.*?)\n *default 0;", r"\1", nginx, count=1, flags=re.S)
    nginx = nginx.replace("{{ODPOVED}}", nginx_map)
    write(os.path.join(WEB, "nginx.conf"), nginx)
    apache_tpl = os.path.join(WEB, "apache.sablona.htaccess")
    if os.path.exists(apache_tpl):   # projekt ze starší šablony ho nemá – vznikne po aktualizaci projektu
        brana = ("# bez cookie s otiskem odpovědi → 401 a přihlašovací stránka\n"
                 f"RewriteCond %{{HTTP_COOKIE}} !(?:^|;\\s*)rodokmen=(?:{'|'.join(digests)})(?:;|$)\n"
                 "RewriteRule ^ - [R=401,L]") if answer else "# otevřený web (prihlaseni.otevreny) – bez brány"
        write(os.path.join(WEB, "apache.htaccess"),
              open(apache_tpl, encoding="utf-8").read().replace("{{BRANA}}", brana))
    cloudflare_files(cfg, digests[0] if answer else "")
    return bool(answer)


def cloudflare_files(cfg, digest):
    """Brána pro Cloudflare (web/cloudflare/worker.js) a web/wrangler.jsonc pro `npm run nasadit-cloudflare`."""
    tpl = os.path.join(WEB, "cloudflare", "worker.sablona.js")
    if not os.path.exists(tpl):
        return
    # Adresa https://<web>.<nazev>.workers.dev: cloudflare.nazev = subdoména účtu (jedna na účet, zakládá ji
    # nasadit_cloudflare.mjs), cloudflare.web = název webu na účtu (výchozí „rodokmen“; druhý projekt na stejném
    # účtu musí mít jiný, jinak by první web přepsal).
    cf = cfg.get("cloudflare") or {}
    for pole, priklad in (("nazev", "novakovi"), ("web", "rodokmen-dvorakovi")):
        hodnota = (cf.get(pole) or "").strip()
        if hodnota and not re.fullmatch(r"[a-z0-9](?:[a-z0-9-]{0,48}[a-z0-9])?", hodnota):
            sys.exit(f"CHYBA: cloudflare.{pole} v data/web.json „{hodnota}“ nejde použít – jen malá písmena bez diakritiky, "
                     f"číslice a pomlčky (nejvýš 50 znaků), např. „{priklad}“.")
    web_nazev = (cf.get("web") or "").strip() or "rodokmen"
    worker = (open(tpl, encoding="utf-8").read().replace("{{HASH}}", digest)
              .replace("{{OTEVRENY}}", "false" if digest else "true"))
    write(os.path.join(WEB, "cloudflare", "worker.js"), worker)
    wrangler = {
        "name": web_nazev,
        "main": "cloudflare/worker.js",
        "compatibility_date": "2026-10-01",
        "workers_dev": True,      # adresa https://<web>.<subdoména>.workers.dev
        "preview_urls": False,    # bez zvláštních adres pro jednotlivé verze
        "assets": {"directory": "./dist", "binding": "ASSETS", "run_worker_first": True,
                   "not_found_handling": "404-page"},
    }
    write(os.path.join(WEB, "wrangler.jsonc"),
          "// Vyrábí tools/export_web.py – ručně neupravovat. Nasazení: npm run nasadit-cloudflare.\n"
          + json.dumps(wrangler, ensure_ascii=False, indent=2) + "\n")


def build_living(ZIJICI, P, SAME, slugs, people, families, docs_cfg, cfg):
    """Žijící příbuzní (data/osoby.py ZIJICI) pro web: stránky /dnes/<slug>/, strom „Naše rodina dnes“, blok sourozenců.
    Pravidla soukromí hlídá tady, ne jen v datech: nezletilí bez příjmení a roku, dospělí jen jméno, rok a vztahy."""
    lv = {z["id"]: z for z in ZIJICI}
    if len(lv) != len(ZIJICI):
        sys.exit("CHYBA: ZIJICI v data/osoby.py má dvě osoby se stejným id.")
    used = set(slugs.values())
    lslug = {}
    for z in ZIJICI:
        if z.get("minor") and (z.get("y") or len(z["n"].split()) != 1):
            sys.exit(f"CHYBA: nezletilý „{z['n']}“ ({z['id']}) smí mít jen křestní jméno a žádný rok (ZIJICI v data/osoby.py).")
        rok = re.search(r"\d{4}", str(z.get("y") or ""))
        if not z.get("minor") and rok and datetime.date.today().year - int(rok.group(0)) < 18:
            sys.exit(f"CHYBA: „{z['n']}“ ({z['id']}) je podle roku narození nezletilý: dej minor=True, jen křestní jméno a žádný rok (ZIJICI v data/osoby.py).")
        base = z["n"].split(",")[0]
        s = slugify(base + (f" {z['y']}" if isinstance(z.get("y"), int) else ""))
        if s in used or not s:
            s = f"{s}-{z['id']}"
        used.add(s)
        lslug[z["id"]] = s

    def ref(x):   # int = předek (Kekulé), text = žijící
        if isinstance(x, int):
            return dict(k="a", s=slugs[x]) if x in slugs else None
        return dict(k="l", s=lslug[x])

    def year_of(x):
        if isinstance(x, int):
            m = re.search(r"\d{4}", P[x].get("y", "") or "")
            return int(m.group(0)) if m else 9999
        y = lv[x].get("y")
        m = re.search(r"\d{4}", str(y)) if y else None
        return int(m.group(0)) if m else 9999

    order = {z["id"]: n for n, z in enumerate(ZIJICI)}

    def sk(x):   # stejný rok (nebo žádný): pořadí v ZIJICI
        return (year_of(x), -1 if isinstance(x, int) else order[x])

    partner = {}
    for z in ZIJICI:
        if z.get("partner"):
            partner[z["id"]] = z["partner"]
            partner[z["partner"]] = z["id"]
    for z in ZIJICI:
        for r in z.get("rodice", []):
            if isinstance(r, int) and r not in slugs or isinstance(r, str) and r not in lv:
                sys.exit(f"CHYBA: ZIJICI {z['id']}: rodič {r!r} neexistuje.")

    def kids_of(*parents):   # žijící děti kteréhokoli z rodičů, nejstarší první
        return sorted((z["id"] for z in ZIJICI if set(z.get("rodice", [])) & set(parents)), key=sk)

    out = {}
    for z in ZIJICI:
        i = z["id"]
        sib = [j for j in kids_of(*z.get("rodice", [])) if j != i] if z.get("rodice") else []
        sibs = [ref(j) for j in sib]
        if {2, 3} & set(z.get("rodice", [])) and 1 in slugs:
            sibs.append(dict(k="a", s=slugs[1]))
        yv = z.get("y")
        out[lslug[i]] = dict(
            id=i, slug=lslug[i], name=z["n"], minor=bool(z.get("minor")), sex=z.get("sex", "F"),
            years="" if z.get("minor") or not yv else ("* %s" % yv if isinstance(yv, int) else years(str(yv))),
            parents=[ref(r) for r in z.get("rodice", [])],
            spouse=ref(partner[i]) if i in partner else None,
            children=[ref(j) for j in kids_of(i)],
            siblings=sibs,
            docs=[dict(img=d["img"], caption=d.get("popis", "")) for d in docs_cfg
                  if i in d.get("osoby", []) and os.path.exists(os.path.join(VYREZY, d["img"] + ".jpg"))],
        )
    for k in P:   # předek: žijící děti (děti dnes)
        if k in slugs and k not in SAME and slugs[k] in people:
            people[slugs[k]]["today"] = [ref(j) for j in kids_of(k)]
    for fam in families.values():
        ks = {people[x]["k"] for x in (fam["father"], fam["mother"]) if x}
        fam["today"] = [ref(j) for j in kids_of(*ks)]

    def node(kind, key, seen):   # kind "a": předek (Kekulé), "l": žijící
        if kind == "a":
            par = key ^ 1 if key > 1 and (key ^ 1) in slugs else None
            kids = ([("a", key // 2)] if key > 1 and key // 2 in slugs else []) + [("l", j) for j in kids_of(key, *([par] if par else []))]
            pr = ref(par) if par else None
            pair = frozenset(x for x in (key, par) if x)
            me = ref(key)
        else:
            par = partner.get(key)
            kids = [("l", j) for j in kids_of(key, *([par] if par else []))]
            pr = ref(par) if par else None
            pair = frozenset(x for x in (key, par) if x)
            me = ref(key)
        kids.sort(key=lambda t: sk(t[1]))
        n = dict(**me, partner=pr, children=[], dup=[])
        if kids and pair in seen:   # tentýž pár už je ve stromu výš: děti jen odkazem
            n["dup"] = [ref(t[1]) for t in kids]
        else:
            seen.add(pair)
            n["children"] = [node(t[0], t[1], seen) for t in kids]
        return n

    dnes_cfg = cfg.get("dnes") or {}
    seen, branches = set(), []
    for b in dnes_cfg.get("vetve", []):
        roots = [k for k in b.get("predci", []) if k in slugs]
        kids = ([("a", k // 2) for k in roots[:1] if k > 1 and k // 2 in slugs] +
                [("l", j) for j in kids_of(*roots)])
        kids.sort(key=lambda t: sk(t[1]))
        branches.append(dict(title=b.get("nadpis", ""), roots=[ref(k) for k in roots],
                             children=[node(t[0], t[1], seen) for t in kids]))
    sib_cfg = cfg.get("sourozenci") or {}
    sib_cards = []
    for x in sib_cfg.get("osoby", []):
        r = ref(x)
        e = people[r["s"]] if r["k"] == "a" else out[r["s"]]
        sib_cards.append(dict(ref=r, name=e["name"], years=e["years"], sex=e["sex"]))
    return out, branches, sib_cards


def enrich_for_new_web(site, P, slugs, SAME, ZIJICI, recs):
    """Pole navíc pro nový web (tools/export_struktura.py). Jen přidává; když selže,
    současný web to neovlivní. Načítá se cestou, protože `python -I` nepřidává složku tools/ do sys.path."""
    import importlib.util
    try:
        spec = importlib.util.spec_from_file_location("export_struktura", os.path.join(TOOLS, "export_struktura.py"))
        mod = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(mod)
        mod.rozsir(site, P, slugs, SAME, ZIJICI, recs, jload("mista.json", {}), DATA)
    except Exception as e:   # noqa: BLE001 – starý web musí jít postavit vždy
        print(f"POZOR: rozšířený export pro nový web selhal ({type(e).__name__}: {e}); současný web to neovlivní.")


def add_dates(site, slugs):
    """Dny přidání a opravy z historie gitu pro stránku „Co přibylo“ (tools/export_pridano.py)."""
    import importlib.util
    try:
        spec = importlib.util.spec_from_file_location("export_pridano", os.path.join(TOOLS, "export_pridano.py"))
        mod = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(mod)
        mod.pridej(site, slugs, ROOT)
    except Exception as e:   # noqa: BLE001 – web se postaví i bez dat přidání
        print(f"POZOR: data „Co přibylo“ selhala ({type(e).__name__}: {e}); web se postaví bez nich.")


def add_partners(PARTNERI, slugs, living, docs_cfg, people=None, families=None):
    """Zemřelí příbuzní mimo přímou linii s vlastní stránkou (osoby.py PARTNERI): partneři předků (druhý manžel
    matky) a sourozenci předků s `rodice` (sestra babičky). Na webu jdou mezi žijící příbuzné
    (stránka s rodinou, fotkami a vzpomínkami), ale s died=True, roky života a textem; Kekulého číslování ani
    „Kdo jsi?“ se jich netýká. Sourozenec s `rodice` se přidá rodičům do dětí (pole today) podle roku narození."""
    used = set(slugs.values()) | set(living)
    by_id = {v["id"]: s for s, v in living.items()}
    for z in PARTNERI:
        if z["id"] in by_id:
            sys.exit(f"CHYBA: PARTNERI {z['id']}: stejné id už má žijící v ZIJICI.")
        ys = re.findall(r"\d{4}", str(z.get("y", "")))
        s = slugify(z["n"].split(",")[0] + (f" {ys[0]}" if ys else ""))
        if s in used or not s:
            s = f"{s}-{z['id']}"
        used.add(s)
        p = z.get("partner")
        spouse = dict(k="a", s=slugs[p]) if isinstance(p, int) and p in slugs else (dict(k="l", s=by_id[p]) if p in by_id else None)
        rodice = [r for r in z.get("rodice", []) if isinstance(r, int) and r in slugs]
        parents = [dict(k="a", s=slugs[r]) for r in rodice]
        me = dict(k="l", s=s)
        siblings = []
        if rodice and people is not None:
            born = int(ys[0]) if ys else 9999

            def year_of(ref):
                e = people.get(ref["s"]) if ref["k"] == "a" else living.get(ref["s"])
                m = re.search(r"\d{4}", (e or {}).get("years", "") or "")
                return int(m.group(0)) if m else 9999

            def insert(lst):   # podle roku narození, sourozenec bez roku na konec
                if me not in lst:
                    i = next((n for n, x in enumerate(lst) if year_of(x) > born), len(lst))
                    lst.insert(i, me)

            for r in rodice:   # rodiče: dítě mezi „dnešní“ děti, ať je v bloku Manželka a děti
                insert(people[slugs[r]].setdefault("today", []))
            for fam in (families or {}).values():
                ks = {people[x]["k"] for x in (fam["father"], fam["mother"]) if x}
                if ks and ks <= set(rodice):
                    insert(fam.setdefault("today", []))
            # sourozenci: předci s týmiž rodiči (Kekulé 2k, 2k+1 → dítě k) a žijící se stejnými rodiči
            siblings = [dict(k="a", s=slugs[r // 2]) for r in rodice[:1] if r > 1 and r // 2 in slugs]
            for v in living.values():
                if v.get("died") or v["slug"] == s:
                    continue
                if {p["s"] for p in v.get("parents", [])} & {p["s"] for p in parents}:
                    siblings.append(dict(k="l", s=v["slug"]))
                    insert(v.setdefault("siblings", []))
        living[s] = dict(
            id=z["id"], slug=s, name=z["n"], minor=False, sex=z.get("sex", "M"), years=years(str(z.get("y", ""))),
            died=True, text=z.get("t", ""), parents=parents, spouse=spouse, children=[], siblings=siblings,
            docs=[dict(img=d["img"], caption=d.get("popis", "")) for d in docs_cfg
                  if z["id"] in d.get("osoby", []) and os.path.exists(os.path.join(VYREZY, d["img"] + ".jpg"))],
            # fakta → events/birth/death (Životní cesta, „dožil se“) v export_struktura.rozsir, stejně jako u předků
            facts=list(z.get("f", [])), **({"eras": False} if z.get("doby") is False else {}),
        )


def osloveni(OSLOVENI, slugs, living):
    """osoby.py OSLOVENI → [{viewer, target, cs, sk, en}]: slovo, kterým jeden divák „Kdo jsi?“ oslovuje příbuzného
    (nevlastnímu otci „otec“). viewer = id diváka (u předka slug, u žijícího id ze ZIJICI), target = slug stránky."""
    by_id = {v["id"]: s for s, v in living.items()}
    out = []
    for o in OSLOVENI:
        d, k = o.get("divak"), o.get("koho")
        viewer = slugs.get(d) if isinstance(d, int) else (d if d in by_id else None)
        target = slugs.get(k) if isinstance(k, int) else by_id.get(k)
        if not viewer or not target or not o.get("cs"):
            sys.exit(f"CHYBA: OSLOVENI v data/osoby.py: {o!r} ukazuje na neexistující osobu nebo nemá slovo cs.")
        out.append(dict(viewer=viewer, target=target, cs=o["cs"], sk=o.get("sk") or o["cs"], en=o.get("en") or o["cs"]))
    return out


def context():
    """data/kontext.json → pozadí na webu: úvod obce (podle slugu místa) a vysvětlení povolání (vzor na text povolání)."""
    k = jload("kontext.json", {})
    src = lambda e: [dict(label=z["nazev"], **({"url": z["url"]} if z.get("url") else {})) for z in e.get("zdroje", [])]
    return dict(
        places={slugify(n): dict(text=e["text"], sources=src(e)) for n, e in k.get("mista", {}).items() if not n.startswith("_")},
        jobs=[dict(id=i, term=e.get("nazev", i), re=e["vzor"], **({"skip": e["bez"]} if e.get("bez") else {}),
                   text=e["text"], sources=src(e)) for i, e in k.get("povolani", {}).items() if not i.startswith("_")],
        # velké události, které člověk prožil: přiřazuje je web podle pravidel (web/src/lib/lived-core.ts)
        events=[dict(id=i, date=e["datum"], card=e["karta"], ages=e["vek"], weight=e.get("vaha", 1), group=e.get("skupina", i),
                     **({"sex": "F" if e["pohlavi"] == "Z" else "M"} if e.get("pohlavi") else {}),
                     **({"places": [slugify(m) for m in e["mista"]], "window": e.get("okno", 15)} if e.get("mista") else {}),
                     textM=e.get("text_m", ""), textF=e.get("text_z", ""), sources=src(e))
                for i, e in k.get("udalosti", {}).items() if not i.startswith("_")])


def memories(slugs, living):
    """Vzpomínky rodiny (data/vzpominky.json) pro sekci „Vzpomínky“ na stránce osoby. „osoby“ jsou Kekulého čísla
    předků nebo id žijících ze ZIJICI, stejně jako vypravěč („vypravi“); na web jdou jako adresy stránek. Vypravěč mimo
    rodokmen může být i jen jméno (bez odkazu). Zdroj (kolo v udaje_od_rodiny.md) na web nejde."""
    lslug = {v["id"]: s for s, v in living.items()}

    def ref(x):
        return slugs.get(x) if isinstance(x, int) else lslug.get(x)

    out = []
    for v in jload("vzpominky.json", {}).get("vzpominky", []):
        people = [s for s in dict.fromkeys(ref(x) for x in v.get("osoby", [])) if s]
        t = v.get("vypravi")
        teller = dict(slug=ref(t)) if ref(t) else dict(name=str(t or ""))
        if (people or v.get("domy")) and v.get("text"):
            out.append(dict(id=v["id"], people=people, text=v["text"], verbatim=bool(v.get("doslova")),
                            teller=teller, told=v.get("kdy", ""), fact=v.get("zajimavost") or None,
                            **({"houses": v["domy"]} if v.get("domy") else {})))   # id domu z domy.json: karta domu na stránce obce
    return out


def main():
    ns = load_people()
    P, LINES, SIDE, ISSUES, ZIJICI = ns["P"], ns["LINES"], ns["SIDE"], ns["ISSUES"], ns["ZIJICI"]
    if 1 not in P:
        sys.exit("V data/osoby.py chybí výchozí osoba (číslo 1).")
    global P_SEX1
    P_SEX1 = P[1].get("sex", "M")
    SAME = ns["SAME"]                       # alias Kekulé → kanonické Kekulé (předek v rodokmenu vícekrát)
    cfg = jload("web.json", {})
    jazyky = cfg.get("jazyky", ["cs", "en"])
    if not isinstance(jazyky, list) or any(j not in ("cs", "sk", "en") for j in jazyky):
        sys.exit(f'CHYBA: "jazyky" v data/web.json musí být seznam z "cs", "sk", "en" (např. ["cs", "sk"]), teď je tam {jazyky!r}.')
    login = cfg.get("prihlaseni") or {}
    if "--nasazeni" in sys.argv and not odpovedi(login) and not login.get("otevreny"):
        if str(login.get("odpoved", "")).strip():
            sys.exit("CHYBA: odpověď na přihlašovací otázku musí obsahovat písmena nebo číslice z latinky "
                     "(azbuka a samotné symboly nejdou, diakritika nevadí). Zvolte s uživatelem jinou odpověď.")
        sys.exit("CHYBA: v data/web.json není odpověď na přihlašovací otázku – web by byl otevřený komukoli.\n"
                 "Nastavte prihlaseni.odpoved, nebo (jen když to opravdu chcete) prihlaseni.otevreny: true.")
    docs_cfg = jload("dokumenty.json", [])
    recs = {r["key"]: r for r in record_rows()}

    slugs, used = {}, set()
    for k in sorted(P):
        p = P[k]
        if placeholder(p) or k in SAME:
            continue
        yv = (p.get("y") or "").strip()
        ys = [] if yv.startswith(("?", "†")) else re.findall(r"\d{4}", yv)   # rok úmrtí do adresy nedávat
        s = slugify(p["n"] + (" " + ys[0] if ys else ""))
        if s in used or not s:
            s = f"{s}-{k}"
        used.add(s)
        slugs[k] = s
    for a, c in list(SAME.items()):
        if c not in slugs:   # hlavní osoba je zástupná (bez jména) nebo chybí – alias nemá kam ukazovat
            print(f"POZOR: SAME {a} -> {c} – osoba {c} je zástupná nebo chybí, alias vynechávám (oprav data/osoby.py)")
            del SAME[a]
            continue
        slugs[a] = slugs[c]
    aliases_of = {}
    for a, c in SAME.items():
        aliases_of.setdefault(c, []).append(a)

    def line_of(k):
        g = gen(k)
        return k >> (g - 3) if g >= 3 else None

    people = {}
    for k, p in sorted(P.items()):
        if k not in slugs or k in SAME:
            continue
        path, c = [], k
        while c >= 1:
            path.append(slugs.get(c))
            c //= 2
        people[slugs[k]] = dict(
            k=k, slug=slugs[k], name=p["n"], y=p.get("y", ""), years=years(p.get("y")), st=p.get("st", "unk"),
            status=STATUS.get(p.get("st"), ""), gen=gen(k), sex="M" if k == 1 and p.get("sex", "M") == "M" or k > 1 and k % 2 == 0 else "F",
            rel=relation(k), line=line_of(k), facts=p.get("f", []), note=p.get("note", ""), records=[r for r in p.get("r", []) if r in recs],
            father=slugs.get(2 * k), mother=slugs.get(2 * k + 1),
            fatherUnknown=(2 * k in P and placeholder(P[2 * k])), motherUnknown=(2 * k + 1 in P and placeholder(P[2 * k + 1])),
            child=slugs.get(k // 2) if k > 1 else None, spouse=slugs.get(k ^ 1) if k > 1 else None,
            family=None, ownFamily=None, path=path,
            side=[dict(name=s["n"], text=s.get("t", ""), records=[r for r in s.get("r", []) if r in recs]) for s in SIDE if s["k"] == k],
            docs=[dict(img=d["img"], caption=d.get("popis", "")) for d in docs_cfg if k in d.get("osoby", [])],
            children=[slugs[c] for c in [k // 2] + [a // 2 for a in aliases_of.get(k, [])] if k > 1 and c in slugs],
            also=[dict(k=a, rel=relation(a), line=line_of(a), child=slugs.get(a // 2)) for a in aliases_of.get(k, [])],
        )
        if aliases_of.get(k):
            for a in aliases_of[k]:
                people[slugs[k]]["records"] = list(dict.fromkeys(people[slugs[k]]["records"] + [r for r in P.get(a, {}).get("r", []) if r in recs]))
            people[slugs[k]]["facts"] = [f for f in people[slugs[k]]["facts"] if not f.startswith("TÁŽ OSOBA")]

    families = {}
    for k in sorted(P):
        f, m = 2 * k, 2 * k + 1
        if k not in slugs or k in SAME or (f not in slugs and m not in slugs):
            continue
        fs, ms = slugs.get(f), slugs.get(m)
        fid = "-a-".join(x for x in (fs, ms) if x) if fs and ms else (fs or ms) + "-rodina"
        surname = ((P[m]["n"].split() or [""])[-1] if m in P else "").strip("()?")   # i zástupná matka bez jména
        mfacts = [x for x in P.get(f, {}).get("f", []) + P.get(m, {}).get("f", []) if x.startswith("×")]
        marriage = [x for x in mfacts if surname and surname[:5] in x] or mfacts
        frec = P.get(f, {}).get("r", []) + P.get(m, {}).get("r", [])
        child_rec = [r for r in P[k].get("r", []) if r in recs and recs[r]["kind"] == "N"]
        rlist = [r for r in dict.fromkeys(frec) if r in recs and recs[r]["kind"] == "O"] + child_rec
        if fid in families:   # stejný pár potkán dvakrát (předek v rodokmenu vícekrát) – jedna rodina, víc dětí
            fam = families[fid]
            fam["children"].append(slugs[k])
            fam["records"] = list(dict.fromkeys(fam["records"] + rlist))
            fam["side"] += people[slugs[k]]["side"]
        else:
            families[fid] = dict(id=fid, father=fs, mother=ms, fatherUnknown=f in P and placeholder(P[f]),
                                 child=slugs[k], children=[slugs[k]], marriage=marriage, records=rlist,
                                 line=line_of(f) if f in P else line_of(m), gen=gen(f), side=list(people[slugs[k]]["side"]))
        people[slugs[k]]["family"] = fid
        for x in (fs, ms):
            if x:
                people[x]["ownFamily"] = fid

    living, dnes_branches, sib_cards = build_living(ZIJICI, P, SAME, slugs, people, families, docs_cfg, cfg)
    add_partners(ns.get("PARTNERI", []), slugs, living, docs_cfg, people, families)
    relation_words = osloveni(ns.get("OSLOVENI", []), slugs, living)

    refs = {}
    for s, p in people.items():
        for r in p["records"] + [r for e in p["side"] for r in e["records"]]:
            refs.setdefault(r, []).append(s)
    hl = jload("zvyrazneni.json", {})
    prep = jload("prepisy.json", {})
    records = []
    for key, r in recs.items():
        r = dict(r)
        r["boxes"] = hl.get(key, {}).get("boxes", [])
        tr = prep.get(key, {})
        r["orig"], r["cs"] = tr.get("orig", ""), tr.get("cs", "")
        r["kindName"] = KINDS.get(r["kind"], r["kind"])
        r["people"] = list(dict.fromkeys(refs.get(key, [])))
        records.append(r)

    lines = {}
    for k, (name, desc) in sorted(LINES.items()):
        if k not in LINE_COLORS:
            continue
        members = [(p["k"], p) for p in people.values() if p["line"] == k]
        members += [(a["k"], p) for p in people.values() for a in p["also"] if a["line"] == k]
        members.sort(key=lambda x: x[0])
        ls = slugify(name)
        if ls in lines:   # dva rody stejného jména (např. Novákové z obou stran) – jinak by jeden tiše zmizel
            print(f"POZOR: rody {lines[ls]['k']} a {k} mají stejný název „{name}“ – rozliš je v LINES (data/osoby.py)")
            ls = f"{ls}-{k}"
        lines[ls] = dict(k=k, slug=ls, name=name, desc=desc, color=LINE_COLORS[k],
                                    root=slugs.get(k), people=[p["slug"] for _, p in members],
                                    gens={p["slug"]: gen(kk) for kk, p in members})
    lines = {s: l for s, l in lines.items() if l["root"]}
    for p in people.values():
        p["lineSlug"] = next((l["slug"] for l in lines.values() if l["k"] == p["line"]), None)

    places = []
    for name, e in jload("mista.json", {}).items():
        if "lat" not in e:
            continue
        rx = re.compile(e.get("re") or re.escape(name))
        hits = [p for p in people.values() if zil_v(vlastni_text(p["facts"], p["sex"] == "M"), rx, cfg.get("mapa_fary") is not False)]
        byline = {}
        for p in sorted(hits, key=lambda p: p["k"]):
            byline.setdefault(p["line"] or 0, []).append(p["slug"])
        if e.get("hypoteza"):
            byline = {e.get("rod", 0): []}
        if not byline:
            continue
        yrs = [int(y) for p in hits for y in re.findall(r"\b1[4-9]\d\d\b", p["y"] or "")]
        places.append(dict(name=name, lat=e["lat"], lon=e["lon"], lines=[dict(k=k, people=v) for k, v in sorted(byline.items())],
                           years=[min(yrs), max(yrs)] if yrs else None, hypothesis=bool(e.get("hypoteza"))))

    known = [p for p in people.values() if p["k"] > 1]
    stats = dict(ancestors=len(known), documented=sum(p["st"] == "doc" for p in known), records=len(records),
                 generations=max(p["gen"] for p in people.values()) + 1)
    hypotheses = [dict(line=h.get("rod"), title=h.get("nadpis", "Hypotéza"), text=h.get("text", ""),
                       items=[dict(name=x[0], text=x[1]) for x in h.get("polozky", [])
                              if isinstance(x, (tuple, list)) and len(x) == 2],
                       records=[r for r in h.get("zaznamy", []) if r in recs])
                  for h in ns["HYPOTEZY"] if isinstance(h, dict)]   # jiný zápis hlásí kontrola.py

    has_story = os.path.exists(os.path.join(DATA, "pribeh.md"))
    public_cfg = {k: v for k, v in cfg.items() if k != "prihlaseni"}
    public_cfg["maPribeh"] = has_story
    site = dict(config=public_cfg, places=places, root=slugs[1], aliases={a: slugs[a] for a in SAME}, people=people,
                families=families, records=records, lines=lines,
                living=living, relationWords=relation_words, dnes=dict(branches=dnes_branches), siblings=sib_cards, memories=memories(slugs, living), context=context(),
                issues=[dict(title=i, text="") if isinstance(i, str) else dict(title=i[0], text=i[1]) for i in ISSUES
                        if isinstance(i, str) or (isinstance(i, (tuple, list)) and len(i) == 2)],   # jiné hlásí kontrola.py
                stats=stats, hypotheses=hypotheses,
                docs=[dict(img=d["img"], caption=d.get("popis", ""), people=[slugs[k] for k in d.get("osoby", []) if k in slugs],
                           **({"houses": d["domy"]} if d.get("domy") else {}))   # fotka domu: i na jeho kartě
                      for d in docs_cfg if os.path.exists(os.path.join(VYREZY, d["img"] + ".jpg"))])
    enrich_for_new_web(site, P, slugs, SAME, ZIJICI, recs)
    add_dates(site, slugs)

    write(os.path.join(WEB, "src", "data", "site.json"), json.dumps(scrub(site), ensure_ascii=False, indent=1))
    gen_dir = os.path.join(WEB, "src", "generated")
    # Výzkumný deník (data/research_log.md) na web nejde: stránka /denik/ zrušena (deník je pracovní, jmenuje i cizí lidi), starý výstup se maže
    stale_diary = os.path.join(gen_dir, "denik.md")
    if os.path.exists(stale_diary):
        os.remove(stale_diary)
    for src, dst in (("archivni_dotazy.md", "dotazy.md"), ("zajimavosti.md", "zajimavosti.md")):
        path = os.path.join(DATA, src)
        text = open(path, encoding="utf-8-sig").read() if os.path.exists(path) else ""
        write(os.path.join(gen_dir, dst), strip_comments(re.sub(r"^# .*\n", "", text, count=1)))
    story = os.path.join(DATA, "pribeh.md")
    write(os.path.join(gen_dir, "pribeh.md"), strip_comments(open(story, encoding="utf-8-sig").read()) if has_story else "---\ntitle: Příběh\nlead: ''\n---\n")
    # další rodové příběhy: data/pribeh_<jmeno>.md -> stránka /pribehy/<jmeno>/
    extra_stories = sorted(f for f in os.listdir(DATA) if re.fullmatch(r"pribeh_[a-z0-9-]+\.md", f))
    for f in os.listdir(gen_dir):
        if re.fullmatch(r"pribeh_[a-z0-9-]+\.md", f) and f not in extra_stories:
            os.remove(os.path.join(gen_dir, f))
    for f in extra_stories:
        write(os.path.join(gen_dir, f), strip_comments(open(os.path.join(DATA, f), encoding="utf-8-sig").read()))
    # Jak se žilo: data/jak_se_zilo_<slug>.md -> stránka /pribehy/jak-se-zilo/<slug>/
    lived = sorted(f for f in os.listdir(DATA) if re.fullmatch(r"jak_se_zilo_[a-z0-9-]+\.md", f))
    for f in os.listdir(gen_dir):
        if re.fullmatch(r"jak_se_zilo_[a-z0-9-]+\.md", f) and f not in lived:
            os.remove(os.path.join(gen_dir, f))
    for f in lived:
        write(os.path.join(gen_dir, f), strip_comments(open(os.path.join(DATA, f), encoding="utf-8-sig").read()))

    hrefs = os.path.join(gen_dir, "fan_hrefs.json")
    json.dump({k: f"/osoba/{s}/" for k, s in slugs.items()}, open(hrefs, "w", encoding="utf-8", newline="\n"))
    subprocess.run([sys.executable, "-I", "-X", "utf8", os.path.join(TOOLS, "fan_chart.py"),
                    os.path.join(gen_dir, "fan.svg"), "--web", hrefs], check=True, capture_output=True)

    gated = login_files(cfg)

    # Čisté snímky prohlížeče dělá až web/scripts/scans.mjs (npm run data). Kdo web sestaví jen z tohoto exportu, nesmí
    # zveřejnit snímek, který mezitím z dat vyřadil nebo ořízl; bez scans.json ukáže web výřez s rámečkem.
    shutil.rmtree(os.path.join(WEB, "public", "img", "z"), ignore_errors=True)
    if os.path.exists(os.path.join(gen_dir, "scans.json")):
        os.remove(os.path.join(gen_dir, "scans.json"))

    copied = 0
    # rámečky už nakreslené do public/zdroje (klíč → rámečky): překreslit jen snímky, jejichž rámečky se změnily.
    # Dřív se po každé změně data/zvyrazneni.json (každý ramecek.py) překreslovaly všechny plné snímky s rámečky
    # (stovky velkých skenů přes ImageMagick, export trval minuty). Evidence je mimo public/, na web nejde.
    nakresleno_json = os.path.join(WEB, ".ramecky_zdroju.json")
    try:
        nakresleno = json.load(open(nakresleno_json, encoding="utf-8"))
    except (OSError, ValueError):
        nakresleno = None
    if not isinstance(nakresleno, dict):
        nakresleno = None   # evidence chybí, je poškozená nebo cizí: první běh, rozhoduje čas změny zvyrazneni.json
    prvni_evidence = nakresleno is None
    nakresleno = nakresleno or {}
    zv = os.path.join(DATA, "zvyrazneni.json")
    hl_mtime = os.path.getmtime(zv) if os.path.exists(zv) else 0
    try:
        for sub, src_dir in (("img", VYREZY), ("zdroje", ZDROJE)):
            dst_dir = os.path.join(WEB, "public", sub)
            os.makedirs(dst_dir, exist_ok=True)
            keys = list(recs) + [d["img"] for d in docs_cfg] + ([cfg["uvod"]["foto"]] if cfg.get("uvod", {}).get("foto") else [])
            for f in os.listdir(dst_dir):   # obrázek vyřazený z dat nesmí na webu zůstat
                if f.endswith(".jpg") and (f[:-4] not in keys or not os.path.exists(os.path.join(src_dir, f))):
                    os.remove(os.path.join(dst_dir, f))
            for key in keys:
                src = os.path.join(src_dir, key + ".jpg")
                dst = os.path.join(dst_dir, key + ".jpg")
                if not os.path.exists(src):
                    continue
                boxes = hl.get(key, {}).get("boxes", []) if sub == "zdroje" else []
                stale = not os.path.exists(dst) or os.path.getmtime(src) > os.path.getmtime(dst)
                if sub == "zdroje" and not stale:
                    # bez evidence nevíme, co je nakresleno: jako dřív rozhoduje, zda se zvyrazneni.json změnilo po snímku
                    stale = (bool(boxes) and hl_mtime > os.path.getmtime(dst)) if prvni_evidence \
                        else nakresleno.get(key, []) != boxes
                hotovo = True
                if stale:
                    if not (boxes and draw_boxes(src, dst, boxes, os.path.join(VYREZY, key + ".jpg"))):
                        shutil.copy2(src, dst)
                        hotovo = not boxes   # rámeček nešel nakreslit (chybí ImageMagick, výřez): příště znovu
                    copied += 1
                if sub == "zdroje":
                    nakresleno[key] = boxes if hotovo else None
    finally:   # i po pádu uložit, co už je hotové; zápis přes dočasný soubor, aby nezůstala půlka
        tmp = nakresleno_json + ".tmp"
        write(tmp, json.dumps(nakresleno, ensure_ascii=False, sort_keys=True))
        os.replace(tmp, nakresleno_json)
    print(f"{len(people)} osob, {len(families)} rodin, {len(records)} zápisů, {len(lines)} rodů, {len(places)} míst; "
          f"zkopírováno {copied} obrázků; přihlášení "
          + (('zapnuté' if gated else 'VYPNUTÉ (web je otevřený)') if os.path.exists(os.path.join(WEB, "prihlaseni.sablona.html"))
             else "řeší brána web/brana/worker.js (klíče jen v Cloudflare)"))

    # odkazy v textech, které nikam nevedou (adresa osoby se změní třeba doplněním roku narození: jan-novak → jan-novak-1798)
    targets = dict(osoba=set(people) | set(living), zdroj=recs, rod=lines, rodina=families)   # žijící mají /osoba/ taky
    texts = {f: open(os.path.join(gen_dir, f), encoding="utf-8").read() for f in ("pribeh.md", "zajimavosti.md", *extra_stories, *lived)}
    texts["web.json"] = json.dumps(cfg, ensure_ascii=False)
    texts["osoby.py (hypotézy)"] = json.dumps(hypotheses, ensure_ascii=False)
    broken = [(f, m.group(0)) for f, t in texts.items()
              for m in re.finditer(r"/(osoba|zdroj|rod|rodina)/([^/\s)\"'#?<>\]]+)", t) if m.group(2) not in targets[m.group(1)]]
    for f, link in dict.fromkeys(broken):
        print(f"POZOR: nefunkční odkaz {link}/ v {f} – oprav ho (adresy stránek jsou ve web/src/data/site.json)")


if __name__ == "__main__":
    main()

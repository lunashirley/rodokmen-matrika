"""Kdy co přibylo : den, kdy se položka poprvé objevila v gitu, a opravy jmen a stavů u osob.

Volá ho tools/export_web.py po rozšířeném exportu. Nic se nevede ručně: jeden `git log` přes šest datových souborů
najde commity, jeden `git cat-file --batch` vrátí všechny jejich verze, každá verze se načte celá (osoby.py přes
exec, ostatní jako JSON) a porovná s předchozí. Bez gitu nebo mimo repozitář export pokračuje bez dat.

Co přibude v site.json:
  added: "YYYY-MM-DD"   u people[slug], living[slug], records[], docs[] (i people[].docs a living[].docs),
                        houses.domy[], timeline.events[] a memories[]: den commitu, ve kterém se položka objevila poprvé.
                        Dům se stavem „cekame“ (hledáno, nenalezeno) se nepočítá, přibude v den, kdy se najde.
                        Položka, která v gitu ještě není (rozpracované kolo), dostane den exportu.
  changes[] {date, slug, field, from, to}
                        opravy u osob: field "name" (jméno n; u žijících ne, staré jméno by zůstalo na webu) nebo "status" (stav doložení st,
                        jen předci). Porovnává se stav na konci dne s posledním známým stavem osoby, takže den
                        přidání ani změna tam a zpět během jednoho dne se nepočítá.
  novinky {den: {cs, sk, en}}
                        jedna lidská věta ke dni z data/novinky.json, když ten soubor existuje (píše ji koordinátor
                        při nasazení: {"2026-11-13": {"cs": "…", "en": "…"}}); stránka funguje i bez něj.

Identita položek: osoba = Kekulé číslo (žijící = id v ZIJICI; zástupná „otec neuveden“ a čísla v SAME se
nepočítají), zápis = klic, fotka nebo dokument = img, dům = id, karta časové osy = nadpis (karty nemají id, takže
přejmenovaná karta se tváří jako nová). Přejmenovaný klíč zápisu nebo fotky se taky tváří jako nový.
Ukázka má místo historie data/ukazka_pridano.json ({druh: {id: den}}); skutečný projekt ho nemá.
Test: python -I -X utf8 -m pytest tests/export/test_export_pridano.py
"""
import datetime, json, os, subprocess

FILES = ("data/osoby.py", "data/zaznamy.json", "data/dokumenty.json", "data/domy.json", "data/casova_osa.json",
         "data/vzpominky.json")
KINDS = ("people", "living", "records", "docs", "houses", "events", "memories")


def _git(root, args, stdin=None):
    r = subprocess.run(["git", "-C", root, "-c", "core.quotepath=off", *args], input=stdin, capture_output=True, timeout=120)
    if r.returncode != 0:
        msg = r.stderr.decode("utf-8", "replace").strip().splitlines()
        raise RuntimeError(msg[-1] if msg else f"git {args[0]} selhal")
    return r.stdout


def versions(root):
    """Každá verze datových souborů v historii, od nejstarší: [(den, cesta, text nebo None = soubor smazán)]."""
    log = _git(root, ["log", "--reverse", "--format=%x01%H %cs", "--name-only", "--", *FILES]).decode("utf-8")
    pairs = []
    for block in log.split("\x01")[1:]:
        lines = [x.strip() for x in block.splitlines() if x.strip()]
        sha, day = lines[0].split()
        pairs += [(sha, day, p) for p in lines[1:] if p in FILES]
    if not pairs:
        return []
    raw = _git(root, ["cat-file", "--batch"], "".join(f"{s}:{p}\n" for s, _, p in pairs).encode())
    out, pos = [], 0
    for _, day, path in pairs:
        nl = raw.index(b"\n", pos)
        head = raw[pos:nl].split()
        pos = nl + 1
        if head[-1] == b"missing":
            out.append((day, path, None))
            continue
        size = int(head[2])
        out.append((day, path, raw[pos:pos + size].decode("utf-8", "replace")))
        pos += size + 1
    return out


def _placeholder(p):   # stejné pravidlo jako placeholder() v export_web.py: takové osoby web nemá
    n = p.get("n", "")
    return n.startswith(("otec neuveden", "matka neuvedena")) or n in ("", "?")


def items(path, text):
    """Co obsahuje jedna verze souboru: {druh: {id: hodnota}}; u osob hodnota (jméno, stav), jinak None."""
    if path.endswith(".py"):
        ns = {}
        exec(compile(text, path, "exec"), ns)
        same = ns.get("SAME") or {}
        people = {k: (p.get("n", ""), p.get("st", "unk")) for k, p in (ns.get("P") or {}).items()
                  if isinstance(p, dict) and not _placeholder(p) and k not in same}
        living = {z["id"]: (z.get("n", ""), None) for z in ns.get("ZIJICI") or [] if isinstance(z, dict) and z.get("id")}
        return {"people": people, "living": living}
    d = json.loads(text)
    if path.endswith("zaznamy.json"):
        return {"records": {z["klic"]: None for z in d if isinstance(z, dict) and z.get("klic")}}
    if path.endswith("dokumenty.json"):
        return {"docs": {z["img"]: None for z in d if isinstance(z, dict) and z.get("img")}}
    if path.endswith("domy.json"):
        return {"houses": {h["id"]: None for h in d.get("domy", []) if isinstance(h, dict) and h.get("id") and h.get("stav") != "cekame"}}
    if path.endswith("vzpominky.json"):
        return {"memories": {m["id"]: None for m in d.get("vzpominky", []) if isinstance(m, dict) and m.get("id")}}
    if path.endswith("casova_osa.json"):
        return {"events": {u["nadpis"]: None for u in d.get("udalosti", []) if isinstance(u, dict) and u.get("nadpis")}}
    return {}


def history(root, today=None):
    """Dny prvního výskytu a opravy u osob z historie gitu a z pracovní kopie (ta má den `today`).

    Vrací {druh: {id: den}, "changes": [{date, kind, id, field, from, to}]}; vyhodí výjimku, když git nejde."""
    today = today or datetime.date.today().isoformat()
    vs = versions(root)
    for p in FILES:   # rozpracované změny, které ještě nejsou v commitu
        f = os.path.join(root, *p.split("/"))
        if os.path.exists(f):
            with open(f, encoding="utf-8") as fh:
                vs.append((max(today, vs[-1][0]) if vs else today, p, fh.read()))
    first = {k: {} for k in KINDS}
    eod = {}   # den → osoby a žijící podle poslední verze osoby.py toho dne
    for day, path, text in vs:
        if text is None:
            continue
        try:
            found = items(path, text)
        except Exception:   # noqa: BLE001 – rozbitá verze v historii: další verze ji dožene
            continue
        for kind, ids in found.items():
            for i in ids:
                first[kind].setdefault(i, day)
        if path.endswith(".py"):
            eod[day] = found
    changes, last = [], {}
    for day in sorted(eod):
        for kind in ("people", "living"):
            for i, (name, st) in eod[day][kind].items():
                was = last.get((kind, i))
                if was:
                    if was[0] != name:
                        changes.append(dict(date=day, kind=kind, id=i, field="name", **{"from": was[0], "to": name}))
                    if kind == "people" and was[1] != st:
                        changes.append(dict(date=day, kind=kind, id=i, field="status", **{"from": was[1], "to": st}))
                last[(kind, i)] = (name, st)
    return dict(first, changes=changes)


def pridej(site, slugs, root, today=None):
    """Zapíše dny přidání a opravy do site (viz docstring modulu). slugs: Kekulé → slug, i čísla ze SAME."""
    demo = os.path.join(root, "data", "ukazka_pridano.json")
    try:
        if os.path.exists(demo):   # ukázka nemá historii v gitu, dny má zapsané
            with open(demo, encoding="utf-8") as f:
                h = dict({k: {} for k in KINDS}, changes=[], **json.load(f))
            print("„Co přibylo“ má dny z ukázky (data/ukazka_pridano.json); u vlastní rodiny ten soubor smaž.")
        else:
            h = history(root, today)
    except Exception as e:   # noqa: BLE001 – web bez dat přidání je pořád web
        print(f"POZOR: data „Co přibylo“ z gitu chybí ({type(e).__name__}: {e}); web se postaví bez nich.")
        return
    by_slug = {}
    for k, day in h["people"].items():   # osoba vedená dřív pod jiným číslem (dnes v SAME): platí nejstarší den
        s = slugs.get(k)
        if s and (s not in by_slug or day < by_slug[s]):
            by_slug[s] = day
    for s, p in site.get("people", {}).items():
        if s in by_slug:
            p["added"] = by_slug[s]
    for z in site.get("living", {}).values():
        if z.get("id") in h["living"]:
            z["added"] = h["living"][z["id"]]
    for r in site.get("records", []):
        if r.get("key") in h["records"]:
            r["added"] = h["records"][r["key"]]
    docs = list(site.get("docs", []))
    for group in ("people", "living"):
        for x in site.get(group, {}).values():
            docs += x.get("docs") or []
    for d in docs:
        if d.get("img") in h["docs"]:
            d["added"] = h["docs"][d["img"]]
    for m in site.get("memories", []):
        if m.get("id") in h["memories"]:
            m["added"] = h["memories"][m["id"]]
    for x in (site.get("houses") or {}).get("domy", []):
        if x.get("id") in h["houses"]:
            x["added"] = h["houses"][x["id"]]
    events = (site.get("timeline") or {}).get("events", [])
    osa_path = os.path.join(root, "data", "casova_osa.json")
    if events and os.path.exists(osa_path):
        with open(osa_path, encoding="utf-8") as f:
            raw = json.load(f).get("udalosti", [])
        for e, u in zip(events, raw):   # export_struktura.py převádí karty jednu po druhé, ve stejném pořadí
            if u.get("nadpis") in h["events"]:
                e["added"] = h["events"][u["nadpis"]]
    out = []
    for c in h["changes"]:
        s = None if c["kind"] == "living" else slugs.get(c["id"])
        if s in site.get("people", {}) and not (c["field"] == "name" and site["people"][s].get("living")):
            out.append(dict(date=c["date"], slug=s, field=c["field"], **{"from": c["from"], "to": c["to"]}))
    site["changes"] = sorted(out, key=lambda c: c["date"], reverse=True)
    notes = os.path.join(root, "data", "novinky.json")
    if os.path.exists(notes):
        with open(notes, encoding="utf-8") as f:
            site["novinky"] = {d: v for d, v in json.load(f).items() if isinstance(v, dict)}

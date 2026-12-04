"""Rozšířený export pro nový web (redesign „Matrika“, listopad 2026): strukturovaná pole navíc v site.json.

Volá ho tools/export_web.py těsně před zápisem site.json. **Jen přidává** pole a klíče, nic stávajícího
nemění ani nemaže, takže současný web ve web/ funguje dál. Nový web přestane luštit české řetězce
(„* asi 1845 (26 let při sňatku)“) a čte hotové údaje. Kontrola: python -I -X utf8 -m pytest tools/test_export_struktura.py

Smlouva (co přibude v site.json, schemaVersion 2):

  Datum   {y, m?, d?, q, y2?, uncertain?}   q: exact | approx (asi, kolem) | range (mezi … a …, 1851/52)
                                            | before (před) | after (po); uncertain = „(?)“ ve čtení
  Událost {type, date?, years?, yearsApprox?, place?, placeName?, placeUncertain?, house?, partner?, nth?,
           text, notes?, sourceKind?, record?, raw}
          type: birth | baptism | marriage | death | burial | residence | origin | occupation | other
          place = slug místa z places[] (jen místa z data/mista.json); placeName = jméno místa mimo mapu
          („Nová Ves“); placeUncertain = „(?)“ za místem; house = číslo domu (int), jen hned za místem
          years = roky v závorce bez data („hajný (1922)“ → [1922]); notes = ostatní závorky
          partner {name, slug?, uncertain?} jen u sňatku (slug jen u manžela/manželky ze stromu);
          nth = kolikátý sňatek („(2.)“); sourceKind: family | grave
          record = klíč zápisu z records[], který událost dokládá (stejný druh, rok ±1)
          text = zbytek věty; u narození, křtu, sňatku, úmrtí a pohřbu bez data, místa a domu
  people[slug] += role (self | ancestor), living, given, surname, knownAs?, nameNote?, nameUncertain,
          events[], birth?, death? ({date, place?, house?, record?, note?, via?}),
          lifeEst {from, to, fromQ (birth | approx | estimate), toQ (death | approx | before | after | range
          | living | lastSeen)}, attested[] {y, kind, record?} (kind „record“ = osoba je v zápisu zmíněná,
          třeba i jako zemřelá), presence[] {place, y, kind, house?}
  living[slug] += given, surname, birthSurname?
  families[id] += wedding {date?, place?, house?}
  records[] += y, when (Datum), place (slug farnosti), source {archive, fond, portal, volume, sign, inv,
          book, parish, frame, url, folio?, read?}, lines[] (rody osob v zápisu)
          kind G = gruntovní kniha: folio = list v knize, read = sken (čteno na skenu) | opis (jen z opisu)
  lines[slug] += grand (Kekulé prarodiče 4–7), tone (deep | light)
  places[] += slug, people[] (všichni z místa), houses[] {cp, id?, state?}
  docs[] += id;  issues[] += id, people[];  hypotheses[] += people[]
  viewers[]     kdo si může vybrat „Kdo jsi?“: {id, slug, kind (a = předek, l = žijící), given, knownAs?, sex,
                minor, anchors [{k, depth}], partnerOf?}. Vztah k předkovi A, který je v podstromu kotvy k:
                generací nad divákem = gen(A) − gen(k) + depth. Bez kotev (partner) = jen přes partnera.
  zajimavosti[] {id, title, year?, yearTo?, text (markdown), people[]}
  timeline {eras [{id, name, from, to, color}], events [...]}, houses, names: data/casova_osa.json,
          domy.json, koreny.json s odkazy přes slug: „{244}“ → „{josef-dolezal}“, „{244@}“ → „{josef-dolezal@}“
          (@ = s věkem v den události), u každého „k“ přibude „slug“, u každé „obec“ „place“, events[] dostanou
          date a people[].
  schemaVersion 2

Odkazy na osoby v textech (issues, hypotézy, zajímavosti) hledá PeopleFinder: odkazy /osoba/…/, čísla „(32)“
za jménem a dvojice jméno + příjmení (i skloňované). Víc kandidátů = rozhodne rok narození v závorce za
jménem, pak rok příběhu; jinak se odkaz nepřidá (raději žádný odkaz než špatný).
"""
import json, os, re, unicodedata

TRADES = {
    "pasekář", "pasekářka", "půlpasekář", "domkář", "domkářka", "zahradník", "podruh", "podruhyně", "čtvrtník",
    "pololáník", "láník", "výměnkář", "výminkář", "rolník", "rolnice", "nádeník", "nádenice", "sedlák", "selka",
    "kovář", "podsedník", "lesní", "arcibiskupský", "nadhajný", "hajný", "vojín", "muzikant", "slévač", "dělník",
    "dělnice", "řezník", "hofer", "chalupník", "mlynář", "tkadlec", "krejčí", "švec", "učitel", "učitelka",
    "hostinský", "kočí", "čeledín", "děvečka", "služka", "obchodník", "truhlář", "kolář", "tesař", "zedník",
    "horník", "hutník", "zahradnice", "úředník", "úřednice", "strojník", "zámečník", "pekař", "kominík",
}
ROMAN = {r: n for n, r in enumerate("I II III IV V VI VII VIII IX X XI XII".split(), 1)}
_ONE = (r"(?:(?P<d>\d{1,2})\.\s*(?P<m>\d{1,2})\.\s*|(?P<ms>\d{1,2})/(?=\d{4})|(?P<mr>XII|XI|X|IX|VIII|VII|VI|V|IV|III|II|I)\s+)?"
        r"(?P<y>\d{4})(?:/(?P<yy>\d{2,4})\b)?")
ONE = re.compile(_ONE)
QUAL = re.compile(r"(?P<q>asi|kolem|před|po|nejpozději|nejdříve)\s+")
BETWEEN = re.compile(r"mezi\s+(?P<a>\d{4})\s+a\s+(?P<b>\d{4})")
UNSURE = re.compile(r"\s*\(\?\)")
YEARS_PAREN = re.compile(r"\((?:asi\s+)?(\d{4}(?:\s*,\s*\d{4})*)\)")


def slugify(text):
    t = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", "-", t).strip("-")


def fold(text):
    t = unicodedata.normalize("NFD", text or "")
    return "".join(c for c in t if not unicodedata.combining(c)).lower()


# ---------------------------------------------------------------- dates

def parse_date(s):
    """Datum na začátku textu → (datum, zbytek). Bez data na začátku vrací (None, s)."""
    s = s.lstrip()
    m = BETWEEN.match(s)
    if m:
        date = dict(y=int(m["a"]), y2=int(m["b"]), q="range")
        rest = s[m.end():]
    else:
        q = None
        mq = QUAL.match(s)
        body = s[mq.end():] if mq else s
        m = ONE.match(body)
        if not m:
            return None, s
        if mq:
            q = {"asi": "approx", "kolem": "approx", "před": "before", "nejpozději": "before",
                 "po": "after", "nejdříve": "after"}[mq["q"]]
        date = dict(y=int(m["y"]))
        month = m["m"] or m["ms"] or (ROMAN[m["mr"]] if m["mr"] else None)
        if month:
            date["m"] = int(month)
        if m["d"]:
            date["d"] = int(m["d"])
        if m["yy"]:   # 1851/52 = jeden z těch dvou roků
            yy = m["yy"]
            date["y2"] = int(str(date["y"])[: 4 - len(yy)] + yy)
            q = q or "range"
        date["q"] = q or "exact"
        rest = body[m.end():]
    mu = UNSURE.match(rest)
    if mu:
        date["uncertain"] = True
        rest = rest[mu.end():]
    return date, rest


def parse_years_field(y):
    """Pole y z osoby („1850–1910“, „asi 1720 – před 1785“, „* 1931“, „?“) → (narození, úmrtí)."""
    y = (y or "").strip()
    if not y or y == "?":
        return None, None
    if y.startswith("*"):
        return parse_date(y[1:])[0], None
    if y.startswith("†"):
        return None, parse_date(y[1:])[0]
    head, dash, tail = y.partition("–")
    birth = None if head.strip() in ("", "?") else parse_date(head)[0]
    death = None if not dash or tail.strip() in ("", "?") else parse_date(tail)[0]
    return birth, death


# ---------------------------------------------------------------- facts → events

def _strip_parens(text):
    """Vyjme závorky kromě „(?)“: roky „(1858, 1883)“ zvlášť, ostatní jako poznámky.
    Vrací (text, roky, poznámky, roky_jsou_přibližné)."""
    years, notes, approx = [], [], []

    def take(m):
        inner = m.group(1).strip()
        if inner == "?":
            return m.group(0)
        if YEARS_PAREN.fullmatch("(" + inner + ")"):
            years.extend(int(x) for x in re.findall(r"\d{4}", inner))
            if inner.startswith("asi"):
                approx.append(True)
        else:
            notes.append(inner)
        return ""

    out = re.sub(r"\s*\(((?:[^()]|\([^()]*\))*)\)", take, text)
    return re.sub(r"\s{2,}", " ", out).strip(" ,;"), years, notes, bool(approx)


def _source_kind(notes):
    joined = " ".join(notes)
    if re.search(r"náhrob|hrob", joined):
        return "grave"
    if re.search(r"rodin|maminka|sešit|tatínek|babička", joined):
        return "family"
    return None


class Places:
    """Místa z data/mista.json: rozpoznání v textu (pole „re“) a slug."""

    def __init__(self, mista):
        self.items = [(name, re.compile(e.get("re") or re.escape(name)), slugify(name))
                      for name, e in mista.items() if "lat" in e]
        self.by_name = {name: slug for name, _, slug in self.items}

    def find(self, text):
        """(začátek, konec, slug) celého názvu v textu, i skloňovaného a víceslovného („v Ústí nad
        Orlicí“ → „Ústí nad Orlicí“, „z Horní Branné“ → „Horní Branné“), nebo None."""
        text = text or ""
        best = None
        for name, rx, slug in self.items:
            m = rx.search(text)
            if not m:
                continue
            start, end = m.start(), m.end()
            words = name.split()
            ws = re.compile(r"\w+(?:-\w+)*" if "-" in name else r"\w+")   # „v Brně-Židenicích“ celé
            # začátek slova, ve kterém vzor začíná, a slova názvu před ním („Horní“ u vzoru „Bran“)
            while start > 0 and text[start - 1].isalnum():
                start -= 1
            first_hit = next((i for i, w in enumerate(words) if fold(w)[:3] == fold(text[start:start + 3])), 0)
            for w in reversed(words[:first_hit]):
                mp = re.search(r"(\w+)\s+$", text[:start])
                if not mp or fold(mp.group(1))[:3] != fold(w)[:3]:
                    break
                start = mp.start(1)
            end = ws.match(text, m.start()).end() if ws.match(text, m.start()) else m.end()
            for w in words[first_hit + 1:]:   # další slova názvu, jen když opravdu následují
                mw = re.compile(r"\s+(\w+)").match(text, end)
                if not mw or fold(mw.group(1))[:3] != fold(w)[:3]:
                    break
                end = mw.end()
            if best is None or (start, -(end - start)) < (best[0], -(best[1] - best[0])):
                best = (start, end, slug)
        return best


def _cut_place(text, hit):
    """Vyjme nalezené místo i s předložkou před ním („narozen v Pardubicích“ → „narozen“)."""
    before = re.sub(r"(?:^|\s)(?:v|ve|na|do|u|z|ze)\s*$", "", text[:hit[0]])
    after = text[hit[1]:].lstrip()
    return (before.rstrip() + ("" if after[:1] in ",.;:)" else " ") + after).strip()


def parse_fact(raw, places):
    s = raw.strip()
    ev = dict(type="other", raw=raw)
    sym = s[:1]
    body = s
    if sym in "*×†":
        ev["type"] = {"*": "birth", "×": "marriage", "†": "death"}[sym]
        body = s[1:].strip()
        if ev["type"] == "birth":
            body = re.sub(r"^a\s+křest\s+", "", body)
    else:
        first = re.sub(r"[^\wáčďéěíňóřšťúůýž]", "", s.split()[0].lower()) if s.split() else ""
        if re.match(r"(pokřt|křest)", first):
            ev["type"], body = "baptism", re.sub(r"^\S+\s*", "", s)
        elif first.startswith("pohřb"):
            ev["type"], body = "burial", re.sub(r"^\S+\s*", "", s)
        elif (re.match(r"(bydlel|bydlela|žil|žila)$", first) or re.match(r"(v|ve)\s+[A-ZČŘŠŽÚÍÁÉ]", s)
              or (places.find(s) or (1,))[0] == 0):   # „Vysoké čp. 8 (1903)“
            ev["type"] = "residence"
        elif re.match(r"(z|ze)\s+[A-ZČŘŠŽÚÍÁÉ]", s) or first.startswith("příslušn"):
            ev["type"] = "origin"
        elif first in TRADES or (len(first) > 4 and first.endswith(("ář", "ník", "nice"))):
            ev["type"] = "occupation"

    if ev["type"] == "marriage":
        mn = re.match(r"\((\d)\.\)\s*", body)
        if mn:
            ev["nth"] = int(mn.group(1))
            body = body[mn.end():]

    date, rest = parse_date(body)
    if date is None and ev["type"] not in ("birth", "marriage", "death"):
        # „biřmován 23. 7. 1922 v Bílé“, „prohlášena zletilou 27. 6. 1928“: plné datum uvnitř věty
        for md in re.finditer(r"\b\d{1,2}\.\s*\d{1,2}\.\s*\d{4}", body):
            if body[:md.start()].count("(") > body[:md.start()].count(")"):
                continue   # datum v závorce patří k něčemu jinému („1. manželka Alžběta († 25. 8. 1812 …)“)
            date, after = parse_date(body[md.start():])
            rest = (body[:md.start()] + " " + after).strip()
            break
    if date:
        ev["date"] = date
    text, years, notes, years_approx = _strip_parens(rest if date else body)
    if years:
        ev["years"] = sorted(set(years))
        if years_approx:
            ev["yearsApprox"] = True
    if notes:
        ev["notes"] = notes
    sk = _source_kind(notes)
    if sk:
        ev["sourceKind"] = sk

    hit = places.find(text)
    if hit:
        ev["place"] = hit[2]
        mh = re.match(r"\s*,?\s*čp\.\s*(\d+)", text[hit[1]:])   # dům jen hned za místem, ne dům ženicha dál ve větě
        if mh:
            ev["house"] = int(mh.group(1))
    elif ev["type"] != "marriage" and re.search(r"čp\.\s*(\d+)", text):
        ev["house"] = int(re.search(r"čp\.\s*(\d+)", text).group(1))

    if ev["type"] in ("birth", "baptism", "death", "burial"):
        # místo a dům jdou do place/house, v textu zůstane jen zbytek („83 let“, „na zánět ledvin“)
        if hit:
            text = _cut_place(text, hit)
        else:   # místo mimo mapu („Nová Ves čp. 57“): aspoň jméno
            # „Ústí nad Labem“, „Hradec nad X“, s pomlčkou „Brno-Židenice“
            mn = re.match(r"((?:[A-ZČŘŠŽÚÍÁÉĎŤŇ]\w*(?:-[A-ZČŘŠŽÚÍÁÉĎŤŇ]\w*)*)(?:\s+(?:nad|pod|u)\s+[A-ZČŘŠŽÚÍÁÉĎŤŇ]\w*|\s+[A-ZČŘŠŽÚÍÁÉĎŤŇ]\w*)*)", text)
            if mn:
                ev["placeName"] = mn.group(1)
                text = text[mn.end():]
        text = re.sub(r"\s*čp\.\s*\d+", "", text).strip(" ,;")
        if text.startswith("(?)"):
            ev["placeUncertain"] = True
            text = text[3:].strip(" ,;")
    elif ev["type"] == "marriage":
        partner = text
        if hit and hit[0] == 0:
            partner = text[hit[1]:].strip(" ,;")
            mh = re.match(r"čp\.\s*\d+\s*", partner)
            if mh:
                partner = partner[mh.end():]
        cut = re.search(r",|\s(?:z|ze|v|ve|vdova|vdovec|syn|dcera|na)\s", partner)
        name, tail = (partner[:cut.start()], partner[cut.start():]) if cut else (partner, "")
        if name.strip():
            ev["partner"] = dict(name=name.replace("(?)", "").strip())
            if "(?)" in name:
                ev["partner"]["uncertain"] = True
        text = tail.strip(" ,;")
    ev["text"] = text
    return ev


# ---------------------------------------------------------------- names

def parse_name(n):
    """„Jana Dvořáková (Johana Smith)“, „Pavel (?) Horáček“, „Eva Kovács, roz. Procházková“ → části."""
    out = dict(nameUncertain="(?)" in n)
    core = n.replace("(?)", " ")
    for inner in re.findall(r"\(([^)]*)\)", core):
        if "příjmení" in inner:
            out["nameNote"] = inner.strip()
        else:
            out["knownAs"] = inner.strip()
    core = re.sub(r"\([^)]*\)", " ", core)
    core, _, born = core.partition(", roz.")
    if born.strip():
        out["birthSurname"] = born.strip()
    parts = core.split()
    if len(parts) >= 2:
        out["given"], out["surname"] = " ".join(parts[:-1]), parts[-1]
    elif parts:
        out["given"], out["surname"] = parts[0], None
    return out


def _stem_given(g):
    g = fold(g)
    return g[:max(3, min(4, len(g) - 1))]


def _stem_surname(s):
    s = fold(s)
    for suf in ("ova", "ek", "a", "e", "y", "i", "o"):
        if s.endswith(suf) and len(s) - len(suf) >= 3:
            return s[: -len(suf)]
    return s


# ---------------------------------------------------------------- people in free text

class PeopleFinder:
    def __init__(self, P, slugs, people):
        self.slugs, self.people = slugs, people
        self.keys = {}
        for k, slug in slugs.items():
            p = people.get(slug)
            if not p or not p.get("given") or not p.get("surname"):
                continue
            first = p["given"].split()[0]
            self.keys.setdefault((_stem_given(first), _stem_surname(p["surname"])), set()).add(slug)
        self.P = P

    def _alive(self, slug, year):
        est = self.people[slug].get("lifeEst") or {}
        lo, hi = est.get("from"), est.get("to")
        return (lo is None or lo - 1 <= year) and (hi is None or year <= hi + 1)

    def find(self, text, year=None):
        found = []
        for s in re.findall(r"/osoba/([a-z0-9-]+)/", text or ""):
            if s in self.people:
                found.append(s)
        # „Jakub Procházka (32)“, „Josef Kos a Johanna Malá (34 × 35)“: číslo platí, sedí-li jméno před ním
        for m in re.finditer(r"(\w+)\s*\((\d{1,4})(?:\s*×\s*(\d{1,4}))?\)", text or ""):
            word = fold(m.group(1))
            for num in filter(None, (m.group(2), m.group(3))):
                k = int(num)
                if k not in self.slugs:
                    continue
                slug = self.slugs[k]
                p = self.people.get(slug)
                if not p:
                    continue
                stems = {_stem_surname(p.get("surname") or "")} | {_stem_given(g) for g in (p.get("given") or "").split()}
                pre = fold((text or "")[max(0, m.start() - 60):m.end()])
                if any(st and len(st) >= 3 and st in pre for st in stems) or (word and any(word.startswith(st) for st in stems if st)):
                    found.append(slug)
        for given, surname, end in _pairs(text or ""):
            g, s = fold(given), fold(surname)
            hint = re.match(r"\s*\((?:\*\s*)?(\d{4})\)", (text or "")[end:])   # „Václava Svobody (1906)“ = rok narození
            for (sg, ss), cands in self.keys.items():
                if g.startswith(sg) and s.startswith(ss):
                    c = sorted(cands)
                    if len(c) > 1 and hint:
                        c = [x for x in c if (self.people[x].get("lifeEst") or {}).get("from") == int(hint.group(1))]
                    elif len(c) > 1 and year:
                        c = [x for x in c if self._alive(x, year)]
                    if len(c) == 1:
                        found.append(c[0])
        return list(dict.fromkeys(found))


def _pairs(text):
    """Dvojice slov s velkým písmenem za sebou („Josefa Horáčka“), i překrývající se."""
    ws = [(m.group(0), m.start(), m.end()) for m in re.finditer(r"[A-ZČŘŠŽÚÍÁÉĎŤŇ][\wáčďéěíňóřšťúůýž]+", text)]
    return [(a[0], b[0], b[2]) for a, b in zip(ws, ws[1:]) if text[a[2]:b[1]].strip() == ""]


# ---------------------------------------------------------------- main entry

def _record_year(r):
    m = re.search(r"\d{4}", r.get("date") or "")
    return int(m.group(0)) if m else None


def _match_record(ev, person, recs):
    kind = {"birth": "N", "baptism": "N", "marriage": "O", "death": "Z", "burial": "Z"}.get(ev["type"])
    y = (ev.get("date") or {}).get("y")
    if not kind or not y:
        return None
    mine = [recs[r] for r in person["records"] if r in recs and recs[r]["kind"] == kind]
    for tol in (0, 1):
        cands = [r for r in mine if _record_year(r) is not None and abs(_record_year(r) - y) <= tol]
        if cands:
            own = person["slug"].replace("-", "_")
            return next((r["key"] for r in cands if r["key"].endswith(own)), cands[0]["key"])
    return None


def _life_event(evs, kinds, via=None):
    for ev in evs:
        if ev["type"] in kinds and ev.get("date"):
            out = dict(date=ev["date"])
            for f in ("place", "house", "record"):
                if ev.get(f):
                    out[f] = ev[f]
            if ev.get("notes"):
                out["note"] = "; ".join(ev["notes"])
            if via and ev["type"] == via:
                out["via"] = via
            return out
    return None


def rozsir(site, P, slugs, SAME, ZIJICI, recs, mista, data_dir):
    """Doplní do site (slovník před zápisem do site.json) pole ze smlouvy výše. Nic nemaže ani nepřepisuje."""
    people, living, records = site["people"], site["living"], site["records"]
    places = Places(mista)
    rec_by_key = {r["key"]: r for r in records}

    # ---- people: names, events, birth/death, lifeEst, attested, presence
    for slug, p in people.items():
        k = p["k"]
        p.update(parse_name(p["name"]))
        p["role"] = "self" if k == 1 else "ancestor"
        p["living"] = "Žijící" in (P[k].get("note") or "")
        evs = [parse_fact(f, places) for f in p["facts"]]
        for ev in evs:
            rec = _match_record(ev, p, rec_by_key)
            if rec:
                ev["record"] = rec
            if ev["type"] == "marriage" and ev.get("partner") and p.get("spouse") in people:
                # partner = manžel(ka) ze stromu, sedí-li příjmení a křestní jméno je ve faktu (i jako „Johanna (Jana)“),
                # nebo fakt uvádí jen příjmení. Jinak jde o jiný sňatek (první manžel apod.) a odkaz se nedá.
                sp = people[p["spouse"]]
                pn = parse_name(sp["name"])
                pname = fold(ev["partner"]["name"])
                if pn.get("surname") and _stem_surname(pn["surname"]) in pname and (
                        len(pname.split()) == 1 or fold(pn["given"].split()[0]) in fold(ev["raw"])):
                    ev["partner"]["slug"] = sp["slug"]
        p["events"] = evs
        yb, yd = parse_years_field(p.get("y"))
        birth = _life_event(evs, ("birth",)) or _life_event(evs, ("baptism",), via="baptism")
        death = _life_event(evs, ("death",)) or _life_event(evs, ("burial",), via="burial")
        if not birth and yb:
            birth = dict(date=yb)
        if not death and yd:
            death = dict(date=yd)
        if birth:
            p["birth"] = birth
        if death:
            p["death"] = death

        att = []
        for ev in evs:
            if ev.get("date") and ev["date"]["q"] == "exact":
                att.append(dict(y=ev["date"]["y"], kind=ev["type"], **({"record": ev["record"]} if ev.get("record") else {})))
            for y in ev.get("years", []):
                att.append(dict(y=y, kind=ev["type"]))
        for r in p["records"]:
            ry = _record_year(rec_by_key.get(r, {}))
            if ry:
                att.append(dict(y=ry, kind="record", record=r))
        seen, uniq = set(), []
        for a in sorted(att, key=lambda a: (a["y"], a["kind"])):
            key = (a["y"], a.get("record") or a["kind"])
            if key not in seen:
                seen.add(key)
                uniq.append(a)
        p["attested"] = uniq

        lo = birth["date"]["y"] if birth else None
        hi = None
        fromQ = toQ = None
        if birth:
            fromQ = "birth" if birth["date"]["q"] == "exact" else "approx"
        if death:
            d = death["date"]
            hi = d.get("y2") if d["q"] == "range" else d["y"]
            toQ = {"exact": "death", "approx": "approx", "before": "before", "after": "after", "range": "range"}[d["q"]]
        elif p["living"]:
            toQ = "living"
        # Odhad bez data narození: z vlastních údajů (−25 let) a z dítěte v rodokmenu (−30 let), bere se dřívější.
        # Zápisy samy se nepočítají: rodič v nich bývá zmíněn i jako zemřelý.
        own = [a["y"] for a in uniq if a["kind"] != "record"]
        child = people.get(p.get("child") or "")
        child_from = (child or {}).get("lifeEst", {}).get("from")
        child_birth = ((child or {}).get("birth") or {}).get("date", {}).get("y")
        if lo is None:
            guesses = ([min(own) - 25] if own else []) + ([child_from - 30] if child_from else [])
            if guesses:
                lo, fromQ = min(guesses), "estimate"
        if hi is None and not p["living"]:
            seen_alive = own + ([child_birth] if child_birth else [])
            if seen_alive:
                hi, toQ = max(seen_alive), "lastSeen"
        p["lifeEst"] = {"from": lo, "to": hi, "fromQ": fromQ, "toQ": toQ}

        pres = []
        for ev in evs:
            y = (ev.get("date") or {}).get("y") or (ev.get("years") or [None])[0]
            if ev.get("place") and y and not p["living"]:
                pres.append(dict(place=ev["place"], y=y, kind=ev["type"], **({"house": ev["house"]} if ev.get("house") else {})))
        p["presence"] = pres

    # A mother was alive when her child was born (exact date): a sign for the big events (lived-core.ts ALIVE_KINDS).
    # Fathers not: a father can die before the birth.
    for p in people.values():
        if p.get("sex") != "F":
            continue
        kids = [people[c] for c in [p.get("child")] + [c for c, q in people.items() if q.get("mother") == p["slug"]]
                if c in people]
        ys = {((c.get("birth") or {}).get("date") or {}).get("y") for c in kids
              if ((c.get("birth") or {}).get("date") or {}).get("q") == "exact"}
        p["attested"] = sorted(p["attested"] + [dict(y=y, kind="childbirth") for y in ys if y],
                               key=lambda a: (a["y"], a["kind"]))

    # ---- living relatives: name parts
    for slug, z in living.items():
        z.update({k: v for k, v in parse_name(z["name"]).items() if k in ("given", "surname", "birthSurname")})

    # ---- late partners (osoby.py PARTNERI): facts → events, birth, death, as for ancestors. Their places lie outside
    # the tree's villages, so they are not matched to the map (a pattern „Lhot“ would take Lhotka).
    no_places = Places({})
    for z in living.values():
        facts = z.pop("facts", None)
        if not z.get("died") or not facts:
            continue
        evs = [parse_fact(f, no_places) for f in facts]
        for ev in evs:
            if ev["type"] == "marriage" and z.get("spouse"):
                # „× 4. 5. 2002 Olomouc“: the text is the place, the spouse comes from `partner`
                place = ev.pop("partner", {}).get("name", "")
                if place:
                    ev["placeName"] = place
                sp = z["spouse"]["s"]
                ev["partner"] = dict(name=(people.get(sp) or living.get(sp) or {}).get("name", ""), slug=sp)
        z["events"] = evs
        yb, yd = parse_years_field(z.get("years"))
        birth = _life_event(evs, ("birth",)) or _life_event(evs, ("baptism",), via="baptism") or (yb and dict(date=yb))
        death = _life_event(evs, ("death",)) or _life_event(evs, ("burial",), via="burial") or (yd and dict(date=yd))
        if birth:
            z["birth"] = birth
        if death:
            z["death"] = death

    # ---- families: wedding
    for fam in site["families"].values():
        for raw in fam.get("marriage") or []:
            ev = parse_fact(raw, places)
            if ev["type"] == "marriage" and ev.get("date"):
                fam["wedding"] = {f: ev[f] for f in ("date", "place", "house") if ev.get(f)}
                break

    # ---- records: year, structured date, parish, citation fields, lines
    line_of = {s: p["line"] for s, p in people.items()}
    for r in records:
        when, _ = parse_date(r.get("date") or "")
        r["y"] = when["y"] if when else None
        r["when"] = when
        hit = places.find(r.get("vdesc") or "") or places.find(r.get("volume") or "")
        r["place"] = hit[2] if hit else None
        arch, _, fond = (r.get("archive") or "").partition(" – ")
        vol = r.get("volume") or ""
        sign = re.search(r"sign\.\s*([^,()]+)", vol)
        inv = re.search(r"inv\.\s*č\.\s*([\w/-]+)", vol)
        book = re.search(r"kniha\s+(\d+)", vol)          # MZA: „kniha 7997“ místo signatury
        parish = re.search(r"\(([^()]*)\)\s*$", vol)     # „(farní úřad Holice, katolická)“
        r["source"] = dict(archive=arch.strip(), fond=fond.strip(), portal=r.get("portal") or "",
                           volume=re.split(r",\s*(?:sign\.|kniha\s)", vol)[0].strip(),
                           sign=sign.group(1).strip() if sign else "", inv=inv.group(1) if inv else "",
                           book=book.group(1) if book else "", parish=parish.group(1) if parish else "",
                           frame=r.get("scan") or None, url=r.get("url") or "",
                           **({"folio": r["folio"]} if r.get("folio") else {}), **({"read": r["read"]} if r.get("read") else {}))
        r["lines"] = sorted({line_of[s] for s in r.get("people", []) if line_of.get(s)})

    # ---- lines: grandparent side and tone
    for l in site["lines"].values():
        l["grand"] = l["k"] >> 1
        l["tone"] = "deep" if l["k"] % 2 == 0 else "light"

    # ---- places: slug, everyone, houses
    domy = _jload(data_dir, "domy.json", {})
    for pl in site["places"]:
        pl["slug"] = slugify(pl["name"])
        pl["people"] = list(dict.fromkeys(s for ln in pl["lines"] for s in ln["people"]))
        hs = [dict(cp=cp, id=h.get("id"), state=h.get("stav")) for h in domy.get("domy", [])
              if h.get("obec") == pl["name"] for cp in _house_numbers(h.get("cp"))]
        known = {h["cp"] for h in hs}
        hs += [dict(cp=cp) for h in domy.get("pozdejsi", []) if h.get("obec") == pl["name"]
               for cp in _house_numbers(h.get("cp")) if cp not in known]
        pl["houses"] = list({h["cp"]: h for h in hs}.values())

    for d in site["docs"]:
        d["id"] = d["img"]

    # ---- free-text references
    finder = PeopleFinder(P, slugs, people)
    for i in site["issues"]:
        i["id"] = slugify(i["title"])[:60].rstrip("-")
        i["people"] = finder.find(i["title"] + " " + i["text"])
    for h in site["hypotheses"]:
        h["people"] = finder.find(" ".join([h["title"], h["text"]] + [it["name"] + " " + it["text"] for it in h["items"]]))
    site["zajimavosti"] = _zajimavosti(data_dir, finder)

    # ---- timeline, houses, names: slug references
    conv = _RefConverter(slugs, places)
    osa = _jload(data_dir, "casova_osa.json", None)
    if osa:
        eras = []
        for e in osa.get("epochy", []):
            ys = [int(x) for x in re.findall(r"\d{4}", e.get("roky", ""))]
            eras.append(dict(id=e.get("id"), name=e.get("nazev"), color=e.get("barva"),
                             **{"from": ys[0] if ys else None, "to": ys[-1] if ys else None}))
        events = []
        for u in osa.get("udalosti", []):
            u2 = conv.walk(u)
            d = u.get("d") or ""
            dm = re.fullmatch(r"(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?", d)
            if dm:
                date = dict(y=int(dm.group(1)))
                if dm.group(2):
                    date["m"] = int(dm.group(2))
                if dm.group(3):
                    date["d"] = int(dm.group(3))
                date["q"] = "approx" if re.match(r"asi|kolem", u.get("rok") or "") else "exact"
                u2["date"] = date
            u2["people"] = conv.refs(u)
            events.append(u2)
        site["timeline"] = dict(conv.walk({k: v for k, v in osa.items() if k not in ("epochy", "udalosti")}),
                                eras=eras, events=events)
    if domy:
        site["houses"] = conv.walk(domy)
    koreny = _jload(data_dir, "koreny.json", None)
    if koreny:
        site["names"] = conv.walk(koreny)

    # ---- viewers for "Kdo jsi?"
    site["viewers"] = _viewers(P, slugs, people, living, ZIJICI)
    site["schemaVersion"] = 2


def _house_numbers(cp):   # 7, "190", "94, 176, 89, 112" → [7], [190], [94, 176, 89, 112]
    return [int(x) for x in re.findall(r"\d+", str(cp if cp is not None else ""))]


def _jload(data_dir, name, default):
    path = os.path.join(data_dir, name)
    if not os.path.exists(path):
        return default
    with open(path, encoding="utf-8") as f:
        return json.load(f)


class _RefConverter:
    RX = re.compile(r"\{(\d+)(@?)\}")

    def __init__(self, slugs, places):
        self.slugs, self.places = slugs, places

    def _text(self, s):
        return self.RX.sub(lambda m: "{%s%s}" % (self.slugs[int(m.group(1))], m.group(2))
                           if int(m.group(1)) in self.slugs else m.group(0), s)

    def refs(self, obj):
        found = []
        for m in self.RX.finditer(json.dumps(obj, ensure_ascii=False)):
            k = int(m.group(1))
            if k in self.slugs:
                found.append(self.slugs[k])
        if isinstance(obj, dict):
            found += [self.slugs[l["k"]] for l in obj.get("lidi", []) if isinstance(l, dict) and l.get("k") in self.slugs]
        return list(dict.fromkeys(found))

    def walk(self, obj):
        if isinstance(obj, str):
            return self._text(obj)
        if isinstance(obj, list):
            return [self.walk(x) for x in obj]
        if isinstance(obj, dict):
            out = {k: self.walk(v) for k, v in obj.items()}
            if isinstance(obj.get("k"), int) and obj["k"] in self.slugs:
                out["slug"] = self.slugs[obj["k"]]
            if isinstance(obj.get("obec"), str) and obj["obec"] in self.places.by_name:
                out["place"] = self.places.by_name[obj["obec"]]
            if "lidi" in obj or "text" in obj:
                ppl = self.refs(obj)
                if ppl:
                    out["people"] = ppl
            return out
        return obj


def _zajimavosti(data_dir, finder):
    path = os.path.join(data_dir, "zajimavosti.md")
    if not os.path.exists(path):
        return []
    text = re.sub(r"<!--.*?-->\n?", "", open(path, encoding="utf-8").read(), flags=re.S)
    out = []
    for block in re.split(r"(?m)^## ", text)[1:]:
        title, _, body = block.partition("\n")
        title = title.strip()
        my = re.search(r"\((\d{4})(?:\s*[–-]\s*(\d{4}))?[^()]*\)\s*$", title)   # „(1866)“, „(1822–1845)“, „(1886, 1907)“
        year = int(my.group(1)) if my else None
        item = dict(id=slugify(title)[:60].rstrip("-"), title=title, year=year, text=body.strip(),
                    people=finder.find(title + "\n" + body, year))
        if my and my.group(2):
            item["yearTo"] = int(my.group(2))
        out.append(item)
    return out


def _viewers(P, slugs, people, living, ZIJICI):
    """Každý žijící příbuzný (osoby s poznámkou „Žijící“ a ZIJICI) jako možný divák v „Kdo jsi?“."""
    by_id = {z["id"]: z for z in ZIJICI}
    lslug = {z["id"]: s for s, z in living.items()}
    partner = {}
    for z in ZIJICI:
        if z.get("partner"):
            partner[z["id"]], partner[z["partner"]] = z["partner"], z["id"]

    def anchors(zid, depth=1, seen=()):
        out = []
        for r in by_id[zid].get("rodice", []):
            if isinstance(r, int):
                if r in slugs:
                    out.append(dict(k=r, depth=depth))
            elif r in by_id and r not in seen:
                out += anchors(r, depth + 1, seen + (zid,))
        return out

    out = []
    for k in sorted(P):
        s = slugs.get(k)
        if s in people and people[s].get("living"):
            v = dict(id=s, slug=s, kind="a", given=people[s].get("given"), sex=people[s]["sex"], minor=False,
                     anchors=[dict(k=k, depth=0)])
            if people[s].get("knownAs"):   # „Jana Dvořáková (Johana Smith)“ → v nabídce i „Johana“
                v["knownAs"] = people[s]["knownAs"].split()[0]
            out.append(v)
    for z in ZIJICI:
        anc = anchors(z["id"])
        v = dict(id=z["id"], slug=lslug[z["id"]], kind="l", given=parse_name(z["n"]).get("given"),
                 sex=z.get("sex", "F"), minor=bool(z.get("minor")), anchors=anc)
        if not anc and z["id"] in partner:
            v["partnerOf"] = partner[z["id"]]
        out.append(v)
    return out

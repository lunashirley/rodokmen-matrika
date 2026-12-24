#!/usr/bin/env python3
"""Brzda u `slusne.py curl …`: adresa bez https://, víc adres, rozsahy [..]/{..} a vlastní -w.

Nic nestahuje: místo curlu běží podvržený skript (SLUSNE_CURL), který jen zapíše argumenty a podle -w vypíše
stavový kód z FAKE_KOD. Stav brzdy je v dočasné složce (SLUSNE_STAV).

    python3 -I tests/brzda/test_curl.py skills/rodokmen/tools/slusne.py
"""
import json, os, subprocess, sys, tempfile, time

SLUSNE = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else "skills/rodokmen/tools/slusne.py")
TMP = tempfile.mkdtemp(prefix="test_curl_")
FAKE = os.path.join(TMP, "fakecurl.py")
LOG = os.path.join(TMP, "log")
with open(FAKE, "w", encoding="utf-8") as f:
    f.write(r'''import sys, os, json
a = sys.argv[1:]
if a == ["--version"]:
    print("curl 8.5.0 (fake)"); sys.exit(0)
open(os.environ["FAKE_LOG"], "a", encoding="utf-8").write(json.dumps(a) + "\n")
w = None
for i, x in enumerate(a):
    if x in ("-w", "--write-out"): w = a[i + 1]
url = next((x for x in a if "://" in x), "")
if w:
    w = w.replace("%{http_code}", os.environ.get("FAKE_KOD", "200")).replace("%{url_effective}", url)
    w = w.replace("%header{retry-after}", os.environ.get("FAKE_RETRY", ""))
    w = w.replace("\\n", "\n")   # jako skutečný curl: \n v -w (zpětné lomítko + n) = nový řádek
    for i, part in enumerate(w.split("%{stderr}")):
        (sys.stdout if i == 0 else sys.stderr).write(part)
sys.exit(int(os.environ.get("FAKE_EXIT", "0")))
''')
if os.name == "nt":
    CURL = os.path.join(TMP, "fakecurl.cmd")
    # cmd.exe čte .cmd v kódování konzole (OEM, např. cp852) – v UTF-8 by cesta s „Tomáš“ nešla najít
    open(CURL, "w", encoding="oem").write(f'@"{sys.executable}" "{FAKE}" %*\n')
else:
    CURL = os.path.join(TMP, "fakecurl")
    open(CURL, "w").write(f'#!/bin/sh\nexec "{sys.executable}" "{FAKE}" "$@"\n')
    os.chmod(CURL, 0o755)

vysledky = []


def curl(*args, kod="200", stav="a", exit="0", retry=""):
    open(LOG, "w").close()
    env = dict(os.environ, SLUSNE_CURL=CURL, SLUSNE_STAV=os.path.join(TMP, "stav_" + stav), FAKE_LOG=LOG, FAKE_KOD=kod,
               FAKE_EXIT=exit, FAKE_RETRY=retry)
    p = subprocess.run([sys.executable, "-I", SLUSNE, "curl", *args], capture_output=True, text=True, encoding="utf-8",
                       env=env)
    volani = [json.loads(r) for r in open(LOG, encoding="utf-8").read().splitlines()]
    return p.returncode, p.stdout, p.stderr, volani


def over(nazev, podminka, info=""):
    vysledky.append(podminka)
    print(f"[{'OK ' if podminka else 'CHYBA'}] {nazev} {info}")


k, out, err, v = curl("-s", "www.mza.cz/actapublica/matrika/detail/1")
over("adresa bez https:// na zakázaný web se zastaví", k == 3 and not v and "MZA" in err, f"kód {k}")

k, out, err, v = curl("-s", "-O", "https://img.example.cz/a.jpg", "-O", "https://img.example.cz/b.jpg")
over("dvě adresy v jednom curl odmítne", k == 2 and not v, f"kód {k}")

k, out, err, v = curl("-s", "-O", "https://img.example.cz/img[1-200].jpg")
over("rozsah [1-200] odmítne", k == 2 and not v, f"kód {k}")

k, out, err, v = curl("-s", "-O", "https://img.example.cz/{a,b}.jpg")
over("rozsah {a,b} odmítne", k == 2 and not v, f"kód {k}")

k, out, err, v = curl("-sg", "-o", "x.jpg", "https://img.example.cz/a[1].jpg")
over("s -g závorku pustí", k == 0 and len(v) == 1, f"kód {k}")

k, out, err, v = curl("-s", "-o", "out.jpg", "https://img.example.cz/x.jpg")
over("hodnota -o („out.jpg“) není druhá adresa", k == 0 and len(v) == 1, f"kód {k}")

k, out, err, v = curl("-sSLo", "pracovni/x.jpg", "https://img.example.cz/x.jpg")
over("sloučené -sSLo bere další argument jako soubor", k == 0 and len(v) == 1, f"kód {k}")

k, out, err, v = curl("-s", "-o", "x.jpg", "-w", "%{http_code}", "https://img.example.cz/x", kod="429", stav="b")
over("vlastní -w: výstup uživateli zůstane", out == "429", repr(out))
over("vlastní -w: 429 web zastaví", k == 3 and "zastaven" in err, f"kód {k}")
k2, _, err2, v2 = curl("-s", "https://img.example.cz/y", stav="b")
over("po 429 další dotaz neodejde", k2 == 3 and not v2, f"kód {k2}")

pokusy = [curl("-s", f"https://img.example.cz/{i}.jpg", kod="000", stav="c", exit="7") for i in range(4)]
over("3 nepovedená spojení v samostatných příkazech web zastaví", [p[0] for p in pokusy] == [7, 7, 3, 3]
     and not pokusy[3][3], f"kódy {[p[0] for p in pokusy]}")

for i, (kod, konec) in enumerate((("000", "7"), ("000", "7"), ("200", "0"), ("000", "7"), ("000", "7"))):
    k, out, err, v = curl("-s", f"https://img.example.cz/{i}.jpg", kod=kod, stav="d", exit=konec)
over("úspěšný dotaz počítadlo vynuluje", k == 7 and "zastaven" not in err, f"kód {k}")

k, out, err, v = curl("-s", "--retry", "5", "https://img.example.cz/x.jpg", stav="e")
over("--retry se vypne (opakování by šlo mimo brzdu)", k == 0 and v[0][-2:] == ["--retry", "0"], str(v))

k, out, err, v = curl("-s", "-A", "Mozilla/5.0 (Windows NT 10.0)", "https://img.example.cz/x.jpg", stav="f")
over("archivu se představí jedním jménem, i když -A říká jiné", k == 0 and "rodokmen-matrika" in
     v[0][max(i for i, a in enumerate(v[0]) if a == "-A") + 1], str(v))
k, out, err, v = curl("-s", "https://overpass-api.de/api/interpreter", stav="f")
over("Overpass dostane jméno bez „Mozilla“ (jinak vrací 406)", k == 0 and v[0][v[0].index("-A") + 1].startswith("rodokmen "), str(v))
for h in (["-H", "User-Agent: Mozilla/5.0"], ["-HUser-Agent: x"], ["--header=user-agent: x"]):
    k, out, err, v = curl("-s", *h, "https://img.example.cz/x.jpg", stav="f")
    over(f"cizí jméno v hlavičce odmítne ({h[0][:12]})", k == 2 and not v, f"kód {k}")

k, out, err, v = curl("-s", "--", "https://img.example.cz/x.jpg", stav="f")
over("„--“ nevyřadí jméno ani hlídání odpovědi", k == 0 and "--" not in v[0] and "-A" in v[0] and "-w" in v[0], str(v))

k, out, err, v = curl("-s", "https://img.example.cz/x.jpg", kod="429", stav="g", retry="7200")
with open(os.path.join(TMP, "stav_g", "img.example.cz.json"), encoding="utf-8") as f:
    zbyva = json.load(f)["stop"] - time.time()
over("Retry-After z curl prodlouží stopku na 2 h", k == 3 and 7100 < zbyva <= 7200 and "Retry" not in out + err, f"{zbyva:.0f} s")

print(f"\n{sum(vysledky)} z {len(vysledky)} testů prošlo")
sys.exit(0 if all(vysledky) else 1)

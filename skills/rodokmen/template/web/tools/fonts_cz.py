"""Font files the site serves from src/fonts/ (art review item 7), made from the @fontsource-variable packages.

- Latin Extended-A trimmed from the packages' latin-ext files: Czech needs only U+0100-017F (č ř ě ů ž and their
  Slovak, Polish and German neighbours); the full files also carry Vietnamese and phonetic letters.
- "Literata Title": one static cut of Literata at optical size 48 and weight 480 for page titles. The site's text
  font uses the weight-only files (optical size fixed at 12), which look heavy at 56 to 80 px; this keeps the fine
  display drawing for titles at about 30 KB instead of loading the 2-axis files (twice the size) everywhere.
  Written to public/dvere/ (titul.woff2, titul-ext.woff2): the login page outside the gate uses it too.
astro.config.mjs serves these next to the packages' untouched latin files.
Run again after updating a font package (from the project root):  python -I -X utf8 web/tools/fonts_cz.py
Needs fontTools with brotli (pip install fonttools brotli)."""
import os
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

WEB = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PKG = os.path.join(WEB, "node_modules", "@fontsource-variable")
OUT = os.path.join(WEB, "src", "fonts")
DOOR = os.path.join(WEB, "public", "dvere")
EXT_A = "U+0100-017F"
TITLE = {"opsz": 48, "wght": 480}


def trim(src, dst):
    subset.main([src, f"--unicodes={EXT_A}", "--layout-features=*", "--flavor=woff2", f"--output-file={dst}"])


def report(src, dst):
    print(f"{os.path.basename(dst)}: {os.path.getsize(src) // 1024} -> {os.path.getsize(dst) // 1024} KB")


os.makedirs(OUT, exist_ok=True)
os.makedirs(DOOR, exist_ok=True)
for pkg in ("literata", "source-sans-3"):
    for style in ("normal", "italic"):
        src = os.path.join(PKG, pkg, "files", f"{pkg}-latin-ext-wght-{style}.woff2")
        dst = os.path.join(OUT, f"{pkg}-latin-ext-a-wght-{style}.woff2")
        trim(src, dst)
        report(src, dst)

for part in ("latin", "latin-ext"):
    src = os.path.join(PKG, "literata", "files", f"literata-{part}-opsz-normal.woff2")
    font = instantiateVariableFont(TTFont(src), TITLE)
    font.flavor = "woff2"
    dst = os.path.join(DOOR, "titul.woff2" if part == "latin" else "titul-ext-full.woff2")
    font.save(dst)
    if part == "latin-ext":
        trim(dst, os.path.join(DOOR, "titul-ext.woff2"))
        os.remove(dst)
        dst = os.path.join(DOOR, "titul-ext.woff2")
    report(src, dst)

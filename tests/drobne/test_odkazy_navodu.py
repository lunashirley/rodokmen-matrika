"""Odkazy „`slovensko.md` → Oddíl“ v návodech a hláškách nástrojů vedou na oddíl, který existuje."""
import re
from pathlib import Path

SKILL = Path(__file__).resolve().parents[2] / "skills" / "rodokmen"


def test_odkazy_na_slovensko():
    oddily = re.findall(r"^## (.+)$", (SKILL / "reference" / "slovensko.md").read_text(encoding="utf-8"), re.M)
    text = "\n".join(f.read_text(encoding="utf-8") for f in [SKILL / "SKILL.md", *SKILL.glob("reference/*.md")])
    text += (SKILL / "tools" / "slusne.py").read_text(encoding="utf-8").replace("slovensko.md, ", "`slovensko.md` → ")
    odkazy = re.findall(r"`slovensko\.md` → (\w+)", text)
    assert len(odkazy) > 6
    assert not [o for o in odkazy if not any(n.startswith(o) for n in oddily)]

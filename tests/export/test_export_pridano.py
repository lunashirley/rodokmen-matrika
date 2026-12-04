"""Testy „Co přibylo“ (tools/export_pridano.py) na malém repozitáři s commity v pevné dny.
Spuštění z kořene projektu:  python -I -X utf8 -m pytest tests/export/test_export_pridano.py -q"""
import importlib.util, json, os, shutil, subprocess

import pytest

_spec = importlib.util.spec_from_file_location(
    "export_pridano", os.path.join(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "skills", "rodokmen", "tools"), "export_pridano.py"))
ep = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(ep)

pytestmark = pytest.mark.skipif(not shutil.which("git"), reason="git není nainstalovaný")


def osoby(people, zijici=()):
    rows = ",\n".join(f"    {k}: dict(n={n!r}, st={st!r})" for k, (n, st) in people.items())
    return f"P = {{\n{rows}\n}}\nZIJICI = {list(zijici)!r}\nSAME = {{}}\n"


class Repo:
    def __init__(self, root):
        self.root = str(root)
        os.makedirs(os.path.join(self.root, "data"))
        self.git("init", "-q")

    def git(self, *args, day=None):
        env = dict(os.environ, GIT_AUTHOR_NAME="t", GIT_AUTHOR_EMAIL="t@t", GIT_COMMITTER_NAME="t", GIT_COMMITTER_EMAIL="t@t")
        if day:
            env["GIT_AUTHOR_DATE"] = env["GIT_COMMITTER_DATE"] = f"{day}T12:00:00+01:00"
        subprocess.run(["git", "-C", self.root, *args], env=env, check=True, capture_output=True)

    def write(self, name, text):
        with open(os.path.join(self.root, "data", name), "w", encoding="utf-8") as f:
            f.write(text if isinstance(text, str) else json.dumps(text, ensure_ascii=False))

    def commit(self, day, **files):
        for name, text in files.items():
            self.write(name.replace("_py", ".py").replace("_json", ".json"), text)
        self.git("add", "-A")
        self.git("commit", "-q", "-m", day, day=day)


@pytest.fixture
def repo(tmp_path):
    return Repo(tmp_path)


def test_first_day_and_uncommitted_items(repo):
    repo.commit("2026-11-06", osoby_py=osoby({1: ("Ego", "fam"), 2: ("Jan Novák", "doc")}),
                zaznamy_json=[{"klic": "a"}])
    repo.commit("2026-11-07", osoby_py=osoby({1: ("Ego", "fam"), 2: ("Jan Novák", "doc"), 3: ("Anna", "prob")}),
                zaznamy_json=[{"klic": "a"}, {"klic": "b"}])
    repo.write("zaznamy.json", [{"klic": "a"}, {"klic": "b"}, {"klic": "c"}])   # rozpracované kolo, bez commitu
    h = ep.history(repo.root, today="2026-11-13")
    assert h["people"] == {1: "2026-11-06", 2: "2026-11-06", 3: "2026-11-07"}
    assert h["records"] == {"a": "2026-11-06", "b": "2026-11-07", "c": "2026-11-13"}
    assert h["changes"] == []


def test_placeholder_counts_from_the_day_it_gets_a_name(repo):
    repo.commit("2026-11-06", osoby_py=osoby({1: ("Ego", "fam"), 2: ("otec neuveden", "unk")}))
    repo.commit("2026-11-08", osoby_py=osoby({1: ("Ego", "fam"), 2: ("Jan Novák", "doc")}))
    h = ep.history(repo.root, today="2026-11-13")
    assert h["people"][2] == "2026-11-08"
    assert h["changes"] == []   # z zástupného „otec neuveden“ na jméno je přidání, ne oprava


def test_name_and_status_corrections_by_day(repo):
    repo.commit("2026-11-06", osoby_py=osoby({1: ("Ego", "fam"), 2: ("Jan Černek (?)", "prob")}))
    # den přidání osoby 3: změna v tentýž den se nepočítá
    repo.commit("2026-11-07", osoby_py=osoby({1: ("Ego", "fam"), 2: ("Jan Černek (?)", "prob"), 3: ("Eva", "prob")}))
    repo.commit("2026-11-07", osoby_py=osoby({1: ("Ego", "fam"), 2: ("Jan Černek (?)", "prob"), 3: ("Eva Nová", "doc")}))
    # oprava tam a zpět během dne se nepočítá, skutečná oprava ano
    repo.commit("2026-11-08", osoby_py=osoby({1: ("Ego X", "fam"), 2: ("Jan Černák", "doc"), 3: ("Eva Nová", "doc")}))
    repo.commit("2026-11-08", osoby_py=osoby({1: ("Ego", "fam"), 2: ("Jan Černák", "doc"), 3: ("Eva Nová", "doc")}))
    h = ep.history(repo.root, today="2026-11-13")
    assert h["changes"] == [
        dict(date="2026-11-08", kind="people", id=2, field="name", **{"from": "Jan Černek (?)", "to": "Jan Černák"}),
        dict(date="2026-11-08", kind="people", id=2, field="status", **{"from": "prob", "to": "doc"}),
    ]


def test_other_files_and_living(repo):
    repo.commit("2026-11-07", osoby_py=osoby({1: ("Ego", "fam")}, [dict(id="marek", n="Marek")]),
                dokumenty_json=[{"img": "foto_a"}], domy_json={"domy": [{"id": "holice-7"}]},
                casova_osa_json={"udalosti": [{"nadpis": "Toleranční patent"}]})
    repo.commit("2026-11-09", osoby_py=osoby({1: ("Ego", "fam")}, [dict(id="marek", n="Marek Procházka")]),
                dokumenty_json=[{"img": "foto_a"}, {"img": "foto_b"}])
    h = ep.history(repo.root, today="2026-11-13")
    assert h["living"] == {"marek": "2026-11-07"}
    assert h["docs"] == {"foto_a": "2026-11-07", "foto_b": "2026-11-09"}
    assert h["houses"] == {"holice-7": "2026-11-07"} and h["events"] == {"Toleranční patent": "2026-11-07"}
    assert [(c["id"], c["field"], c["to"]) for c in h["changes"]] == [("marek", "name", "Marek Procházka")]


def test_pridej_writes_into_site(repo):
    repo.commit("2026-11-06", osoby_py=osoby({1: ("Ego", "fam"), 2: ("Jan Černek", "prob")}, [dict(id="marek", n="Marek")]),
                zaznamy_json=[{"klic": "a"}], dokumenty_json=[{"img": "foto_a"}],
                casova_osa_json={"udalosti": [{"nadpis": "Karta {2}"}]})
    repo.commit("2026-11-07", osoby_py=osoby({1: ("Ego", "fam"), 2: ("Jan Černák", "doc")}, [dict(id="marek", n="Marek")]))
    site = dict(people={"ego": {"docs": []}, "jan-cernak": {"docs": [{"img": "foto_a"}]}},
                living={"marek-1976": {"id": "marek"}}, records=[{"key": "a"}], docs=[{"img": "foto_a"}],
                timeline={"events": [{"nadpis": "Karta {jan-cernak}"}]})
    ep.pridej(site, {1: "ego", 2: "jan-cernak"}, repo.root, today="2026-11-13")
    assert site["people"]["jan-cernak"]["added"] == "2026-11-06"
    assert site["people"]["jan-cernak"]["docs"][0]["added"] == site["docs"][0]["added"] == "2026-11-06"
    assert site["living"]["marek-1976"]["added"] == "2026-11-06"
    assert site["records"][0]["added"] == "2026-11-06"
    assert site["timeline"]["events"][0]["added"] == "2026-11-06"   # karta podle nadpisu v data/, ne v site.json
    assert [(c["slug"], c["field"]) for c in site["changes"]] == [("jan-cernak", "name"), ("jan-cernak", "status")]


def test_without_git_history_the_site_stays_as_it_was(tmp_path, capsys):
    os.makedirs(tmp_path / "data")
    site = dict(people={"ego": {}}, records=[{"key": "a"}])
    ep.pridej(site, {1: "ego"}, str(tmp_path), today="2026-11-13")
    assert site == dict(people={"ego": {}}, records=[{"key": "a"}])
    assert "POZOR" in capsys.readouterr().out


def test_memories_count_and_waiting_houses_wait(repo):
    repo.commit("2026-11-13", osoby_py=osoby({1: ("Ego", "fam")}),
                domy_json={"domy": [{"id": "a-1", "stav": "cekame"}, {"id": "a-2", "stav": "nalezeno"}]})
    repo.commit("2026-11-14", osoby_py=osoby({1: ("Ego", "fam")}),
                domy_json={"domy": [{"id": "a-1", "stav": "nalezeno"}, {"id": "a-2", "stav": "nalezeno"}]},
                vzpominky_json={"vzpominky": [{"id": "m1"}, {"id": "m2"}]})
    h = ep.history(repo.root, today="2026-11-15")
    assert h["houses"] == {"a-2": "2026-11-13", "a-1": "2026-11-14"}   # a dům hledaný 13. se počítá až od nálezu
    assert h["memories"] == {"m1": "2026-11-14", "m2": "2026-11-14"}

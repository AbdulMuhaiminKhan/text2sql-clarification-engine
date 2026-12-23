"""Engine tests with a fake LLM and SQLite: no API key or MySQL needed."""
import pytest

from text2sql import engine as engine_module
from text2sql.engine import Text2SQL
from text2sql.models import Analysis, CutoffQuestion, SQLFix


@pytest.fixture
def t(tmp_path):
    t = Text2SQL(f"sqlite:///{tmp_path / 'gym.db'}")
    with t.db.begin() as conn:
        conn.exec_driver_sql("CREATE TABLE Members (MemberID INTEGER PRIMARY KEY, FirstName TEXT)")
        conn.exec_driver_sql("INSERT INTO Members VALUES (1, 'Ahmed'), (2, 'Sofia')")
    return t


def fake_llm(monkeypatch, *replies):
    calls, replies = [], list(replies)

    def structured(system, user, model_cls, **_):
        calls.append({"system": system, "user": user})
        return replies.pop(0)
    monkeypatch.setattr(engine_module.llm, "structured", structured)
    return calls


def test_repair_keeps_the_users_clarifications(t, monkeypatch):
    calls = fake_llm(monkeypatch, Analysis(status="ready", sql="SELECT Nope FROM Members"),
                     SQLFix(sql="SELECT COUNT(*) FROM Members"))
    res = t.run("How many?", [("Which ones?", "Everyone who ever joined")])
    assert (res.status, res.repairs, res.rows) == ("ready", 1, [[2]])
    assert "Everyone who ever joined" in calls[1]["user"]


def test_repair_gives_up_after_the_limit(t, monkeypatch):
    bad = SQLFix(sql="SELECT Nope FROM Members")
    fake_llm(monkeypatch, Analysis(status="ready", sql=bad.sql), bad, bad)
    res = t.run("How many?")
    assert res.status == "error" and res.repairs == 2


def test_unsafe_sql_is_rejected_without_repair(t, monkeypatch):
    calls = fake_llm(monkeypatch, Analysis(status="ready", sql="DELETE FROM Members"))
    assert t.run("Remove everyone").status == "error"
    assert len(calls) == 1
    assert t.execute("SELECT COUNT(*) FROM Members")[1] == [[2]]


def test_colons_and_percent_signs_are_not_placeholders(t):
    assert t.execute("SELECT 'at :time, 100%'")[1] == [["at :time, 100%"]]


def test_a_made_up_cutoff_becomes_a_question(t, monkeypatch):
    ask = CutoffQuestion(clarifications=[{"question": "What is new?", "options": ["This month", "This year"]}])
    draft = Analysis(status="ready", sql="SELECT FirstName FROM Members ORDER BY MemberID DESC LIMIT 10")
    fake_llm(monkeypatch, draft, ask, draft, draft)
    res = t.run("Who are the new members?")
    assert (res.status, res.invented) == ("clarification_needed", ["LIMIT 10"])
    # Once the user has answered, or in the baseline, the draft runs as it is
    assert t.run("Who are the new members?", [("What is new?", "The last ten")]).status == "ready"
    assert t.run("Who are the new members?", clarify=False).status == "ready"

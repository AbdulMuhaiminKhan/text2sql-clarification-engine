"""Offline tests: no API key needed. Run: python -m pytest tests -q  (or python tests/test_offline.py)"""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

import pytest
from pydantic import ValidationError

from text2sql.models import Analysis
from text2sql.safety import check_read_only, UnsafeSQL


def test_safety_allows_select_and_cte():
    assert check_read_only("SELECT * FROM Members;")
    assert check_read_only("WITH a AS (SELECT 1) SELECT * FROM a")


@pytest.mark.parametrize("bad", [
    "DROP TABLE Members", "DELETE FROM Payments", "SELECT 1; DROP TABLE Members",
    "UPDATE Members SET Status='Active'", "SELECT SLEEP(10)",
    "SELECT * FROM Members INTO OUTFILE '/tmp/x'",
    # Each of these passed an earlier version of the guard and ran on MySQL 8.
    "SELECT user() /*! INTO OUTFILE '/tmp/x' */",
    "SELECT 1 /*!, SLEEP(2) */",
    "SELECT \"'\", SLEEP(2), \"'\"",
    "SELECT 1 # it's\n, SLEEP(2) -- '",
    "SELECT 1 -- it's\n, SLEEP(2) -- '",
    "SELECT 1--SLEEP(2)",
    "SELECT `SLEEP`(2)",
    "SELECT authentication_string FROM mysql.user",
    "SELECT * FROM `information_schema` . `tables`",
    "SELECT 'unclosed", "SELECT 1 /* unclosed",
    "WITH a AS (SELECT 1) DELETE FROM Members", "",
])
def test_safety_blocks(bad):
    with pytest.raises(UnsafeSQL):
        check_read_only(bad)


def test_safety_ignores_keywords_inside_strings():
    assert check_read_only("SELECT * FROM Payments WHERE Description LIKE '%update%'")


@pytest.mark.parametrize("ok", [
    'SELECT * FROM Payments WHERE Description LIKE "%update%"',
    "SELECT REPLACE(FirstName, 'a', 'b') FROM Members",
    "(SELECT 1) UNION (SELECT 2)",
    "SELECT 'it''s; fine', 'a\\'b'",
    "SELECT `Condition_` FROM Equipment",
    "SELECT 5 - -1",
])
def test_safety_allows_harmless_queries(ok):
    assert check_read_only(ok) == ok


def test_safety_runs_exactly_what_it_checked():
    assert check_read_only("SELECT 1 -- note\n, 2 /* more */ FROM a;") == "SELECT 1  \n, 2   FROM a"


def test_analysis_requires_sql_when_ready():
    with pytest.raises(ValidationError):
        Analysis(status="ready")


def test_analysis_requires_options_when_clarifying():
    with pytest.raises(ValidationError):
        Analysis(status="clarification_needed")
    a = Analysis(status="clarification_needed",
                 clarifications=[{"question": "By what?", "options": ["Revenue", "Orders"]}])
    assert a.clarifications[0].options == ["Revenue", "Orders"]


def test_gold_questions_wellformed():
    qs = json.load(open(os.path.join(os.path.dirname(__file__), "..", "eval", "questions.json")))
    assert len({q["id"] for q in qs}) == len(qs) >= 20
    for q in qs:
        assert q["gold_sql"].lower().startswith("select")
        assert ("answer" in q) == q["ambiguous"]
        assert q["split"] in ("original", "dev", "test")


if __name__ == "__main__":
    sys.exit(pytest.main([__file__, "-q"]))

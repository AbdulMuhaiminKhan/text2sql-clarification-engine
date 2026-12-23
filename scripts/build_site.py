"""Writes docs/data.js for the browser demo: the sample database as SQLite, and the recorded test runs.

Run from the repository root after changing sql/gym.sql or eval/results_local.json:
    python scripts/build_site.py
"""
import json
import re
import sqlite3
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def to_sqlite(mysql: str) -> str:
    """Tables and sample rows of gym.sql, with the MySQL-only column syntax translated."""
    sql = mysql[mysql.index("-- SECTION 2"):mysql.index("-- SECTION 4")]
    sql = re.sub(r"--[^\n]*", "", sql)
    sql = re.sub(r"ENUM\([^)]*\)", "TEXT", sql)
    sql = re.sub(r"\bINT\s+PRIMARY KEY AUTO_INCREMENT", "INTEGER PRIMARY KEY", sql)
    sql = re.sub(r"DECIMAL\(\d+,\d+\)", "REAL", sql)
    return re.sub(r"\n\s*\n+", "\n", sql).strip()


def main():
    schema = to_sqlite((ROOT / "sql/gym.sql").read_text(encoding="utf-8"))
    sqlite3.connect(":memory:").executescript(schema)  # fail here rather than in the browser
    questions = {q["id"]: q for q in json.loads((ROOT / "eval/questions.json").read_text(encoding="utf-8"))}
    test = json.loads((ROOT / "eval/results_local.json").read_text(encoding="utf-8"))["test"]
    engine = {r["id"]: r for r in test["engine"]}
    keep = ("asked", "sql", "correct")
    runs = [{
        "id": r["id"],
        "question": questions[r["id"]]["question"],
        "vague": r["ambiguous"],
        "answer": questions[r["id"]].get("answer"),
        "guess": {k: r[k] for k in keep},
        "engine": {k: engine[r["id"]][k] for k in keep},
    } for r in test["baseline"]]
    out = f"const GYM_SQL = {json.dumps(schema, ensure_ascii=False)};\nconst RUNS = {json.dumps(runs, ensure_ascii=False, indent=1)};\n"
    (ROOT / "docs/data.js").write_text(out, encoding="utf-8")
    print(f"docs/data.js: {len(runs)} questions")


if __name__ == "__main__":
    main()

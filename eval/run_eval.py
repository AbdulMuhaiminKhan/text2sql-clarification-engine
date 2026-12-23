"""Compare the naive baseline (always guess) with the clarification engine.

    python -m eval.run_eval                       # all questions, both setups
    python -m eval.run_eval --split test          # one split: original | dev | test
    python -m eval.run_eval --rescore eval/results.json   # re-grade saved SQL, no LLM calls

A query is correct when its result matches the gold query (see scoring.py) on the sample data
and on a larger generated database (see variant_db.py). Clarification answers for ambiguous
questions are scripted in questions.json. Asking on a clear question counts as a miss.
"""
import argparse
import json
import math
import os
import sys
import time
from pathlib import Path

from eval.scoring import same_info
from eval.variant_db import build
from text2sql import config
from text2sql.engine import Text2SQL

QUESTIONS = Path(__file__).parent / "questions.json"
DELAY = float(os.getenv("EVAL_DELAY", "4"))  # seconds between questions (free-tier rate limits)
# Building the second database needs CREATE rights, which the app's own user should not have.
EVAL_DATABASE_URL = os.getenv("EVAL_DATABASE_URL") or config.DATABASE_URL


def fetch(t: Text2SQL, sql: str):
    """Run a gold query without the row limit that applies to model queries."""
    with t.db.connect() as conn:
        res = conn.exec_driver_sql(sql, execution_options={"no_parameters": True})
        return list(res.keys()), [list(r) for r in res.fetchall()]


def grade(dbs, q, sql) -> list:
    """One True/False per database: does the query return what the gold query returns?"""
    verdicts = []
    for t in dbs:
        try:
            verdicts.append(same_info(*fetch(t, q["gold_sql"]), *t.execute(sql)))
        except Exception:  # noqa: BLE001 - a query that fails on either database is wrong
            verdicts.append(False)
    return verdicts


def ask(t: Text2SQL, q, use_engine: bool):
    """Return (asked, sql, error, invented cutoffs) for one question."""
    invented = []
    try:
        res = t.run(q["question"], clarify=use_engine)
        invented = res.invented
        asked = res.status == "clarification_needed"
        if asked and not q["ambiguous"]:
            return True, None, "asked on a clear question", invented
        if asked:
            res = t.run(q["question"], [(c.question, q["answer"]) for c in res.clarifications])
            if res.status == "clarification_needed":
                return True, None, "asked again after the answer", invented
        return asked, res.sql, res.error, invented
    except Exception as e:  # noqa: BLE001
        return False, None, f"{type(e).__name__}: {e}", invented


def run_mode(dbs, questions, use_engine: bool):
    rows_out = []
    for i, q in enumerate(questions):
        if i:
            time.sleep(DELAY)
        start = time.time()
        asked, sql, error, invented = ask(dbs[0], q, use_engine)
        row = {"id": q["id"], "split": q["split"], "ambiguous": q["ambiguous"], "asked": asked,
               "invented": invented, "sql": sql, "error": error, "seconds": round(time.time() - start, 1)}
        rows_out.append(set_grade(dbs, q, row))
        print(f"{q['id']} {'ok  ' if row['correct'] else 'MISS'} asked={asked} {row['seconds']}s", flush=True)
    return rows_out


def set_grade(dbs, q, row):
    on_sample, on_variant = grade(dbs, q, row["sql"]) if row["sql"] else (False, False)
    row["correct_on_sample"] = on_sample
    row["correct"] = on_sample and on_variant
    return row


def interval(hits: int, n: int) -> str:
    """95% Wilson interval: how far the true rate may be from the measured one."""
    z, p = 1.96, hits / n
    mid = (p + z * z / (2 * n)) / (1 + z * z / n)
    half = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / (1 + z * z / n)
    return f"{100 * (mid - half):.0f}-{100 * (mid + half):.0f}%"


def summarize(name, rows):
    def acc(sel):
        hits = sum(r["correct"] for r in sel)
        return f"{hits}/{len(sel)} = {100 * hits / len(sel):.0f}% ({interval(hits, len(sel))})" if sel else "-"
    amb = [r for r in rows if r["ambiguous"]]
    clear = [r for r in rows if not r["ambiguous"]]
    print(f"{name:<20} overall {acc(rows)}   clear {acc(clear)}   ambiguous {acc(amb)}   "
          f"asked on {sum(r['asked'] for r in amb)}/{len(amb)} ambiguous, "
          f"{sum(r['asked'] for r in clear)}/{len(clear)} clear")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--split", choices=["original", "dev", "test"])
    ap.add_argument("--setup", choices=["baseline", "engine"])
    ap.add_argument("--no-cutoff-check", action="store_true", help="switch off the made-up cutoff check")
    ap.add_argument("--ids", nargs="+", help="only these question ids")
    ap.add_argument("--rescore", type=Path, help="re-grade the SQL saved in this results file")
    ap.add_argument("--out", type=Path, default=Path(__file__).with_name("results_latest.json"))
    args = ap.parse_args()

    questions = [q for q in json.loads(QUESTIONS.read_text()) if args.split in (None, q["split"]) and (not args.ids or q["id"] in args.ids)]
    dbs = [Text2SQL(EVAL_DATABASE_URL, check_cutoffs=not args.no_cutoff_check), Text2SQL(build(EVAL_DATABASE_URL))]
    if args.rescore:
        results = json.loads(args.rescore.read_text())
        by_id = {q["id"]: q for q in questions}
        for setup in ("baseline", "engine"):
            results[setup] = [set_grade(dbs, by_id[r["id"]], r) for r in results.get(setup, []) if r["id"] in by_id]
    else:
        results = {"model": config.MODEL}
        for setup in ("baseline", "engine"):
            if args.setup in (None, setup):
                results[setup] = run_mode(dbs, questions, use_engine=setup == "engine")
    print()
    for setup in ("baseline", "engine"):
        for split in ("original", "dev", "test"):
            if rows := [r for r in results.get(setup, []) if r.get("split", "original") == split]:
                summarize(f"{setup}, {split}", rows)
    args.out.write_text(json.dumps(results, indent=2) + "\n")
    print(f"\nPer-question details: {args.out}")


if __name__ == "__main__":
    sys.exit(main())

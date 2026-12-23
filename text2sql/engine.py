from dataclasses import dataclass, field
from typing import Optional
from sqlalchemy import create_engine, event

from . import config, llm
from .cutoffs import invented_cutoffs
from .models import Analysis, CutoffQuestion, SQLFix
from .safety import check_read_only, UnsafeSQL
from .schema import get_schema_text, DOMAIN_NOTES

SYSTEM = """You are a careful Text-to-SQL assistant for a gym database ({dialect}).

{schema}

{notes}
Reference date (treat as "today"): {today}

Task: decide whether the user's question is specific enough to write ONE correct SQL query.
- If specific enough: status="ready" and put the query in "sql" (SELECT only, {dialect} syntax).
- If there are real ambiguities that would change the result: status="clarification_needed"
  with at most 2 clarifications, each with 2-4 concrete options. Do NOT write sql.
- Do not ask about things you can resolve from the schema or notes. Do not ask more than needed.
- If the user already answered clarifications (given below), treat those as settled and return "ready".
"""

BASELINE_SYSTEM = """You are a Text-to-SQL assistant for a gym database ({dialect}).

{schema}

Reference date (treat as "today"): {today}
Always return status="ready" with a single SELECT query. Never ask for clarification;
make your best guess."""

FIX_SYSTEM = """Fix the failing {dialect} query. Return JSON {{"sql": "..."}} only.
Keep the meaning the user asked for, including their clarifications.

{schema}

Reference date (treat as "today"): {today}"""


CUTOFF_SYSTEM = """A Text-to-SQL draft for a gym database uses a cutoff the user never gave.
Write one short question that asks what the user means by the vague word in their question,
with 2-4 concrete options. Do not write SQL.

{schema}

Reference date (treat as "today"): {today}"""


def _question_text(question: str, answers=None) -> str:
    user = f"Question: {question}"
    if answers:
        user += "\n\nUser clarifications:\n" + "\n".join(f"- {q} -> {a}" for q, a in answers)
    return user


def _limit_session(dbapi_conn, _record):
    """Second line of defense behind the SQL guard: MySQL itself refuses writes and slow queries."""
    with dbapi_conn.cursor() as cur:
        cur.execute("SET SESSION TRANSACTION READ ONLY")
        cur.execute(f"SET SESSION max_execution_time = {config.QUERY_TIMEOUT_MS}")


@dataclass
class Result:
    status: str  # ready | clarification_needed | error
    sql: Optional[str] = None
    columns: list = field(default_factory=list)
    rows: list = field(default_factory=list)
    clarifications: list = field(default_factory=list)
    repairs: int = 0
    error: Optional[str] = None
    invented: list = field(default_factory=list)  # cutoffs that made the engine ask


class Text2SQL:
    def __init__(self, database_url: str = config.DATABASE_URL, check_cutoffs: bool = True):
        self.check_cutoffs = check_cutoffs
        self.db = create_engine(database_url)
        self.dialect = self.db.dialect.name
        if self.dialect == "mysql":
            event.listen(self.db, "connect", _limit_session)
        self.schema = get_schema_text(self.db)

    def _ctx(self, tmpl: str) -> str:
        return tmpl.format(dialect=self.dialect, schema=self.schema,
                           notes=DOMAIN_NOTES, today=config.reference_date())

    def analyze(self, question: str, answers=None, clarify: bool = True) -> Analysis:
        system = self._ctx(SYSTEM if clarify else BASELINE_SYSTEM)
        return llm.structured(system, _question_text(question, answers), Analysis)

    def execute(self, sql: str):
        safe = check_read_only(sql)
        with self.db.connect() as conn:
            # no_parameters: the query is literal text, so ':x' and '%' are not placeholders
            res = conn.exec_driver_sql(safe, execution_options={"no_parameters": True})
            rows = [list(r) for r in res.fetchmany(config.MAX_ROWS)]
            return list(res.keys()), rows

    def run(self, question: str, answers=None, clarify: bool = True) -> Result:
        a = self.analyze(question, answers, clarify)
        if a.status == "clarification_needed":
            return Result("clarification_needed", clarifications=a.clarifications)
        if clarify and self.check_cutoffs and not answers:
            if invented := invented_cutoffs(a.sql, question, config.reference_date()):
                ask = llm.structured(
                    self._ctx(CUTOFF_SYSTEM),
                    f"Question: {question}\nDraft SQL:\n{a.sql}\nMade-up cutoff: {', '.join(invented)}",
                    CutoffQuestion)
                return Result("clarification_needed", clarifications=ask.clarifications, invented=invented)
        return self.execute_with_repair(question, a.sql, answers)

    def execute_with_repair(self, question: str, sql: str, answers=None) -> Result:
        repairs = 0
        while True:
            try:
                cols, rows = self.execute(sql)
                return Result("ready", sql=sql, columns=cols, rows=rows, repairs=repairs)
            except UnsafeSQL as e:
                return Result("error", sql=sql, error=str(e), repairs=repairs)
            except Exception as e:
                if repairs >= config.MAX_REPAIR_ATTEMPTS:
                    return Result("error", sql=sql, error=str(e), repairs=repairs)
                repairs += 1
                fix = llm.structured(
                    self._ctx(FIX_SYSTEM),
                    f"{_question_text(question, answers)}\n\nFailing SQL:\n{sql}\nError: {e}", SQLFix)
                sql = fix.sql

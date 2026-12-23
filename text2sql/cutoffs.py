"""Find cutoffs the LLM made up.

Asked for "big payments", a model may write `Amount >= 1000` without saying that 1000 was its own
idea. That number is visible in the SQL, so plain code can catch it: any limit, interval or
comparison with a number that the question does not mention is a guess worth asking about.
"""
import re

STRINGS = re.compile(r"'(?:[^'\\]|\\.|'')*'|\"(?:[^\"\\]|\\.|\"\")*\"")
CUTOFF = re.compile(
    r"(?:\bLIMIT|\bINTERVAL|\bBETWEEN|(?<![<>=!])(?:>=|<=|>|<)(?![<>=]))\s*(\d+(?:\.\d+)?)", re.I)
WORDS = {w: n for n, w in enumerate(
    "one two three four five six seven eight nine ten eleven twelve".split(), 1)}
WORDS.update(once=1, twice=2, half=2, dozen=12)
# "Two weeks" may become 14 days, "an hour" 60 minutes: a conversion, not a guess
UNITS = {"week": (7,), "month": (30, 31), "quarter": (3, 90), "year": (12, 365), "hour": (60,), "day": (24,)}
TRIVIAL = {0.0, 1.0}  # "> 0", "LIMIT 1" and "INTERVAL 1 MONTH" express no choice


def invented_cutoffs(sql: str, question: str, reference_date: str) -> list[str]:
    """Return the made-up cutoffs as they appear in the SQL, e.g. ['>= 1000', 'LIMIT 10']."""
    words = question.lower()
    given = {float(n) for n in re.findall(r"\d+(?:\.\d+)?", re.sub(r"(?<=\d),(?=\d{3}\b)", "", words))}
    given |= {float(WORDS[w]) for w in re.findall(r"[a-z]+", words) if w in WORDS}
    given |= {n * factor for unit, factors in UNITS.items() if re.search(rf"\b{unit}s?\b", words)
              for factor in factors for n in given | {1.0}}
    given |= {n + step for n in given for step in (-1, 1)}  # "more than 1" is also ">= 2"
    year = int(reference_date[:4])
    given |= TRIVIAL | {float(year + step) for step in (-1, 0, 1)}  # "this year"
    return [" ".join(m.group().split()) for m in CUTOFF.finditer(STRINGS.sub("''", sql))
            if float(m.group(1)) not in given]

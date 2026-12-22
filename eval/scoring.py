"""Decide whether a query result answers the question the gold query answers.

Extra columns, column order, row order and most column names are ignored. Two rules keep that
lenience from hiding mistakes:
- An ID only matches a column with the same name. Otherwise "member 3" would match a count of 3.
- A thing may be identified by its ID or by its name, so an answer without the ID still counts.
"""
import re
from datetime import date, datetime
from decimal import Decimal

NAME_COLUMNS = {"firstname", "lastname", "planname", "classname", "equipmentname"}


def col_key(name) -> str:
    return re.sub(r"[^a-z0-9]", "", str(name).lower())


def is_id(name) -> bool:
    """MemberID, member_id and Id are IDs; COUNT(MemberID) and TotalPaid are not."""
    return re.fullmatch(r"\w*(ID|Id|_id)|id", str(name)) is not None


def norm(v):
    if isinstance(v, (Decimal, float, int)) and not isinstance(v, bool):
        return round(float(v), 2)
    if isinstance(v, datetime) and not (v.hour or v.minute or v.second):
        return v.date().isoformat()
    if isinstance(v, (date, datetime)):
        return v.isoformat(sep=" ") if isinstance(v, datetime) else v.isoformat()
    return str(v).strip().lower()


def _alternatives(gold_cols):
    """Column positions that must match: IDs plus values, or names plus values."""
    keys = [col_key(c) for c in gold_cols]
    ids = [i for i, c in enumerate(gold_cols) if is_id(c)]
    names = [i for i, k in enumerate(keys) if k in NAME_COLUMNS]
    values = [i for i in range(len(keys)) if i not in ids and i not in names]
    return [group + values for group in (ids, names) if group] or [values]


def _cell_matches(gold_col, gold_value, got_cols, got_row) -> bool:
    key, want = col_key(gold_col), norm(gold_value)
    for col, value in zip(got_cols, got_row):
        got_key, got = col_key(col), norm(value)
        if is_id(gold_col):
            if got_key == key and got == want:
                return True
        elif is_id(col):
            continue
        elif got == want:
            return True
        elif key in NAME_COLUMNS and isinstance(got, str):
            if got.startswith(f"{want} ") or got.endswith(f" {want}"):  # "James Wilson"
                return True
    return False


def same_info(gold_cols, gold_rows, got_cols, got_rows) -> bool:
    if len(gold_rows) != len(got_rows):
        return False
    for alternative in _alternatives(gold_cols):
        pool = list(got_rows)
        for gold_row in gold_rows:
            hit = next((i for i, row in enumerate(pool) if all(
                _cell_matches(gold_cols[c], gold_row[c], got_cols, row) for c in alternative)), None)
            if hit is None:
                break
            pool.pop(hit)
        else:
            return True
    return False

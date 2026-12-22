"""Read-only guard. LLM-generated SQL must never modify data.

The query is tokenized first, so the text that is checked is exactly the text that is
executed: comments are removed from the returned query, not just from the checked copy.
"""
import re

# Order matters: at each position the first matching alternative wins.
TOKEN = re.compile(
    r"""(?P<exec_comment>/\*(?:!|M!|\+))            # MySQL runs the text inside /*! ... */
      | (?P<comment>/\*.*?\*/|\#[^\n]*|--(?=\s|$)[^\n]*)   # MySQL needs a space after --
      | (?P<string>'(?:[^'\\]|\\.|'')*'|"(?:[^"\\]|\\.|"")*")
      | (?P<ident>`(?:[^`]|``)*`)
      | (?P<broken>/\*|['"`])                       # never closed
      | (?P<code>.)""",
    re.S | re.X)

FORBIDDEN = re.compile(
    r"\b(update|delete|drop|alter|truncate|create|grant|revoke|call|into|"
    r"(?:insert|replace)(?!\s*\())\b", re.I)  # INSERT() and REPLACE() are string functions
FORBIDDEN_FUNCTIONS = re.compile(
    r"\b(sleep|benchmark|load_file|get_lock|release_lock|release_all_locks|"
    r"master_pos_wait|source_pos_wait|wait_for_executed_gtid_set)\b\s*\(", re.I)
SYSTEM_SCHEMAS = re.compile(r"\b(mysql|information_schema|performance_schema|sys)\b\s*\.", re.I)


class UnsafeSQL(ValueError):
    pass


def check_read_only(sql: str) -> str:
    """Return the query without comments, or raise UnsafeSQL."""
    kept, bare, idents = [], [], []  # to run / no quoted text / identifiers unquoted
    for m in TOKEN.finditer(sql):
        kind, tok = m.lastgroup, m.group()
        if kind == "exec_comment":
            raise UnsafeSQL("Executable comments are not allowed")
        if kind == "broken":
            raise UnsafeSQL("Unclosed quote or comment")
        if kind == "comment":
            tok = shown = unquoted = " "
        elif kind == "string":
            shown = unquoted = "''"
        elif kind == "ident":
            shown, unquoted = "``", tok[1:-1]
        else:
            shown = unquoted = tok
        kept.append(tok)
        bare.append(shown)
        idents.append(unquoted)

    checked = "".join(bare).strip().rstrip("; \t\r\n")
    if ";" in checked:
        raise UnsafeSQL("Multiple statements are not allowed")
    if not re.match(r"[\s(]*(select|with)\b", checked, re.I):
        raise UnsafeSQL("Only SELECT queries are allowed")
    if m := FORBIDDEN.search(checked):
        raise UnsafeSQL(f"Forbidden keyword: {m.group(1)}")
    unquoted = "".join(idents)
    if m := FORBIDDEN_FUNCTIONS.search(unquoted):
        raise UnsafeSQL(f"Forbidden function: {m.group(1)}")
    if m := SYSTEM_SCHEMAS.search(unquoted):
        raise UnsafeSQL(f"System schema is not allowed: {m.group(1)}")
    return "".join(kept).strip().rstrip("; \t\r\n")

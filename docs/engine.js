// The gym database and the read-only guard, running in the browser.

// Port of text2sql/safety.py. The query is tokenized first, so the checked text is the executed text.
const TOKEN = /(?<exec>\/\*(?:!|M!|\+))|(?<comment>\/\*[\s\S]*?\*\/|#[^\n]*|--(?=\s|$)[^\n]*)|(?<string>'(?:[^'\\]|\\[\s\S]|'')*'|"(?:[^"\\]|\\[\s\S]|"")*")|(?<ident>`(?:[^`]|``)*`)|(?<broken>\/\*|['"`])|(?<code>[\s\S])/g;
const FORBIDDEN = /\b(update|delete|drop|alter|truncate|create|grant|revoke|call|into|(?:insert|replace)(?!\s*\())\b/i;
const FORBIDDEN_FUNCTIONS = /\b(sleep|benchmark|load_file|get_lock|release_lock|release_all_locks|master_pos_wait|source_pos_wait|wait_for_executed_gtid_set)\b\s*\(/i;
const SYSTEM_SCHEMAS = /\b(mysql|information_schema|performance_schema|sys)\b\s*\./i;

function checkReadOnly(sql) {
  let kept = "", bare = "", idents = "";
  for (const m of sql.matchAll(TOKEN)) {
    const g = m.groups;
    let token = m[0], shown = token, unquoted = token;
    if (g.exec !== undefined) throw new Error("Executable comments are not allowed");
    if (g.broken !== undefined) throw new Error("Unclosed quote or comment");
    if (g.comment !== undefined) token = shown = unquoted = " ";
    else if (g.string !== undefined) shown = unquoted = "''";
    else if (g.ident !== undefined) { shown = "``"; unquoted = token.slice(1, -1); }
    kept += token;
    bare += shown;
    idents += unquoted;
  }
  const checked = bare.trim().replace(/[; \t\r\n]+$/, "");
  if (checked.includes(";")) throw new Error("Multiple statements are not allowed");
  if (!/^[\s(]*(select|with)\b/i.test(checked)) throw new Error("Only SELECT queries are allowed");
  let bad;
  if ((bad = checked.match(FORBIDDEN))) throw new Error("Forbidden keyword: " + bad[1]);
  if ((bad = idents.match(FORBIDDEN_FUNCTIONS))) throw new Error("Forbidden function: " + bad[1]);
  if ((bad = idents.match(SYSTEM_SCHEMAS))) throw new Error("System schema is not allowed: " + bad[1]);
  return kept.trim().replace(/[; \t\r\n]+$/, "");
}

// The recorded queries are MySQL. These few date functions are all SQLite lacks to run them.
const toSqlite = sql => sql.replace(
  /DATE_SUB\(\s*('[^']*'|CURDATE\(\))\s*,\s*INTERVAL\s+(\d+)\s+(DAY|MONTH|YEAR)\s*\)/gi, "date($1, '-$2 $3')");

async function openGym(SQL) {
  const db = new SQL.Database();
  db.exec(GYM_SQL);
  db.create_function("YEAR", d => d && +d.slice(0, 4));
  db.create_function("MONTH", d => d && +d.slice(5, 7));
  db.create_function("CURDATE", () => new Date().toISOString().slice(0, 10));
  db.create_function("DATE_FORMAT", (d, f) => d && f.replace("%Y", d.slice(0, 4)).replace("%m", d.slice(5, 7)).replace("%d", d.slice(8, 10)));
  return sql => {
    const result = db.exec(toSqlite(checkReadOnly(sql)));
    return result.length ? { columns: result[0].columns, rows: result[0].values } : { columns: [], rows: [] };
  };
}

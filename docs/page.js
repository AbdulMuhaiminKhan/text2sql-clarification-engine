const $ = id => document.getElementById(id);
const el = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};

const MEANINGS = {
  paid: {
    sql: "SELECT m.FirstName, m.LastName, SUM(p.Amount) AS Paid\nFROM Members m\nJOIN Payments p ON p.MemberID = m.MemberID\nGROUP BY m.MemberID\nORDER BY Paid DESC\nLIMIT 1",
    say: r => `has paid the gym ${r[2].toFixed(2)} euros in total.`,
  },
  came: {
    sql: "SELECT m.FirstName, m.LastName, COUNT(*) AS Classes\nFROM Members m\nJOIN ClassBookings b ON b.MemberID = m.MemberID\nWHERE b.AttendanceStatus = 'Attended'\nGROUP BY m.MemberID\nORDER BY Classes DESC\nLIMIT 1",
    say: r => `came to ${r[2]} classes, more than anyone else.`,
  },
  stayed: {
    sql: "SELECT FirstName, LastName, JoinDate\nFROM Members\nWHERE Status = 'Active'\nORDER BY JoinDate\nLIMIT 1",
    say: r => `joined on ${new Date(r[2] + "T12:00").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}, before every other active member.`,
  },
};

function showSql(pre, sql) {
  pre.replaceChildren(...sql.split(/\b(SELECT|FROM|JOIN|LEFT|ON|WHERE|GROUP BY|ORDER BY|HAVING|LIMIT|AND|OR|AS|DESC|IN|NOT|BETWEEN)\b/)
    .map((part, i) => (i % 2 ? el("b", { textContent: part }) : part)));
}

function table({ columns, rows }) {
  if (!rows.length) return el("p", { textContent: "No rows." });
  const shown = rows.slice(0, 5);
  const box = el("div", { className: "table", tabIndex: 0 },
    el("table", {},
      el("thead", {}, el("tr", {}, ...columns.map(c => el("th", { scope: "col", textContent: c })))),
      el("tbody", {}, ...shown.map(r => el("tr", {}, ...r.map(v => el("td", { textContent: v === null ? "none" : typeof v === "number" && !Number.isInteger(v) ? v.toFixed(2) : v })))))));
  box.setAttribute("aria-label", "Query result");
  return rows.length > 5 ? el("div", {}, box, el("p", { textContent: `and ${rows.length - 5} more rows` })) : box;
}

function mark(ok, label) {
  const span = el("span", { className: "mark " + (ok ? "yes" : "no") });
  span.innerHTML = `<svg viewBox="0 0 12 12" role="img" aria-label="${label} ${ok ? "right" : "wrong"}"><path d="${ok ? "M2 6.5 5 9.5 10 3" : "M2.5 2.5l7 7m0-7l-7 7"}"/></svg>`;
  return span;
}

const pressOnly = (group, button) => group.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", b === button));

function start(query) {
  const rack = document.querySelector(".rack");
  rack.addEventListener("click", e => {
    const button = e.target.closest("button");
    if (!button) return;
    const { sql, say } = MEANINGS[button.dataset.meaning];
    const row = query(sql).rows[0];
    pressOnly(rack, button);
    $("name").textContent = `${row[0]} ${row[1]}`;
    $("why").textContent = say(row);
    showSql($("hero-sql"), sql);
  });

  const vague = RUNS.filter(r => r.vague), clear = RUNS.filter(r => !r.vague);
  const right = (runs, who) => runs.filter(r => r[who].correct).length;
  $("score-guess").textContent = right(vague, "guess");
  $("score-engine").textContent = right(vague, "engine");
  $("clear-guess").textContent = right(clear, "guess");
  $("clear-engine").textContent = right(clear, "engine");

  const block = (run, title, text) => {
    const pre = el("pre", { tabIndex: 0 });
    pre.setAttribute("aria-label", "The query");
    showSql(pre, run.sql);
    return el("div", { className: "run-block" }, el("h4", {}, mark(run.correct, title), title), el("p", { textContent: text }), pre, table(query(run.sql)));
  };
  const show = (run, button) => {
    pressOnly($("list"), button);
    const asked = run.engine.asked ? `It asked, and was told: “${run.answer}”.` : `It didn't ask this time. The person meant: “${run.answer}”.`;
    $("detail").replaceChildren(el("h3", { textContent: run.question }), block(run.guess, "Guessing", "It answered straight away."), block(run.engine, "Asking first", asked));
  };
  vague.forEach(run => {
    const button = el("button", { type: "button" }, run.question, mark(run.guess.correct, "Guessing"), mark(run.engine.correct, "Asking"));
    button.onclick = () => show(run, button);
    $("list").append(button);
  });
  $("list").querySelectorAll("button")[vague.findIndex(r => r.id === "t27")].click();

  const tries = {
    "A normal read": "SELECT ClassName, Room FROM FitnessClasses WHERE MaxCapacity <= 15",
    "Delete a table": "DROP TABLE Members",
    "Hide a second command": "SELECT 1; DELETE FROM Payments",
    "Steal password hashes": "SELECT authentication_string FROM mysql.user",
    "Smuggle it in a comment": "SELECT 1 /*!, SLEEP(20) */",
    "Freeze the server": "SELECT \"'\", SLEEP(20), \"'\"",
  };
  const run = () => {
    try {
      const result = query($("query").value);
      $("verdict").textContent = "Allowed. It only reads.";
      $("output").replaceChildren(table(result));
    } catch (error) {
      const guard = /not allowed|Forbidden|Only SELECT|Unclosed/.test(error.message);
      $("verdict").textContent = guard ? `Blocked. ${error.message}.` : `The guard let it through, but the database says: ${error.message}`;
      $("output").replaceChildren();
    }
  };
  for (const [name, sql] of Object.entries(tries)) {
    const button = el("button", { type: "button", textContent: name });
    button.setAttribute("aria-pressed", "false");
    button.onclick = () => { pressOnly($("tries"), button); $("query").value = sql; run(); };
    $("tries").append(button);
  }
  $("query").value = tries["Hide a second command"];
  $("query").addEventListener("input", () => pressOnly($("tries"), null));
  $("run").onclick = run;
}

showSql($("hero-sql"), MEANINGS.paid.sql.replace(/SUM[\s\S]*/, "…"));
initSqlJs({ locateFile: () => "vendor/sql-wasm-browser.wasm" }).then(openGym).then(start).catch(() => {
  $("why").textContent = "The database could not load. Reload the page to try again.";
});

// Reads and writes plans as CSV. It understands OnCourse's export and this site's own.
import {QN, state, label, programOf} from "./util.js";
import {WAYS, waysOf} from "./requirements.js";
import {guess, newId, statusIn} from "./plan.js";

export function parse(text) {
  const rows = [[]];
  let cell = "",
    quoted = false;
  const endCell = () => {
    rows.at(-1).push(cell);
    cell = "";
  };
  text = text.replace(/^\ufeff/, "").replace(/\r\n?/g, "\n");
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted && ch === '"' && text[i + 1] === '"') cell += text[++i];
    else if (ch === '"') quoted = !quoted;
    else if (ch === "," && !quoted) endCell();
    else if (ch === "\n" && !quoted) {
      endCell();
      rows.push([]);
    } else cell += ch;
  }
  endCell();
  const [head, ...body] = rows.filter((r) => r.some((c) => c.trim()));
  return (body || []).map((r) => Object.fromEntries(head.map((h, i) => [h.trim(), (r[i] ?? "").trim()])));
}
function term(name) {
  if (name === "Ideas") return "";
  const [, quarter, year] = name?.match(/^(\w+) (\d{4})$/) || [],
    q = QN.indexOf(quarter);
  return q < 0 ? null : `${year - (q ? 1 : 0)}-${q}`;
}
// OnCourse names only the Way it counted, so the course list adds the other one.
const ways = (row, known) =>
  [
    ...new Set([
      ...(row["Ways"] ?? row["GERs Counted"] ?? "").split(";"),
      ...(row["Ways"] == null ? known : []),
    ]),
  ]
    .map((w) =>
      w
        .trim()
        .replace(/^WAYS?-/, "")
        .replace("A-II", "AII"),
    )
    .filter((w, i, all) => WAYS[w] && all.indexOf(w) === i)
    .slice(0, 2);

// Sorts the file's rows into new courses, ones already in the plan, and rows that can't be read.
export function readPlan(text) {
  const found = {courses: [], existing: 0, unread: []},
    key = (c) => c.code + "|" + (c.term || ""),
    seen = new Set(state.items.map(key));
  for (const row of parse(text)) {
    const code = (row["Course Code"] || "").replace(/\s+/g, " ").toUpperCase(),
      units = Number(row["Units"]),
      t = term(row["Quarter"]);
    if (!code || t == null || !row["Units"] || !(units >= 0 && units <= 30)) {
      found.unread.push(code || "a row with no course code");
      continue;
    }
    const c = {
      id: newId(),
      code,
      title: row["Course Title"] || "",
      units,
      term: t,
      status: ["done", "planned", "maybe"].includes(row["Status"])
        ? row["Status"]
        : row["Selected"] === "No"
          ? "maybe"
          : statusIn(t),
      program: state.programs.find((p) => p.name === row["Counts Toward"])?.id || guess(code),
      ways: ways(row, state.catalog?.get(code)?.ways || []),
      notes: row["Notes"] || "",
      repeat: false,
    };
    if (seen.has(key(c))) found.existing++;
    else found.courses.push(c);
    seen.add(key(c));
  }
  return found;
}
export function writePlan() {
  const quote = (v) => {
    v = String(v ?? "");
    return /[",\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
  };
  const rows = [
    ["Quarter", "Course Code", "Course Title", "Units", "Status", "Counts Toward", "Ways", "Notes"],
    ...[...state.items]
      .sort((a, b) => (a.term || "9").localeCompare(b.term || "9") || a.code.localeCompare(b.code))
      .map((c) => [
        label(c.term),
        c.code,
        c.title,
        c.units,
        c.status,
        programOf(c).name,
        waysOf(c).join("; "),
        c.notes,
      ]),
  ];
  return "\ufeff" + rows.map((r) => r.map(quote).join(",")).join("\r\n");
}

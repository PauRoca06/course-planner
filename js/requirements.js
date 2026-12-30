// Ways, other university requirements and unit totals.
import {$, el, units, plural, programs, programOf, programColor} from "./util.js";

export const WAYS = {
  AII: ["Aesthetic and interpretive", 2],
  SMA: ["Scientific method", 2],
  SI: ["Social inquiry", 2],
  AQR: ["Applied quantitative", 1],
  CE: ["Creative expression", 1],
  EDP: ["Difference and power", 1],
  ER: ["Ethical reasoning", 1],
  FR: ["Formal reasoning", 1],
};
export const waysOf = (c) => (Array.isArray(c.ways) ? c.ways : [c.way]).filter((k) => WAYS[k]);

// Give each course at most one Way so that as many places as possible are filled. Done courses go first.
export function assign(list) {
  const slots = Object.entries(WAYS).flatMap(([k, [, n]]) => Array.from({length: n}, () => ({k, c: null}))),
    seen = new Set();
  const place = (c, tried) => {
    const fit = waysOf(c).flatMap((k) => slots.filter((s) => s.k === k)),
      free = fit.find((s) => !s.c);
    if (free) {
      free.c = c;
      return true;
    }
    for (const s of fit)
      if (!tried.has(s)) {
        tried.add(s);
        if (place(s.c, tried)) {
          s.c = c;
          return true;
        }
      }
    return false;
  };
  [...list]
    .sort(
      (a, b) =>
        (a.status !== "done") - (b.status !== "done") ||
        a.term.localeCompare(b.term) ||
        a.code.localeCompare(b.code),
    )
    .forEach((c) => {
      if (seen.has(c.code) || !waysOf(c).some((k) => k === "CE" || c.units >= 3)) return;
      seen.add(c.code);
      place(c, new Set());
    });
  return slots;
}
function reqRow(name, need, cs, missing = "Missing") {
  const d = cs.filter((c) => c.status === "done").length,
    p = el("span", "pips");
  p.setAttribute("role", "img");
  p.setAttribute("aria-label", `${d} done, ${cs.length} of ${need} covered`);
  for (let i = 0; i < need; i++) p.append(el("span", "pip" + (i < d ? " d" : i < cs.length ? " p" : "")));
  return el(
    "div",
    "way",
    el("span", "", name),
    p,
    el("span", "wc" + (cs.length ? "" : " no"), cs.map((c) => c.code).join(", ") || missing),
  );
}
export function renderReqs(firm, checks) {
  const byDone = (a, b) => (a.status !== "done") - (b.status !== "done");
  const slots = assign(firm),
    got = slots.filter((s) => s.c);
  $("wsum").textContent =
    `${got.length} of ${slots.length} covered, ${got.filter((s) => s.c.status === "done").length} done`;
  $("ways").replaceChildren(
    ...Object.entries(WAYS).map(([k, [n, need]]) => {
      const cs = slots
        .filter((s) => s.k === k && s.c)
        .map((s) => s.c)
        .sort(byDone);
      if (cs.length < need) checks.push([`${n} (${k}) needs ${plural(need - cs.length, "more course")}.`]);
      return reqRow(`${n} (${k})`, need, cs);
    }),
  );
  const pick = (re, n) =>
    [
      ...new Map(
        firm
          .filter((c) => re.test(c.code))
          .sort(byDone)
          .map((c) => [c.code, c]),
      ).values(),
    ].slice(0, n);
  $("gers").replaceChildren(
    reqRow("COLLEGE", 2, pick(/^COLLEGE /, 2)),
    reqRow("Writing 1", 1, pick(/^PWR 1/, 1)),
    reqRow("Writing 2", 1, pick(/^PWR 2/, 1)),
    el(
      "p",
      "note",
      "The language requirement isn’t tracked here, because a test score or placement can cover it. Check it in MAP, along with your degree requirements.",
    ),
  );
  const done = firm.filter((c) => c.status === "done"),
    plan = firm.filter((c) => c.status !== "done"),
    tb = el("table");
  tb.append(el("tr", "", ...["", "Done", "Planned", "Total"].map((x) => el("th", "", x))));
  const line = (name, f, color) => {
    const dot = color && el("span", "dot");
    if (dot) dot.style.setProperty("--c", color);
    tb.append(
      el(
        "tr",
        color ? "" : "tot",
        el("td", "", dot || null, name),
        ...[done, plan, firm].map((a) => el("td", "", units(a.filter(f)))),
      ),
    );
  };
  for (const p of programs()) line(p.name, (c) => programOf(c).id === p.id, programColor(p));
  line("All courses", () => true);
  $("units").replaceChildren(tb);
}

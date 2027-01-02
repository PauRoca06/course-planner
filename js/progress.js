// One card per degree: what's covered, what's planned and what's missing.
import {$, state, el, units, plural, programColor} from "./util.js";
import {go} from "./pages.js";
import {audit} from "./audit.js";

const amount = (n, by) => (by === "unit" ? plural(n, "unit") : plural(n, by));

function bar(done, got, need) {
  const b = el("div", "bar", el("i", "d"), el("i", "p"));
  const share = (n) => Math.min(100, (n / need) * 100);
  b.children[0].style.width = share(done) + "%";
  b.children[1].style.width = share(got) - share(done) + "%";
  b.setAttribute("role", "img");
  b.setAttribute("aria-label", `${done} done, ${got} of ${need} covered`);
  return b;
}
// A small summary for the top of the planner. It opens the full requirements.
export function tile(name, color, done, got, need, text) {
  const dot = el("span", "dot"),
    b = el(
      "button",
      "tile",
      el("span", "tn", color ? dot : null, name),
      el("b", "", text),
      bar(done, got, need),
    );
  if (color) dot.style.setProperty("--c", color);
  b.onclick = () => go({view: "reqs"});
  return b;
}
function degreeTile({program, degree, rows, extra}) {
  const color = programColor(program);
  if (!degree) return tile(program.name, color, 0, 0, 1, plural(units(extra), "unit"));
  const share = (key) => rows.reduce((sum, r) => sum + Math.min(1, r[key] / r.need), 0),
    covered = rows.filter((r) => !r.short).length;
  return tile(program.name, color, share("done"), share("got"), rows.length, `${covered} of ${rows.length}`);
}
function chips(courses) {
  return courses.map((c) => {
    const b = el("button", "chip" + (c.status === "done" ? " d" : ""), c.code);
    b.dataset.course = c.id;
    b.title = c.title;
    return b;
  });
}
function row(r) {
  const state = r.short
    ? el("span", "no", `${amount(r.short, r.by)} missing`)
    : el("span", "ok", r.done >= r.need ? "Done" : "Planned");
  return el(
    "div",
    "part",
    el(
      "div",
      "ph2",
      el("span", "", r.name),
      el("span", "note", `${r.got} of ${amount(r.need, r.by)}`),
      state,
    ),
    bar(r.done, r.got, r.need),
    el("div", "chips", ...chips(r.courses)),
    r.note ? el("p", "note", r.note) : null,
  );
}
function card({program, degree, rows, extra, units: total, done}) {
  const dot = el("span", "dot");
  dot.style.setProperty("--c", programColor(program));
  const head = el("h2", "", dot, program.name);
  if (!degree)
    return el(
      "div",
      "card",
      head,
      el("p", "", `${plural(units(extra), "unit")} so far`),
      el("div", "chips", ...chips(extra)),
      el("p", "note", "The site doesn’t know this degree’s requirements, so it only adds up the units."),
    );
  const covered = rows.filter((r) => !r.short).length,
    link = el("a", "", "Official requirements");
  link.href = degree.source;
  link.target = "_blank";
  link.rel = "noopener";
  if (degree.detail) head.append(el("span", "sub", degree.detail));
  return el(
    "div",
    "card",
    head,
    el(
      "p",
      "big",
      el("b", "", `${covered} of ${rows.length}`),
      " requirements covered, ",
      el("b", "", total),
      degree.units ? ` of ${degree.units} units` : " units",
      done ? ` (${done} done)` : "",
    ),
    ...rows.map(row),
    extra.length
      ? el("div", "part", el("p", "note", "Also fits, but not needed"), el("div", "chips", ...chips(extra)))
      : null,
    el("p", "note", link),
  );
}
export function renderDegrees(firm, checks) {
  const reports = audit(firm, state.programs);
  state.counted = new Map();
  for (const {program, rows, used, extra} of reports) {
    for (const c of extra) state.counted.set(c.id, {program});
    for (const c of used)
      state.counted.set(c.id, {program, part: rows.find((r) => r.courses.includes(c)).name});
    for (const r of rows)
      if (r.short)
        checks.push([`${program.name}: ${r.name} needs ${amount(r.short, r.by).replace(" ", " more ")}.`]);
  }
  $("degrees").replaceChildren(...reports.map(card));

  const masters = reports.some((r) => r.degree?.masters),
    need = masters ? 225 : 180,
    done = units(firm.filter((c) => c.status === "done")) + state.credit,
    total = units(firm) + state.credit;
  if (state.items.length && total < need)
    checks.push([
      `Your plan has ${total} of the ${need} units you need to graduate, counting AP and transfer.`,
    ]);
  $("total").replaceChildren(
    el("p", "big", el("b", "", total), ` of ${need} units (${done} done)`),
    bar(done, total, need),
    el(
      "p",
      "note",
      masters
        ? "180 for the bachelor’s and 45 for the master’s. No course counts for both."
        : "180 for the bachelor’s.",
    ),
  );
  if (document.activeElement !== $("credit")) $("credit").value = state.credit || "";
  return [...reports.map(degreeTile), tile("Units", null, done, total, need, `${total} of ${need}`)];
}

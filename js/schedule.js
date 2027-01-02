// Week calendar and the sections pinned for one quarter.
import {$, DAY, state, el, split, label, units, inTerm, time} from "./util.js";
import {openCourse} from "./course.js";
import {remove} from "./actions.js";
import {chosen, sectionList, unitPicker} from "./sections.js";

export function renderSchedule() {
  const list = inTerm(state.term),
    evs = [];
  list.forEach((c, i) =>
    chosen(c).forEach((s) =>
      s.meets.forEach((m) => m.days.forEach((d) => evs.push({d, a: m.start, b: m.end, c, i}))),
    ),
  );
  const from = Math.min(9, ...evs.map((e) => (e.a / 60) | 0)),
    to = Math.max(17, ...evs.map((e) => Math.ceil(e.b / 60)));
  const grid = el("div", "grid", ...DAY.map(() => el("i")));
  grid.style.setProperty("--h", to - from);
  for (let h = from; h < to; h++) {
    const r = el("div", "hr", el("span", "", `${h % 12 || 12} ${h < 12 ? "AM" : "PM"}`));
    r.style.top = (h - from) * 34 + "px";
    if (h === from) r.style.borderColor = "transparent";
    grid.append(r);
  }
  evs.sort((x, y) => x.a - y.a);
  const hit = (x, y) => x !== y && x.d === y.d && x.a < y.b && y.a < x.b,
    clash = new Set();
  for (const e of evs) {
    const used = evs.filter((o) => o.lane != null && hit(e, o)).map((o) => o.lane);
    e.lane = 0;
    while (used.includes(e.lane)) e.lane++;
  }
  for (const e of evs) {
    const o = evs.filter((x) => hit(e, x)),
      n = Math.max(e.lane, ...o.map((x) => x.lane)) + 1,
      b = el("button", "ev", e.c.code);
    o.forEach((x) => {
      if (x.c !== e.c) clash.add([e.c.code, x.c.code].sort().join(" and "));
    });
    b.style.cssText = `--c:var(--c${e.i % 8});top:${(e.a / 60 - from) * 34 + 1}px;height:${((e.b - e.a) / 60) * 34 - 2}px;left:calc(${(e.d + e.lane / n) * 20}% + 2px);width:calc(${20 / n}% - 4px)`;
    b.title = `${e.c.code}, ${time({start: e.a, end: e.b})}`;
    b.onclick = () => openCourse(e.c);
    grid.append(b);
  }
  $("cal").replaceChildren(el("div", "days", ...DAY.map((d) => el("span", "", d))), grid);
  $("tname").textContent = label(state.term);
  const known = state.catalog && split(state.term)[0] === state.catalogYear,
    may = units(list.filter((c) => c.status === "maybe"));
  $("tmeta").replaceChildren(
    "Pinned units: ",
    el("b", "", units(list) - may),
    may ? ` + ${may} maybe` : "",
    known || !state.catalog
      ? ""
      : `. Class times are only available for ${state.catalogYear}–${String(state.catalogYear + 1).slice(2)}.`,
    ...[...clash].map((x) => el("span", "bad", x + " overlap.")),
  );
  $("pins").replaceChildren(
    ...list.map((c, i) => {
      const dot = el("span", "dot"),
        b = el("button", "", dot, el("span", "", el("b", "", c.code), el("span", "ct", c.title))),
        x = el("button", "x", "×"),
        p = el("div", "pin", el("div", "ph", b, unitPicker(c), x));
      dot.style.setProperty("--c", `var(--c${i % 8})`);
      b.onclick = () => openCourse(c);
      x.setAttribute("aria-label", "Remove " + c.code);
      x.onclick = () => remove(c);
      const sections = sectionList(c);
      p.append(...sections);
      if (known && !sections.length) p.append(el("p", "note", "No class listed this quarter."));
      return p;
    }),
  );
  if (!list.length)
    $("pins").append(el("p", "note", "Nothing here yet. Search for a course to add it to this quarter."));
}

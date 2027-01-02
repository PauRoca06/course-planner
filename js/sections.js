// A course's class times and units, with controls to choose them.
import {DAY, state, el, split, plural, time, save} from "./util.js";
import {setUnits} from "./actions.js";
import {unitRange} from "./offered.js";
import {store} from "./store.js";

export const sectionsOf = (c, t = c.term) => {
  if (!t || !state.catalog) return [];
  const [y, q] = split(t);
  return (y === state.catalogYear && state.catalog.get(c.code)?.quarters[q]) || [];
};
// Until you choose, the first section that has a meeting time is used.
export const chosen = (c) => {
  const s = sectionsOf(c);
  return Array.isArray(c.sections)
    ? s.filter((x) => c.sections.includes(x.id))
    : s.filter((x) => x.meets.length).slice(0, 1);
};
const times = (s) =>
  s.meets.map((m) => m.days.map((d) => DAY[d]).join(" ") + ", " + time(m)).join("; ") || "No set time";

// The sections in one quarter, the rest folded away when there are many.
// They can be ticked when that's the quarter the course is planned for.
export function sectionList(c, t = c.term) {
  const all = sectionsOf(c, t),
    mine = !!c.id && c.term === t,
    on = mine ? chosen(c).map((s) => s.id) : [];
  const row = (s) => {
    const text = [el("span", "", `${s.id} ${s.type}`), el("span", "", times(s))];
    if (!mine) return el("div", "sec", ...text);
    const x = el("input");
    x.type = "checkbox";
    x.checked = on.includes(s.id);
    x.onchange = async () => {
      const sections = x.checked ? [...on, s.id] : on.filter((id) => id !== s.id);
      if (!(await save(store.put({...c, sections})))) x.checked = !x.checked;
    };
    return el("label", "sec" + (x.checked ? " on" : ""), x, ...text);
  };
  const first = all.filter((s, n) => on.includes(s.id) || n < 3),
    rest = all.filter((s) => !first.includes(s)),
    rows = first.map(row);
  if (rest.length)
    rows.push(el("details", "", el("summary", "", plural(rest.length, "more section")), ...rest.map(row)));
  return rows;
}
// A menu of the units the course allows, or plain text when there's no choice.
export function unitPicker(c) {
  const [min, max] = unitRange(c) || [];
  if (!(max > min) || c.units < min || c.units > max) return el("span", "un", plural(c.units, "unit"));
  const s = el("select", "un");
  for (let n = min; n <= max; n++) s.append(new Option(plural(n, "unit"), n));
  s.value = c.units;
  s.setAttribute("aria-label", "Units for " + c.code);
  s.onchange = async () => {
    if (!(await setUnits(c, Number(s.value)))) s.value = c.units;
  };
  return s;
}

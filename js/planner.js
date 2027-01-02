// Years by quarter, drag and drop, and the list of things to check.
import {
  $,
  state,
  el,
  ended,
  label,
  units,
  plural,
  programOf,
  programColor,
  inTerm,
  years,
  thisTerm,
  pickTerm,
  toast,
  save,
} from "./util.js";
import {go} from "./pages.js";
import {marks, problem, isOffered} from "./offered.js";
import {waysOf, renderReqs} from "./requirements.js";
import {renderDegrees} from "./progress.js";
import {renderSchedule} from "./schedule.js";
import {edit} from "./editor.js";
import {openCourse} from "./course.js";
import {searchFor} from "./search.js";
import {move} from "./actions.js";
import {store} from "./store.js";

const openYears = {};

// While a course is dragged, each coming quarter says whether it's offered then.
function showOffers(c) {
  for (const q of document.querySelectorAll(".q")) {
    const t = q.dataset.t,
      offered = c && t && !ended(t) ? isOffered(c, t) : null;
    if (offered == null) delete q.dataset.offer;
    else q.dataset.offer = offered ? "Offered" : "Not offered";
  }
}
function slip(c) {
  const code = el("button", "code", c.code),
    planned = c.status !== "done",
    wrong = problem(c),
    b = el(
      "div",
      "c " + c.status,
      el("span", "cl", code, el("span", "u", (c.status === "maybe" ? "maybe, " : "") + c.units)),
      c.title ? el("span", "ct", c.title) : null,
      el(
        "span",
        "cf",
        ...waysOf(c).map((w) => el("span", "way-tag", w)),
        planned ? marks(c, (t) => move(c, t)) : null,
      ),
      wrong ? el("span", "cw", wrong) : null,
    );
  b.title = [c.title, c.notes].filter(Boolean).join("\n");
  b.style.setProperty("--c", programColor(state.counted.get(c.id)?.program || programOf(c)));
  b.onclick = () => openCourse(c);
  b.draggable = true;
  b.ondragstart = (e) => {
    e.dataTransfer.setData("text/plain", c.id);
    e.dataTransfer.effectAllowed = "move";
    showOffers(c);
  };
  b.ondragend = () => showOffers(null);
  return b;
}
export function quarter(t) {
  const list = inTerm(t),
    firm = units(list.filter((c) => c.status !== "maybe")),
    may = units(list) - firm;
  const h = el(
    t ? "button" : "div",
    "qh",
    el("h3", "", label(t), t && t === thisTerm() ? el("span", "nowtag", "Now") : null),
    el(
      "span",
      "u" + (t && firm > 20 ? " hi" : ""),
      !list.length
        ? ""
        : t
          ? plural(firm, "unit") + (may ? ` + ${may} maybe` : "")
          : plural(list.length, "course"),
    ),
  );
  if (t) {
    h.title = "Show in schedule";
    h.onclick = () => {
      pickTerm(t);
      if (innerWidth <= 960) go({view: "schedule"});
    };
  }
  const s = el("section", "q", h, el("div", "slips", ...list.map(slip)));
  s.dataset.t = t;
  const a = el("button", "add", "Add");
  a.setAttribute("aria-label", "Add a course to " + label(t));
  a.onclick = () => searchFor(t);
  s.append(a);
  s.ondragover = (e) => {
    e.preventDefault();
    s.classList.add("over");
  };
  s.ondragleave = (e) => {
    if (!s.contains(e.relatedTarget)) s.classList.remove("over");
  };
  s.ondrop = (e) => {
    e.preventDefault();
    s.classList.remove("over");
    const c = state.items.find((x) => x.id === e.dataTransfer.getData("text/plain"));
    if (c && (c.term || "") !== t) move(c, t);
  };
  return s;
}
export const mark = () =>
  document.querySelectorAll(".q").forEach((q) => q.classList.toggle("sel", q.dataset.t === state.term));
export function render() {
  state.term ??= thisTerm();
  const firm = state.items.filter((c) => c.term && c.status !== "maybe"),
    checks = [];
  $("summary").hidden = !state.items.length;
  $("summary").replaceChildren(...renderDegrees(firm, checks), renderReqs(firm, checks));
  renderSchedule();
  const by = {};
  firm.forEach((c) => (by[c.term] ??= []).push(c));
  for (const t of Object.keys(by).sort()) {
    const u = units(by[t]),
      late = by[t].filter((c) => c.status === "planned");
    if (u > 20) checks.push([`${label(t)} has ${u} units, over the usual 20.`]);
    if (late.length && ended(t))
      checks.push([
        `${label(t)} is over and ${plural(late.length, "course")} still ${late.length === 1 ? "says" : "say"} planned.`,
        async () => {
          for (const c of late) if (!(await save(store.put({...c, status: "done"})))) return;
          toast(label(t) + " marked done");
        },
      ]);
  }
  for (const c of firm) {
    const wrong = problem(c);
    if (wrong)
      checks.push([`${c.code} in ${label(c.term)}: ${wrong[0].toLowerCase() + wrong.slice(1)}.`, null, c]);
  }
  const codes = {};
  firm.filter((c) => !c.repeat).forEach((c) => (codes[c.code] ??= []).push(c));
  for (const k in codes)
    if (codes[k].length > 1)
      checks.push([
        `${k} is in ${codes[k]
          .map((c) => c.term)
          .sort()
          .map(label)
          .join(" and ")}, so its units count twice. Delete one, or mark both as repeatable.`,
      ]);
  $("checks").hidden = !checks.length || !state.items.length;
  $("checks").replaceChildren(
    el("h2", "", "To check"),
    el(
      "ul",
      "",
      ...checks.map(([t, f, c]) => {
        const li = el("li", "", t);
        if (c) {
          const b = el("button", "", "Change");
          b.onclick = () => edit(c);
          li.append(b);
        }
        if (f) {
          const b = el("button", "", "Mark done");
          b.onclick = f;
          li.append(b);
        }
        return li;
      }),
    ),
  );
  const out = years().map((y) => {
    const n = state.items.some((c) => c.term === y + "-3") ? 4 : 3,
      g = el("div", "qs", ...Array.from({length: n}, (_, q) => quarter(y + "-" + q)));
    g.style.setProperty("--n", n);
    const s = el(
      "details",
      "year",
      el(
        "summary",
        "",
        el(
          "h2",
          "",
          `${y}–${String(y + 1).slice(2)}`,
          el("span", "sub", plural(units(firm.filter((c) => c.term.startsWith(y + "-"))), "unit")),
        ),
      ),
      g,
    );
    s.open = openYears[y] ?? !ended(y + "-2");
    s.ontoggle = () => (openYears[y] = s.open);
    return s;
  });
  $("board").replaceChildren(...out, el("section", "year ideas", quarter("")));
  mark();
}

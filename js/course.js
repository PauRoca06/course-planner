// The page for one course, shown beside the schedule.
import {$, QN, state, el, split, ended, label, programOf, programColor} from "./util.js";
import {page, go} from "./pages.js";
import {waysOf} from "./requirements.js";
import {add, move, remove} from "./actions.js";
import {edit} from "./editor.js";
import {marks, problem, isOffered} from "./offered.js";
import {sectionList, sectionsOf, unitPicker} from "./sections.js";
import {store} from "./store.js";

const STATUS = {done: "Done", planned: "Planned", maybe: "Maybe"};
let code = "";

const showing = () => page().view === "course";
// The id finds the course again after its code is edited.
export const openCourse = ({code, id = null}) => go({view: "course", code, id});
document.addEventListener("page", () => {
  renderCourse();
  if (showing()) $("course").querySelector("h2")?.focus({preventScroll: true});
});
document.addEventListener("keydown", (e) => {
  const busy = $("dlg").open || !$("hits").hidden || /INPUT|SELECT/.test(document.activeElement.tagName);
  if (e.key === "Escape" && showing() && !busy) history.back();
});

function button(text, onclick, cls = "") {
  return Object.assign(el("button", cls, text), {onclick});
}
function link(text, href) {
  return Object.assign(el("a", "", text), {href, target: "_blank", rel: "noopener"});
}
const explore = () => {
  const [subject, number = ""] = code.split(" "),
    q = new URLSearchParams({q: subject + number, view: "catalog", "filter-coursestatus-Active": "on"});
  q.set("filter-departmentcode-" + subject, "on");
  q.set("filter-catalognumber-" + parseInt(number, 10), "on");
  return "https://explorecourses.stanford.edu/search?" + q;
};
const reviews = () => "https://carta-beta.stanford.edu/course/" + encodeURIComponent(code.replace(/\s/g, ""));

// Descriptions are private copies, so an account without them only sees the links.
function description() {
  const text = el("p", "text", "");
  store.description(code).then((t) => (text.textContent = t || "Read the description on ExploreCourses."));
  return text;
}
const fact = (name, ...value) => el("div", "", el("dt", "", name), el("dd", "", ...value));

// Where the course is in the plan, with the changes people make most.
function planned(c) {
  const at = state.counted.get(c.id),
    program = at?.program || programOf(c),
    counts = at ? program.name + (at.part ? `: ${at.part}` : "") : program.id === "other" ? "" : program.name,
    wrong = problem(c);
  return el(
    "div",
    "mine",
    el("h3", "", label(c.term), el("span", "sub", STATUS[c.status])),
    wrong ? el("p", "no", wrong) : null,
    el(
      "dl",
      "",
      fact("Units", unitPicker(c)),
      c.status !== "done" && c.term && state.catalog?.has(code)
        ? fact(
            "Quarter",
            marks(c, (t) => move(c, t)),
          )
        : null,
      counts ? fact("Counts toward", counts) : null,
      c.notes ? fact("Notes", c.notes) : null,
    ),
    el(
      "p",
      "row",
      button("Edit", () => edit(c)),
      button("Remove", () => remove(c)),
    ),
  );
}
// Buttons for the quarter in the schedule and the others in that year when it's offered.
function adding(k) {
  const [year] = split(state.term),
    terms = QN.map((_, q) => `${year}-${q}`).filter((t) => !ended(t) && isOffered(k, t)),
    here = isOffered(k, state.term);
  if (!here) terms.push(state.term);
  return el(
    "div",
    "mine",
    ...terms.map((t) =>
      button(
        `Add to ${label(t)}${isOffered(k, t) ? "" : " anyway"}`,
        () => add(k, t),
        t === state.term && here ? "main" : "",
      ),
    ),
    here ? null : el("p", "note", `Not offered in ${QN[split(state.term)[1]]}.`),
    button("Save to Ideas", () => add(k, "")),
  );
}
function classes(mine) {
  const year = state.catalogYear;
  return QN.map((_, q) => {
    const t = `${year}-${q}`,
      c = mine.find((x) => x.term === t) || {code},
      offered = sectionsOf(c, t).length;
    return el(
      "div",
      "term" + (offered ? "" : " off"),
      el("h4", "", label(t), c.id ? el("span", "nowtag", "In your plan") : null),
      ...(offered ? sectionList(c, t) : [el("p", "note", "Not offered")]),
    );
  });
}

export function renderCourse() {
  if (!showing()) return;
  const {id} = page(),
    clicked = state.items.find((c) => c.id === id);
  if (clicked) history.replaceState({...page(), code: clicked.code}, ""); // it may have been edited
  code = page().code;
  const k = state.catalog?.get(code),
    mine = state.items.filter((c) => c.code === code).sort((a, b) => a.term.localeCompare(b.term)),
    c = mine.find((x) => x.id === id) || mine[0];
  // A course added by hand is gone once it's removed from the plan.
  if (!k && !c) return state.catalog ? go({view: "planner"}) : undefined;
  const ways = k ? k.ways : waysOf(c),
    title = el("h2", "", el("span", "code", code), k?.title || c.title);
  title.tabIndex = -1;
  $("course").style.setProperty(
    "--c",
    c ? programColor(state.counted.get(c.id)?.program || programOf(c)) : "var(--act)",
  );
  $("course").replaceChildren(
    button("‹ Back", () => history.back(), "back"),
    el(
      "div",
      "top",
      title,
      el(
        "dl",
        "facts",
        fact("Units", k?.max ? (k.min === k.max ? k.max : `${k.min}–${k.max}`) : c ? c.units : "Not listed"),
        k ? fact("Offered", marks({code})) : null,
        fact("Ways", ways.join(" or ") || "None"),
      ),
    ),
    el("div", "card plan", el("h3", "", mine.length ? "In your plan" : "Add to your plan")),
    el(
      "div",
      "body",
      ...(k ? [el("h3", "", "Description"), description()] : []),
      k ? el("p", "row", link("ExploreCourses", explore()), link("Reviews on Carta", reviews())) : null,
      ...(k
        ? [
            el("h3", "", `Classes in ${state.catalogYear}–${String(state.catalogYear + 1).slice(2)}`),
            el("div", "terms", ...classes(mine)),
          ]
        : [el("p", "note", "This course isn’t in this year’s course list, so there are no class details.")]),
    ),
  );
  $("course")
    .querySelector(".plan")
    .append(...(mine.length ? mine.map(planned) : [adding(k)]));
}

// Majors and minors, which courses count toward.
import {$, state, el, programColor, save, toast} from "./util.js";
import {DEGREES} from "./degrees.js";
import {opts} from "./editor.js";
import {store} from "./store.js";

export function renderPrograms() {
  $("programs").replaceChildren(
    ...state.programs.map((p) => {
      const dot = el("span", "dot"),
        x = el("button", "x", "×");
      dot.style.setProperty("--c", programColor(p));
      x.setAttribute("aria-label", "Remove " + p.name);
      x.onclick = () => {
        const before = state.programs;
        save(store.putPlan({programs: before.filter((o) => o !== p)}), p.name + " removed", () =>
          save(store.putPlan({programs: before})),
        );
      };
      return el(
        "div",
        "program",
        dot,
        el("span", "", p.name),
        el("span", "note", p.degree ? "requirements checked" : p.subject),
        x,
      );
    }),
  );
}
// Degrees the site can check, or one typed by hand.
opts(
  $("pdegree"),
  [
    ["", "Choose a degree"],
    ...Object.entries(DEGREES).map(([id, d]) => [id, d.name + (d.detail ? `, ${d.detail}` : "")]),
    ["custom", "Another degree"],
  ],
  "",
);
$("pdegree").onchange = () => {
  const custom = $("pdegree").value === "custom";
  for (const id of ["pname", "psubject"]) {
    $(id).hidden = !custom;
    $(id).required = custom;
  }
};
$("addprogram").onsubmit = async (e) => {
  e.preventDefault();
  const degree = $("pdegree").value,
    known = DEGREES[degree],
    name = known?.name || $("pname").value.trim(),
    subject = known?.subject || $("psubject").value.trim().toUpperCase();
  if (!name || !subject) return;
  if (known && state.programs.some((p) => p.degree === degree))
    return toast(name + " is already in your list.");
  // The id comes from the subject, so removing and adding a degree again keeps its courses.
  let id = subject.toLowerCase();
  for (let n = 2; state.programs.some((p) => p.id === id); n++) id = subject.toLowerCase() + n;
  const program = {id, name, subject, ...(known && {degree})};
  if (await save(store.putPlan({programs: [...state.programs, program]}), name + " added")) {
    e.target.reset();
    $("pdegree").onchange();
  }
};
$("credit").onchange = () => {
  const credit = Math.min(180, Math.max(0, Math.round(Number($("credit").value) || 0)));
  save(store.putPlan({credit}), "Saved");
};

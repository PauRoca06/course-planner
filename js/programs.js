// Majors and minors, which courses count toward.
import {$, state, el, plural, programOf, programColor, save} from "./util.js";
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
        save(store.putPrograms(before.filter((o) => o !== p)), p.name + " removed", () =>
          save(store.putPrograms(before)),
        );
      };
      return el("div", "program", dot, el("span", "", p.name), el("span", "note", p.subject), x);
    }),
  );
}
$("addprogram").onsubmit = async (e) => {
  e.preventDefault();
  const name = $("pname").value.trim(),
    subject = $("psubject").value.trim().toUpperCase();
  if (!name || !subject) return;
  // The id comes from the subject, so removing and adding a major again keeps its courses.
  let id = subject.toLowerCase();
  for (let n = 2; state.programs.some((p) => p.id === id); n++) id = subject.toLowerCase() + n;
  const taken = state.programs.some((p) => p.subject === subject),
    mine = taken
      ? []
      : state.items.filter((c) => programOf(c).id === "other" && c.code.split(" ")[0] === subject);
  if (!(await save(store.putPrograms([...state.programs, {id, name, subject}])))) return;
  e.target.reset();
  save(
    store.putAll(mine.map((c) => ({...c, program: id}))),
    name + " added" + (mine.length ? ` with ${plural(mine.length, "course")}` : ""),
  );
};

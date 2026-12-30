// The import and export buttons, and the preview shown before anything is saved.
import {$, state, el, label, units, plural, save, toast} from "./util.js";
import {readPlan, writePlan} from "./csv.js";
import {store} from "./store.js";

const MOST = 400; // Firestore saves at most 500 courses in one go
let courses = [];

document.querySelectorAll(".import").forEach((b) => (b.onclick = () => $("file").click()));
$("file").onchange = async () => {
  const [file] = $("file").files;
  $("file").value = "";
  if (!file) return;
  if (!state.catalog) return toast("The course list is still loading. Try again in a moment.");
  let found;
  try {
    found = readPlan(await file.text());
  } catch {
    return toast("That file couldn’t be read.");
  }
  courses = found.courses;
  const terms = courses
      .map((c) => c.term)
      .filter(Boolean)
      .sort(),
    maybe = courses.filter((c) => c.status === "maybe").length,
    lines = [
      courses.length && `${plural(courses.length, "new course")}, ${plural(units(courses), "unit")}`,
      terms.length && `From ${label(terms[0])} to ${label(terms.at(-1))}`,
      maybe && `${plural(maybe, "course")} marked maybe`,
      found.existing && `${plural(found.existing, "course")} already in your plan or repeated, left out`,
      found.unread.length &&
        `${plural(found.unread.length, "row")} couldn’t be read, left out: ${found.unread.slice(0, 8).join(", ")}`,
      courses.length > MOST && `That’s more than ${MOST} courses, too many to import at once.`,
    ].filter(Boolean);
  $("found").replaceChildren(
    lines.length
      ? el("ul", "", ...lines.map((t) => el("li", "", t)))
      : el("p", "", "No courses found. Choose the CSV file that OnCourse exports."),
  );
  $("doimport").hidden = !courses.length || courses.length > MOST;
  $("preview").showModal();
};
$("noimport").onclick = () => $("preview").close();
$("doimport").onclick = async () => {
  const added = courses;
  $("doimport").disabled = true;
  const ok = await save(store.putAll(added), plural(added.length, "course") + " imported", () =>
    save(store.removeAll(added)),
  );
  $("doimport").disabled = false;
  if (ok) $("preview").close();
};
$("csv").onclick = () => {
  const a = el("a");
  a.href = URL.createObjectURL(new Blob([writePlan()], {type: "text/csv"}));
  a.download = "course-plan.csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};

// Starts the page and wires up the header, quarter arrows and backup.
import {$, state, el, split, label, programOf, toast, view} from "./util.js";
import {waysOf} from "./requirements.js";
import {renderSchedule} from "./schedule.js";
import {mark, render} from "./planner.js";
import {search} from "./search.js";
import {store} from "./store.js";

document.querySelectorAll("nav button").forEach((b) => (b.onclick = () => view(b.dataset.view)));
const step = (n) => {
  const [y, q] = split(state.term),
    i = y * 4 + q + n;
  state.term = ((i / 4) | 0) + "-" + (i % 4);
  renderSchedule();
  mark();
};
$("prev").onclick = () => step(-1);
$("next").onclick = () => step(1);
$("csv").onclick = async () => {
  const e = (v) => {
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
  const a = el("a");
  a.href = URL.createObjectURL(
    new Blob(["\ufeff" + rows.map((r) => r.map(e).join(",")).join("\r\n")], {type: "text/csv"}),
  );
  a.download = "course-plan.csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};

view("planner");

async function start() {
  try {
    await store.load();
  } catch (e) {
    $("msg").textContent = e.signin ? "" : e.message;
    $("signin").hidden = !e.signin;
    $("signerr").textContent = e.signin ? e.message : "";
    return;
  }
  $("msg").textContent = "";
  $("signin").hidden = true;
  for (const id of ["app", "find", "tabs"]) $(id).hidden = false;
  render();
  try {
    const catalog = await store.loadCatalog();
    state.catalogYear = catalog.year;
    state.catalog = new Map(catalog.courses.map((c) => [c.code, c]));
    render();
    if ($("q").value) search();
  } catch {
    toast("The course list couldn’t be loaded, so search and class times are off.");
  }
}

store.onChange = (plan) => {
  state.programs = plan.programs;
  state.items = plan.courses;
  if (!$("app").hidden) render();
};
$("signin").onsubmit = (e) => {
  e.preventDefault();
  store.token = $("token").value.trim();
  $("token").value = "";
  start();
};
$("signout").onclick = () => {
  store.token = "";
  location.reload();
};
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && !$("app").hidden) store.load().catch(() => {});
});
start();

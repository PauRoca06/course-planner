// Starts the page and wires up the header, quarter arrows and backup.
import {$, state, el, split, label, programOf, toast, view} from "./util.js";
import {waysOf} from "./requirements.js";
import {renderSchedule} from "./schedule.js";
import {mark, render} from "./planner.js";
import {search} from "./search.js";
import {loadCatalog} from "./catalog.js";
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

async function startCatalog() {
  try {
    const {year, courses} = await loadCatalog();
    state.catalogYear = year;
    state.catalog = courses;
    if (!$("app").hidden) render();
    if ($("q").value) search();
  } catch {
    toast("The course list couldn’t be loaded, so search and class times are off.");
  }
}

function show(signedIn, message = "") {
  $("msg").textContent = "";
  $("signin").hidden = signedIn;
  $("signerr").textContent = message;
  for (const id of ["app", "find", "tabs"]) $(id).hidden = !signedIn;
}

let problem = "";
store.start({
  onPlan({programs, courses}) {
    state.programs = programs;
    state.items = courses;
    show(true);
    render();
  },
  onSignedOut() {
    show(false, problem);
    problem = "";
  },
  onError(reason) {
    if (reason === "account") {
      problem = "That Google account can’t open this planner. Try another one.";
      store.signOut();
    } else {
      $("msg").textContent = "Your courses couldn’t be loaded. Check your connection and reload.";
    }
  },
});
startCatalog();

$("google").onclick = async () => {
  $("signerr").textContent = "";
  try {
    await store.signIn();
  } catch (error) {
    if (["auth/popup-closed-by-user", "auth/cancelled-popup-request"].includes(error.code)) return;
    $("signerr").textContent =
      error.code === "auth/popup-blocked"
        ? "Your browser blocked the Google window. Allow pop-ups for this site and try again."
        : "Sign-in didn’t work. Check your connection and try again.";
  }
};
$("signout").onclick = () => store.signOut();

// Starts the page and wires up the header and quarter arrows.
import {$, state, shift, pickTerm, toast} from "./util.js";
import {go, show as showPage} from "./pages.js";
import {renderSchedule} from "./schedule.js";
import {mark, render} from "./planner.js";
import {refresh} from "./search.js";
import {loadCatalog} from "./catalog.js";
import {renderPrograms} from "./programs.js";
import "./importer.js";
import {openCourse, renderCourse} from "./course.js";
import {store} from "./store.js";

document.querySelectorAll("nav button").forEach((b) => (b.onclick = () => go({view: b.dataset.view})));
document.addEventListener("term", () => {
  renderSchedule();
  mark();
  renderCourse();
  refresh();
});
$("reqs").addEventListener("click", (e) => {
  const course = state.items.find((c) => c.id === e.target.dataset.course);
  if (course) openCourse(course);
});
$("prev").onclick = () => pickTerm(shift(state.term, -1));
$("next").onclick = () => pickTerm(shift(state.term, 1));
history.scrollRestoration = "manual";
addEventListener("popstate", showPage);
showPage();

async function startCatalog() {
  try {
    const {year, courses} = await loadCatalog();
    state.catalogYear = year;
    state.catalog = courses;
    if (!$("app").hidden) {
      render();
      renderCourse();
    }
    refresh();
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
  onPlan({programs, credit, courses}) {
    state.programs = programs;
    state.credit = credit;
    state.items = courses;
    show(true);
    $("welcome").hidden = courses.length > 0;
    renderPrograms();
    render();
    renderCourse();
    refresh();
  },
  onSignedOut() {
    go({view: "planner"});
    show(false, problem);
    problem = "";
  },
  onError(reason) {
    if (reason === "account") {
      problem = "That Google account hasn’t been invited. Try another one.";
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

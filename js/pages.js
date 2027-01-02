// Which page is open. The browser's history holds it, so Back, Forward and reloading all work.
import {$} from "./util.js";

// Like {view: "planner"} or {view: "course", code: "CS 229", id}.
export const page = () => (history.state?.view ? history.state : {view: "planner"});

export function go(next) {
  const same = next.view === page().view;
  if (!same) history.replaceState({...page(), y: scrollY}, "");
  history[same ? "replaceState" : "pushState"](next, "");
  show();
}
export function show() {
  const {view, y = 0} = page();
  $("app").dataset.view = view;
  for (const b of document.querySelectorAll("nav button"))
    if (b.dataset.view === view) b.setAttribute("aria-current", "page");
    else b.removeAttribute("aria-current");
  document.dispatchEvent(new Event("page"));
  scrollTo(0, y);
}

// Catalog search. Results are added straight to the quarter shown above them.
import {$, state, el, split, label, units, plural, inTerm, shift, pickTerm} from "./util.js";
import {WAYS} from "./requirements.js";
import {opts, edit} from "./editor.js";
import {add, remove} from "./actions.js";
import {about} from "./about.js";
import {marks, isOffered} from "./offered.js";

let ideas = false;
const opened = new Set(); // results showing their description
const target = () => (ideas ? "" : state.term);

function matches(q, way) {
  const tight = q.replace(/\s+/g, ""),
    words = q.split(/\s+/),
    quarter = ideas ? null : split(state.term)[1],
    found = [];
  for (const k of state.catalog.values()) {
    if (way && !k.ways.includes(way)) continue;
    const code = k.code.toLowerCase().replace(/\s+/g, ""),
      title = k.title.toLowerCase();
    let rank;
    if (code === tight) rank = 0;
    else if (code.startsWith(tight)) rank = 1;
    else if (words.every((w) => title.includes(w))) rank = 2;
    else continue;
    found.push([rank, k.quarters[quarter] ? 0 : 1, k]);
  }
  return found
    .sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2].code.localeCompare(b[2].code, "en", {numeric: true}))
    .map(([, , k]) => k);
}
function row(k) {
  const mine = state.items.filter((c) => c.code === k.code),
    here = mine.find((c) => (c.term || "") === target()),
    elsewhere = mine.filter((c) => c !== here).map((c) => label(c.term));
  const facts = [
    k.min === k.max ? plural(k.max, "unit") : `${k.min}–${k.max} units`,
    k.ways.join(" or "),
    elsewhere.length && "already in " + elsewhere.join(" and "),
  ];
  const offered = isOffered(k, target()) !== false;
  const b = el(
    "button",
    "hit" + (here ? " on" : "") + (offered ? "" : " off"),
    el(
      "span",
      "",
      el("b", "", k.code),
      el("span", "t", k.title),
      el("span", "note", facts.filter(Boolean).join(" · ")),
      marks({code: k.code, term: target()}),
    ),
    el("span", "pick", here ? "Added ✓" : offered ? "+ Add" : "Add anyway"),
  );
  b.dataset.code = k.code;
  b.title = here ? `Remove from ${label(target())}` : `Add to ${label(target())}`;
  b.onclick = () => (here ? remove(here) : add(k, target()));
  // Opens the description under the row, so you can read it before adding.
  const more = el("button", "more", "About");
  const toggle = (open) => {
    more.setAttribute("aria-expanded", open);
    if (open) box.append(about(k.code));
    else box.querySelector(".about")?.remove();
    opened[open ? "add" : "delete"](k.code);
  };
  more.setAttribute("aria-label", "About " + k.code);
  more.onclick = () => toggle(!opened.has(k.code));
  const box = el("div", "result", b, more);
  toggle(opened.has(k.code));
  return box;
}
function results() {
  const q = $("q").value.trim().toLowerCase(),
    way = $("qway").value,
    note = (text) => [el("p", "note", text)];
  if (!state.catalog) return note("The course list is still loading.");
  if (!q && !way) return note("Type a course code or title, or choose a Way.");
  const found = matches(q, way);
  if (!found.length) return note("No courses match.");
  const rows = found.slice(0, 40).map(row);
  if (found.length > 40) rows.push(...note(`Showing 40 of ${found.length}. Keep typing to narrow it down.`));
  return rows;
}
function show() {
  const focused = document.activeElement?.dataset.code,
    list = inTerm(target());
  $("into").replaceChildren(
    label(target()),
    el("span", "sub", ideas ? plural(list.length, "course") : plural(units(list), "unit")),
  );
  $("list").replaceChildren(...results());
  $("hits").hidden = false;
  if (focused) $("list").querySelector(`[data-code="${focused}"]`)?.focus({preventScroll: true});
}
function close() {
  $("hits").hidden = true;
  ideas = false;
  opened.clear();
}
export const refresh = () => $("hits").hidden || show();
export function searchFor(term) {
  ideas = !term;
  if (term) pickTerm(term);
  $("q").focus();
  show();
}

const step = (n) => {
  const next = ideas ? state.term : shift(state.term, n);
  ideas = false;
  pickTerm(next);
};
$("qprev").onclick = () => step(-1);
$("qnext").onclick = () => step(1);
$("q").oninput = $("qway").onchange = () => {
  $("list").scrollTop = 0;
  show();
};
$("q").onfocus = () => {
  $("q").select();
  show();
};
$("byhand").onclick = () => {
  const term = target();
  close();
  edit(null, {term});
};
document.addEventListener("pointerdown", (e) => {
  if (!$("find").contains(e.target) && !$("toast").contains(e.target)) close();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") close();
  if (e.key === "/" && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName) && !$("dlg").open) {
    e.preventDefault();
    $("q").focus();
  }
});
opts($("qway"), [["", "Any Way"], ...Object.keys(WAYS).map((k) => [k, k])], "");

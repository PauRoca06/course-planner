// Catalog search.
import {$, QN, state, el, split, label, plural} from "./util.js";
import {WAYS} from "./requirements.js";
import {opts, guess, edit} from "./editor.js";

export function search() {
  const q = $("q").value.trim().toLowerCase(),
    w = $("qway").value,
    h = $("hits"),
    tight = q.replace(/\s+/g, "");
  h.hidden = !q && !w;
  if (h.hidden) return;
  if (!state.catalog) return h.replaceChildren(el("p", "note", "The course list is still loading."));
  const qn = split(state.term)[1],
    res = [];
  for (const k of state.catalog.values()) {
    if (w && !k.ways.includes(w)) continue;
    const code = k.code.toLowerCase().replace(/\s+/g, ""),
      title = k.title.toLowerCase();
    const s =
      code === tight
        ? 0
        : code.startsWith(tight)
          ? 1
          : q.split(/\s+/).every((p) => title.includes(p))
            ? 2
            : -1;
    if (s >= 0) res.push([s, k.quarters[qn] ? 0 : 1, k]);
  }
  res.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2].code.localeCompare(b[2].code, "en", {numeric: true}));
  h.replaceChildren(
    ...res.slice(0, 40).map(([, , k]) => {
      const qs =
          Object.keys(k.quarters)
            .map((x) => QN[x])
            .join(", ") || "no classes listed",
        mine = state.items.find((c) => c.code === k.code);
      const b = el(
        "button",
        "hit",
        el("b", "", k.code),
        el("span", "t", k.title),
        el(
          "span",
          "note",
          [plural(k.max, "unit"), k.ways.join(" or "), qs, mine && "in your plan, " + label(mine.term)]
            .filter(Boolean)
            .join(" · "),
        ),
      );
      b.onclick = () => {
        h.hidden = true;
        $("q").value = "";
        $("qway").value = "";
        edit(null, {
          code: k.code,
          title: k.title,
          units: k.max,
          ways: k.ways,
          program: guess(k.code),
          term: state.term,
        });
      };
      return b;
    }),
  );
  if (!res.length)
    h.append(el("p", "note", "No courses match. You can still add one by hand with Add in any quarter."));
  if (res.length > 40)
    h.append(el("p", "note", `Showing 40 of ${res.length}. Keep typing to narrow it down.`));
}
$("q").oninput = $("qway").onchange = $("q").onfocus = search;
document.addEventListener("click", (e) => {
  if (!$("find").contains(e.target)) $("hits").hidden = true;
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") $("hits").hidden = true;
  if (e.key === "/" && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName) && !$("dlg").open) {
    e.preventDefault();
    $("q").focus();
  }
});
opts($("qway"), [["", "Any Way"], ...Object.keys(WAYS).map((k) => [k, k])], "");

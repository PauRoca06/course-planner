// The add and edit window.
import {$, QN, state, el, ended, label, programs, programOf, years, save} from "./util.js";
import {WAYS, waysOf} from "./requirements.js";
import {store} from "./store.js";

let editing = null;

export const opts = (sel, pairs, v) => {
  sel.replaceChildren(
    ...pairs.map(([k, t]) => {
      const o = el("option", "", t);
      o.value = k;
      return o;
    }),
  );
  sel.value = v;
};
export const guess = (code) => state.programs.find((p) => p.subject === code.split(" ")[0])?.id || "other";
function info() {
  const code = $("code").value.trim().toUpperCase(),
    k = state.catalog?.get(code),
    p = $("info");
  p.replaceChildren();
  if (!k) return;
  const qs = Object.keys(k.quarters).map((q) => QN[q]),
    a = el("a", "", "ExploreCourses");
  a.href = "https://explorecourses.stanford.edu/search?q=" + encodeURIComponent(code);
  a.target = "_blank";
  a.rel = "noopener";
  p.append(
    `${state.catalogYear}–${String(state.catalogYear + 1).slice(2)}: ${qs.length ? "offered " + qs.join(", ") : "no classes listed"}, ${k.min === k.max ? k.max : k.min + "–" + k.max} units. `,
    a,
  );
}
export function edit(c, pre = {}) {
  editing = c;
  const v = c || {status: pre.term && ended(pre.term) ? "done" : "planned", term: "", ...pre},
    ys = years(),
    ts = [["", "Ideas (no quarter)"]];
  for (const y of [...ys, ys.at(-1) + 1])
    for (let q = 0; q < 4; q++) ts.push([y + "-" + q, label(y + "-" + q)]);
  opts($("term"), ts, v.term || "");
  opts(
    $("program"),
    programs().map((p) => [p.id, p.name]),
    programOf(v).id,
  );
  ["way", "way2"].forEach((id, i) =>
    opts(
      $(id),
      [["", "None"], ...Object.entries(WAYS).map(([k, w]) => [k, k + ", " + w[0].toLowerCase()])],
      waysOf(v)[i] || "",
    ),
  );
  $("dt").textContent = c ? "Edit " + c.code : "Add course";
  $("code").value = v.code || "";
  $("title").value = v.title || "";
  $("unitsIn").value = v.units ?? "";
  $("status").value = v.status;
  $("notes").value = v.notes || "";
  $("repeat").checked = !!v.repeat;
  $("err").textContent = "";
  $("del").hidden = !c;
  info();
  $("dlg").showModal();
  (c ? $("cancel") : v.code ? $("save") : $("code")).focus();
}
// Typing a code the catalog knows fills in the rest.
$("code").onchange = () => {
  const k = state.catalog?.get($("code").value.trim().replace(/\s+/g, " ").toUpperCase());
  info();
  if (k && !editing && !$("title").value) fill(k);
};
function fill(k) {
  $("title").value = k.title;
  $("unitsIn").value = k.max;
  $("way").value = k.ways[0] || "";
  $("way2").value = k.ways[1] || "";
  $("program").value = guess(k.code);
}
$("cancel").onclick = () => $("dlg").close();
$("save").onclick = async () => {
  const code = $("code").value.trim().replace(/\s+/g, " ").toUpperCase(),
    u = Number($("unitsIn").value),
    fail = (t, id) => {
      $("err").textContent = t;
      if (id) $(id).focus();
    };
  if (!code) return fail("Enter a course code.", "code");
  if ($("unitsIn").value === "" || !(u >= 0 && u <= 30))
    return fail("Enter the units, from 0 to 30.", "unitsIn");
  const d = {
    id: editing?.id || "c" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    code,
    title: $("title").value.trim(),
    units: u,
    term: $("term").value,
    status: $("status").value,
    program: $("program").value,
    ways: [...new Set([$("way").value, $("way2").value].filter(Boolean))],
    notes: $("notes").value.trim(),
    repeat: $("repeat").checked,
  };
  if (editing?.sections && editing.term === d.term && editing.code === code) d.sections = editing.sections;
  $("save").disabled = true;
  const ok = await save(store.put(d), code + " saved");
  $("save").disabled = false;
  if (ok) $("dlg").close();
  else fail("That didn’t save. Check your connection and try again.");
};
$("dlg").addEventListener("keydown", (e) => {
  if (e.key === "Enter" && e.target.tagName === "INPUT") {
    e.preventDefault();
    if (!$("save").disabled) $("save").click();
  }
});
$("del").onclick = () => {
  const c = editing;
  $("dlg").close();
  save(store.remove(c), c.code + " deleted", () => save(store.put(c), c.code + " restored"));
};

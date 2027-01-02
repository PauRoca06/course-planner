// The add and edit window.
import {$, state, el, label, programs, programOf, shift, save} from "./util.js";
import {WAYS, waysOf} from "./requirements.js";
import {DEGREES} from "./degrees.js";
import {remove} from "./actions.js";
import {newId, statusIn} from "./plan.js";
import {marks, problem, reviews, unitRange, unitText} from "./offered.js";
import {store} from "./store.js";

let editing = null,
  term = "";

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
// The course as the window shows it now.
const draft = () => ({
  code: $("code").value.trim().replace(/\s+/g, " ").toUpperCase(),
  units: Number($("unitsIn").value),
  term,
  status: $("status").value,
});
// Shows when the course is offered and keeps the units within what it allows.
function check() {
  const c = draft(),
    k = state.catalog?.get(c.code),
    range = unitRange(c),
    links = k && [
      ["ExploreCourses", "https://explorecourses.stanford.edu/search?q=" + encodeURIComponent(c.code)],
      ["Reviews on Carta", reviews(c.code)],
    ];
  $("info").replaceChildren(
    ...(links || []).map(([text, href]) => {
      const a = el("a", "", text);
      Object.assign(a, {href, target: "_blank", rel: "noopener"});
      return a;
    }),
  );
  $("offered").replaceChildren(...[marks({...c, status: "planned"}, setTerm)].filter(Boolean));
  $("offerNote").textContent = problem(c);
  Object.assign($("unitsIn"), {
    min: range?.[0] ?? 0,
    max: range?.[1] ?? 30,
    readOnly: !!range && range[0] === range[1],
  });
  $("unitsNote").textContent = range ? (range[0] === range[1] ? "Fixed" : unitText(range)) : "";
}
function setTerm(t) {
  term = t;
  $("term").textContent = t ? label(t) : "Ideas (no quarter)";
  $("noterm").hidden = !t;
  check();
}
$("unitsIn").oninput = $("status").onchange = check;
$("tprev").onclick = () => setTerm(term ? shift(term, -1) : state.term);
$("tnext").onclick = () => setTerm(term ? shift(term, 1) : state.term);
$("noterm").onclick = () => {
  setTerm("");
  $("tnext").focus();
};
// Automatic, a whole degree, or one part of it when an adviser approved the course for that part.
function programChoices(v) {
  const now = state.counted.get(v.id),
    option = (value, text) => {
      const o = el("option", "", text);
      o.value = value;
      return o;
    };
  $("program").replaceChildren(
    ...programs().flatMap((p) => {
      const parts = DEGREES[p.degree]?.parts || [],
        auto = p.id === "other" && programOf(v) === p && now?.part;
      const whole = option(p.id, p.name + (auto ? `, now ${now.program.name}: ${now.part}` : ""));
      if (!parts.length) return [whole];
      const group = el("optgroup", "", ...parts.map((part) => option(`${p.id}|${part.name}`, part.name)));
      group.label = p.name + ", for one requirement";
      return [whole, group];
    }),
  );
  $("program").value = v.part ? `${v.program}|${v.part}` : programOf(v).id;
  if (!$("program").value) $("program").value = programOf(v).id;
}
export function edit(c, pre = {}) {
  editing = c;
  const v = c || {status: statusIn(pre.term), ...pre};
  programChoices(v);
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
  setTerm(v.term || "");
  $("dlg").showModal();
  (c ? $("cancel") : v.code ? $("save") : $("code")).focus();
}
// Typing a code the catalog knows fills in the rest.
$("code").onchange = () => {
  const k = state.catalog?.get($("code").value.trim().replace(/\s+/g, " ").toUpperCase());
  if (k && !editing && !$("title").value) fill(k);
  check();
};
function fill(k) {
  $("title").value = k.title;
  $("unitsIn").value = k.max;
  $("way").value = k.ways[0] || "";
  $("way2").value = k.ways[1] || "";
}
$("cancel").onclick = () => $("dlg").close();
$("save").onclick = async () => {
  const {code, units: u} = draft(),
    range = unitRange(draft()),
    fail = (t, id) => {
      $("err").textContent = t;
      if (id) $(id).focus();
    };
  if (!code) return fail("Enter a course code.", "code");
  if ($("unitsIn").value === "" || !(u >= 0 && u <= 30))
    return fail("Enter the units, from 0 to 30.", "unitsIn");
  if (range && (u < range[0] || u > range[1]))
    return fail(`${code} can be taken for ${unitText(range)} units.`, "unitsIn");
  const [program, part] = $("program").value.split("|");
  const d = {
    id: editing?.id || newId(),
    code,
    title: $("title").value.trim(),
    units: u,
    term,
    status: $("status").value,
    program,
    ways: [...new Set([$("way").value, $("way2").value].filter(Boolean))],
    notes: $("notes").value.trim(),
    repeat: $("repeat").checked,
  };
  if (part) d.part = part;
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
  remove(c);
};

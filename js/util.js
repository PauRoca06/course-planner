// Shared state and small helpers.

export const $ = (id) => document.getElementById(id);
export const QN = ["Autumn", "Winter", "Spring", "Summer"],
  DAY = ["Mon", "Tue", "Wed", "Thu", "Fri"];
const END = [
  [11, 15, 0],
  [2, 22, 1],
  [5, 14, 1],
  [7, 18, 1],
]; // approximate last day of each quarter: month, day, year offset
export const state = {
  programs: [],
  items: [],
  counted: new Map(),
  credit: 0,
  catalog: null,
  catalogYear: null,
  term: null,
};

export const el = (tag, cls, ...kids) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  e.append(...kids.filter((k) => k != null));
  return e;
};
export const split = (t) => t.split("-").map(Number);
export const ended = (t) => {
  const [y, q] = split(t),
    e = END[q];
  return new Date() > new Date(y + e[2], e[0], e[1] + 1);
};
export const label = (t) => {
  if (!t) return "Ideas";
  const [y, q] = split(t);
  return QN[q] + " " + (q ? y + 1 : y);
};
export const shift = (t, n) => {
  const [y, q] = split(t),
    i = y * 4 + q + n;
  return Math.floor(i / 4) + "-" + (i % 4);
};
// Shows another quarter. main.js redraws what depends on it.
export const pickTerm = (t) => {
  state.term = t;
  document.dispatchEvent(new Event("term"));
};
export const units = (a) => a.reduce((s, c) => s + (Number(c.units) || 0), 0);
export const plural = (n, w) => n + " " + w + (n === 1 ? "" : "s");
const AUTOMATIC = {id: "other", name: "Automatic"};
export const programs = () => [AUTOMATIC, ...state.programs, {id: "none", name: "No degree"}];
export const programOf = (c) => programs().find((p) => p.id === c.program) || AUTOMATIC;
export const programColor = (p) =>
  state.programs.includes(p)
    ? `var(--c${[0, 4, 1, 3, 2, 5, 6, 7][state.programs.indexOf(p) % 8]})`
    : "var(--other)";
export const inTerm = (t) =>
  state.items
    .filter((c) => (c.term || "") === t)
    .sort((a, b) => a.code.localeCompare(b.code, "en", {numeric: true}));
const clock = (m) => `${((m / 60) | 0) % 12 || 12}:${String(m % 60).padStart(2, "0")}`;
export const time = ({start: a, end: b}) => `${clock(a)}–${clock(b)} ${b < 720 ? "AM" : "PM"}`;
// Every school year in the plan, and at least four.
export const years = () => {
  const d = new Date(),
    y = state.items.filter((c) => c.term).map((c) => split(c.term)[0]);
  y.push(d.getFullYear() - (d.getMonth() < 8 ? 1 : 0));
  const a = Math.min(...y);
  return Array.from({length: Math.max(4, Math.max(...y) - a + 1)}, (_, i) => a + i);
};
export const thisTerm = () => {
  for (const y of years()) for (let q = 0; q < 3; q++) if (!ended(y + "-" + q)) return y + "-" + q;
  return years().at(-1) + "-2";
};

export function toast(text, undo) {
  const t = $("toast"),
    b = t.lastElementChild;
  t.firstElementChild.textContent = text;
  b.hidden = !undo;
  b.onclick = () => {
    t.hidden = true;
    undo();
  };
  t.hidden = false;
  clearTimeout(toast.t);
  toast.t = setTimeout(() => (t.hidden = true), undo ? 8000 : 4000);
}
export async function save(p, ok, undo) {
  try {
    await p;
    if (ok) toast(ok, undo);
    return true;
  } catch {
    toast("That didn’t save. Check your connection and try again.");
    return false;
  }
}

export function view(v) {
  $("app").dataset.view = v;
  document
    .querySelectorAll("nav button")
    .forEach((b) =>
      b.dataset.view === v ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current"),
    );
  scrollTo(0, 0);
}

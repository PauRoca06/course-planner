// When a course is offered and for how many units, going by the one year in the course list.
import {QN, state, el, split, ended, label} from "./util.js";

const SHORT = ["Aut", "Win", "Spr", "Sum"];
const listed = (c) => state.catalog?.get(c.code);
const upcoming = (c) => c.status !== "done" && !(c.term && ended(c.term));

// True or false, or null when the course list can't say.
export function isOffered(c, term) {
  const k = listed(c);
  return k && term ? !!k.quarters[split(term)[1]] : null;
}
// The units someone can choose, or null for past courses and ones that aren't in the list.
export function unitRange(c) {
  const k = listed(c);
  return k && k.max && upcoming(c) ? [k.min, k.max] : null;
}
export const unitText = ([min, max]) => (min === max ? `${max}` : `${min} to ${max}`);

// One small mark per quarter. With onPick, offered quarters become buttons that move the course there.
export function marks(c, onPick) {
  const k = listed(c);
  if (!k) return null;
  const [year, now] = c.term ? split(c.term) : [],
    row = el("span", "marks");
  QN.forEach((name, q) => {
    const on = !!k.quarters[q],
      term = year && `${year}-${q}`,
      move = onPick && on && term && q !== now && !ended(term),
      m = el(move ? "button" : "span", "m" + (on ? " on" : "") + (q === now ? " now" : ""), SHORT[q]);
    m.title = move ? `Move to ${label(term)}` : `${on ? "Offered" : "Not offered"} in ${name}`;
    m.setAttribute("aria-label", m.title);
    if (move)
      m.onclick = (e) => {
        e.stopPropagation();
        onPick(term);
      };
    row.append(m);
  });
  return row;
}

// What's wrong with a planned course's quarter or units, if anything.
export function problem(c) {
  const k = listed(c);
  if (!k || !c.term || !upcoming(c)) return "";
  const year = `${state.catalogYear}–${String(state.catalogYear + 1).slice(2)}`,
    quarters = Object.keys(k.quarters).map((q) => QN[q]),
    range = unitRange(c);
  if (!quarters.length) return `No classes listed in ${year}`;
  if (!isOffered(c, c.term)) return `Not offered in ${QN[split(c.term)[1]]}, only ${quarters.join(", ")}`;
  if (range && (c.units < range[0] || c.units > range[1])) return `Should be ${unitText(range)} units`;
  return "";
}
export const reviews = (code) =>
  `https://carta-beta.stanford.edu/course/${encodeURIComponent(code.replace(/\s/g, ""))}`;

// Works out which courses count toward which degree, and what is still missing.
import {DEGREES} from "./degrees.js";

const units = (courses) => courses.reduce((sum, c) => sum + c.units, 0);
const amount = (part, courses) => (part.by === "course" ? courses.length : units(courses));
const isDone = (c) => c.status === "done";
const subject = (c) => c.code.split(" ")[0];
const clash = (sets, courses, c) =>
  (sets || []).some((set) => set.includes(c.code) && courses.some((o) => o !== c && set.includes(o.code)));

// Takes courses that have a quarter and aren't maybes. Returns one report per program, in the same order.
export function audit(all, programs) {
  const taken = new Set(),
    courses = [...all]
      .sort((a, b) => isDone(b) - isDone(a) || a.term.localeCompare(b.term) || a.code.localeCompare(b.code))
      .filter((c) => c.repeat || (!taken.has(c.code) && taken.add(c.code)));
  // A master's degree can't use courses from before Autumn of the second year.
  const sophomore = Math.min(...courses.map((c) => parseInt(c.term, 10))) + 1 + "-0";
  const reports = programs.map((program) => {
    const degree = DEGREES[program.degree];
    return {program, degree, parts: (degree?.parts || []).map((part) => ({part, courses: []})), extra: []};
  });
  const known = new Set(["none", ...programs.map((p) => p.id)]);
  const allowed = (r, c) =>
    (!known.has(c.program) || c.program === r.program.id) && !(r.degree?.masters && c.term < sophomore);
  const own = (r, c) => r.program.subject === subject(c);
  // Someone can choose the part by hand, for example when an adviser approved the course.
  const chosen = (r, c) => c.program === r.program.id && r.parts.some((s) => s.part.name === c.part);
  const fits = (r, part, c) => (chosen(r, c) ? c.part === part.name : part.fits(c));

  // The places a course could go, best first: its own subject, then the degree at its level.
  const graduate = (c) => parseInt(c.code.split(" ")[1], 10) >= 200;
  const rank = (r, c) => (own(r, c) ? 0 : graduate(c) === !!r.degree.masters ? 1 : 2);
  const places = new Map(
    courses.map((c) => [
      c,
      reports
        .filter((r) => r.degree && allowed(r, c))
        .sort((a, b) => rank(a, c) - rank(b, c))
        .flatMap((r) => r.parts.filter((s) => fits(r, s.part, c)).map((slot) => ({r, slot}))),
    ]),
  );
  const legal = ({r, slot}, c) => {
    const inDegree = r.parts.flatMap((s) => s.courses).filter((o) => o !== c),
      cap = r.degree.cap?.[c.code];
    return (
      !clash(slot.part.oneOf, slot.courses, c) &&
      !clash(r.degree.oneOf, inDegree, c) &&
      !(cap && units(inDegree.filter((o) => o.code === c.code)) + c.units > cap)
    );
  };
  const open = ({slot}) => amount(slot.part, slot.courses) < slot.part.need;
  // Puts a course where something is missing, moving others along if that makes room.
  const place = (c, tried) => {
    const fits = places.get(c),
      free = fits.find((p) => open(p) && legal(p, c));
    if (free) {
      free.slot.courses.push(c);
      return true;
    }
    for (const p of fits)
      for (const o of [...p.slot.courses]) {
        if (tried.has(o)) continue;
        tried.add(o);
        const before = p.slot.courses;
        p.slot.courses = before.filter((x) => x !== o);
        if (legal(p, c)) {
          p.slot.courses.push(c);
          if (place(o, tried)) return true;
        }
        p.slot.courses = before;
      }
    return false;
  };
  const missing = () =>
    reports
      .flatMap((r) => r.parts)
      .reduce((sum, s) => sum + Math.max(0, 1 - amount(s.part, s.courses) / s.part.need), 0);
  // Keeps a placement only if it brings a degree closer.
  const helps = (c) => {
    const before = missing(),
      saved = reports.flatMap((r) => r.parts.map((s) => [s, [...s.courses]]));
    if (place(c, new Set([c])) && missing() < before - 1e-9) return true;
    for (const [s, list] of saved) s.courses = list;
    return false;
  };
  // Choices made by hand go first, then courses in a degree's own subject. Research units, which need approval, go last.
  const order = (c) => {
    const [best] = places.get(c);
    return !best ? 9 : chosen(best.r, c) ? -1 : best.r.degree.cap?.[c.code] ? 3 : rank(best.r, c);
  };
  const left = new Set([...courses].sort((a, b) => order(a) - order(b)).filter((c) => !helps(c)));

  // Let go of courses a part no longer needs, so they can count elsewhere.
  for (const r of reports)
    for (const slot of r.parts)
      for (const c of [...slot.courses].sort((a, b) => isDone(a) - isDone(b) || b.units - a.units)) {
        const rest = slot.courses.filter((o) => o !== c);
        if (chosen(r, c) || amount(slot.part, rest) < slot.part.need) continue;
        slot.courses = rest;
        left.add(c);
      }
  for (const c of [...left]) if (helps(c)) left.delete(c);
  // What's left is spare: it belongs to a degree, or would fit one, but isn't needed.
  for (const c of left)
    (
      reports.find((r) => allowed(r, c) && (r.program.id === c.program || own(r, c))) ?? places.get(c)[0]?.r
    )?.extra.push(c);

  return reports.map(({program, degree, parts, extra}) => {
    const used = parts.flatMap((s) => s.courses),
      everything = [...used, ...extra];
    const row = (part, list, count) => {
      const got = count(list);
      return {
        ...part,
        courses: list,
        got,
        done: count(list.filter(isDone)),
        short: Math.max(0, part.need - got),
      };
    };
    const rows = parts.map(({part, courses}) => row(part, courses, (l) => amount(part, l)));
    for (const check of degree?.also || [])
      rows.push(
        check.areas
          ? row(
              check,
              check.areas
                .map((fits) => everything.filter(fits).sort((a, b) => isDone(b) - isDone(a))[0])
                .filter(Boolean),
              (l) => l.length,
            )
          : row(check, everything.filter(check.fits), (l) => amount(check, l)),
      );
    return {program, degree, rows, used, extra, units: units(used), done: units(used.filter(isDone))};
  });
}

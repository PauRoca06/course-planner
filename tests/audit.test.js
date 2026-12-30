import assert from "node:assert/strict";
import {test} from "node:test";
import {audit} from "../js/audit.js";

const MATH = {id: "math", name: "Mathematics BS", subject: "MATH", degree: "MATH-BS"};
const PHIL = {id: "phil", name: "Philosophy minor", subject: "PHIL", degree: "PHILO-MIN"};
const ICME = {id: "icme", name: "ICME MS", subject: "CME", degree: "CME-MS"};
const plan = (text, extra = {}) =>
  text.split(", ").map((item, i) => {
    const [, code, units, term = "2027-0"] = item.match(/^(.+?):(\d+)(?:@(.+))?$/);
    return {id: String(i), code, units: +units, term, status: "planned", program: "other", ...extra};
  });
const part = (report, name) => report.rows.find((r) => r.name.startsWith(name));
const codes = (r) => r.courses.map((c) => c.code).sort();
const START = "MATH 21:4@2024-0, ";

test("courses outside CME count toward the ICME master's", () => {
  const [r] = audit(plan(START + "CS 229:4, CS 224N:4, CS 238:4, STATS 310A:3, AA 219:3"), [ICME]);
  assert.equal(part(r, "Breadth").short, 0);
  assert.equal(part(r, "Specialized").got, 3);
  assert.equal(r.units, 18);
});

test("a course counts for only one degree", () => {
  const reports = audit(plan(START + "CS 229:4, CS 161:5, MATH 171:4, STATS 200:3"), [MATH, ICME]);
  const used = reports.flatMap((r) => r.used.map((c) => c.id));
  assert.equal(used.length, new Set(used).size);
});

test("freshman courses can't count toward a master's", () => {
  const [r] = audit(plan("CS 106B:5@2024-2, CS 229:4@2025-0"), [ICME]);
  assert.deepEqual(codes(part(r, "Basic")), []);
  assert.deepEqual(codes(part(r, "Breadth")), ["CS 229"]);
});

test("only one of two alternative core courses counts", () => {
  const [r] = audit(plan(START + "CME 307:3, CME 364A:3, CME 302:3"), [ICME]);
  assert.equal(part(r, "Foundational").got, 6);
  assert.deepEqual(codes(part(r, "Breadth")), ["CME 364A"]);
});

test("research counts for at most 6 units", () => {
  const [r] = audit(plan(START + "CME 291:4, CME 291:2, CME 291:4", {repeat: true}), [ICME]);
  assert.equal(part(r, "Breadth").got, 6);
});

test("courses move so that more is covered", () => {
  // CS 246 fits two parts, CS 229 only one.
  const [r] = audit(plan(START + "CS 246:4, CS 229:4"), [ICME]);
  assert.equal(part(r, "Advanced").short, 0);
  assert.equal(part(r, "Breadth").got, 4);
});

test("Math 190 is an elective and covers writing, but isn't one of the eight", () => {
  const [r] = audit(plan("MATH 190:3, MATH 195:4, STATS 118:4, STATS 200:3"), [MATH]);
  assert.ok(!codes(part(r, "Math courses")).includes("MATH 190"));
  assert.deepEqual(codes(part(r, "Writing")), ["MATH 190", "MATH 195"]);
  assert.equal(part(r, "Capstone").short, 0);
  assert.equal(r.used.filter((c) => c.code.startsWith("STATS")).length, 1);
});

test("the Philosophy minor needs two different areas", () => {
  const areas = (text) => part(audit(plan(text), [PHIL])[0], "Contemporary").got;
  assert.equal(areas("PHIL 2:5, PHIL 170:4"), 1);
  assert.equal(areas("PHIL 2:5, PHIL 184:4"), 2);
});

test("a choice made by hand wins", () => {
  const courses = plan(START + "EDUC 300:3, CS 229:4");
  Object.assign(courses[1], {program: "icme", part: "Breadth electives"});
  courses[2].program = "none";
  const [r] = audit(courses, [ICME]);
  assert.deepEqual(codes(part(r, "Breadth")), ["EDUC 300"]);
});

test("a choice made by hand keeps its place when others fit too", () => {
  const courses = plan(START + "CS 205L:3@2025-0, CS 221M:3@2025-0, STATS 200:3@2025-0, AA 219:3@2027-2");
  Object.assign(courses[4], {program: "icme", part: "Specialized electives"});
  const [r] = audit(courses, [ICME]);
  assert.ok(codes(part(r, "Specialized")).includes("AA 219"));
  assert.equal(part(r, "Specialized").got, 9);
});

test("works with an empty plan and with unknown degrees", () => {
  assert.equal(audit([], [MATH, ICME])[0].units, 0);
  const [r] = audit(plan("HISTORY 1:5, CS 229:4"), [{id: "history", name: "History", subject: "HISTORY"}]);
  assert.deepEqual(
    r.extra.map((c) => c.code),
    ["HISTORY 1"],
  );
});

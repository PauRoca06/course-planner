import assert from "node:assert/strict";
import {beforeEach, test} from "node:test";
import {readPlan, writePlan} from "../js/csv.js";
import {state} from "../js/util.js";

const HEAD = "\ufeffQuarter,Academic Year,Course Code,Course Title,Units,Selected,GERs Counted\r\n";
beforeEach(() => {
  state.items = [];
  state.programs = [{id: "math", name: "Mathematics BS", subject: "MATH"}];
  state.catalog = new Map([["EMED 127", {ways: ["EDP", "SI"]}]]);
});

test("reads an OnCourse export", () => {
  const {courses, unread} = readPlan(
    HEAD +
      'Autumn 2024,2024-2025,MATH 21,"Calculus, ""fast""",4,Yes,WAYS-FR\r\n' +
      "Winter 2099,2098-2099,EMED 127,Health,3,Yes,WAYS-EDP\r\n" +
      "Spring 2099,2098-2099,COLLEGE 101,Why,3,No,COLLEGE; College; WAYS-A-II\r\n",
  );
  assert.deepEqual(unread, []);
  assert.deepEqual(
    courses.map((c) => [c.code, c.title, c.units, c.term, c.status, c.program, c.ways.join()]),
    [
      ["MATH 21", 'Calculus, "fast"', 4, "2024-0", "done", "other", "FR"],
      ["EMED 127", "Health", 3, "2098-1", "planned", "other", "EDP,SI"],
      ["COLLEGE 101", "Why", 3, "2098-2", "maybe", "other", "AII"],
    ],
  );
});

test("leaves out courses already in the plan and rows it can't read", () => {
  state.items = [{code: "MATH 21", term: "2024-0"}];
  const found = readPlan(HEAD + "Autumn 2024,,MATH 21,Calculus,4,Yes,\nSometime,,MATH 51,Algebra,5,Yes,\n");
  assert.deepEqual([found.courses.length, found.existing, found.unread], [0, 1, ["MATH 51"]]);
});

test("reads back its own export", () => {
  const course = {
    code: "MATH 51",
    title: "Linear, more",
    units: 5,
    status: "maybe",
    program: "math",
    ways: ["FR"],
    notes: "two\nlines",
  };
  state.items = [
    {...course, term: "2026-1"},
    {...course, term: ""},
  ];
  const text = writePlan();
  state.items = [];
  const {courses} = readPlan(text);
  assert.deepEqual(
    courses.map(({id, repeat, ...c}) => c),
    [
      {...course, term: "2026-1"},
      {...course, term: ""},
    ],
  );
});

test("a file that isn't a plan gives nothing", () => {
  assert.equal(readPlan("").courses.length, 0);
  assert.equal(readPlan("hello\nworld").courses.length, 0);
});

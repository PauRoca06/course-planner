import assert from "node:assert/strict";
import {test} from "node:test";
import {isOffered, problem, reviews, unitRange} from "../js/offered.js";
import {state} from "../js/util.js";

state.catalogYear = 2026;
state.catalog = new Map([
  ["CS 229", {min: 3, max: 4, quarters: {1: [], 2: []}}],
  ["CME 213", {min: 3, max: 3, quarters: {}}],
]);
const course = (code, term, units = 3, status = "planned") => ({code, term, units, status});

test("knows which quarters a course is offered in", () => {
  assert.equal(isOffered(course("CS 229"), "2098-1"), true);
  assert.equal(isOffered(course("CS 229"), "2098-0"), false);
  assert.equal(isOffered(course("MADE UP 1"), "2098-0"), null);
});

test("limits units for coming courses only", () => {
  assert.deepEqual(unitRange(course("CS 229", "2098-1")), [3, 4]);
  assert.equal(unitRange(course("CS 229", "2020-1", 5, "done")), null);
  assert.equal(unitRange(course("MADE UP 1", "2098-1")), null);
});

test("explains what's wrong with a planned course", () => {
  assert.equal(problem(course("CS 229", "2098-1")), "");
  assert.equal(problem(course("CS 229", "2098-0")), "Not offered in Autumn, only Winter, Spring");
  assert.equal(problem(course("CS 229", "2098-1", 5)), "Should be 3 to 4 units");
  assert.equal(problem(course("CME 213", "2098-2")), "No classes listed in 2026–27");
  assert.equal(problem(course("CS 229", "2020-0", 5, "done")), "");
  assert.equal(problem(course("CS 229", "")), "");
});

test("links to a course's reviews", () => {
  assert.equal(reviews("MS&E 111"), "https://carta-beta.stanford.edu/course/MS%26E111");
});

// Run with: node --test
import assert from "node:assert/strict";
import test from "node:test";
import {assign} from "../js/requirements.js";

const course = (code, ways, units = 4) => ({code, ways, units, term: "2026-0", status: "planned"});
const filled = (courses) =>
  assign(courses)
    .filter((slot) => slot.c)
    .map((slot) => `${slot.k}:${slot.c.code}`)
    .sort();

test("a course with two Ways fills only one place", () => {
  assert.deepEqual(filled([course("A", ["EDP", "SI"])]), ["EDP:A"]);
});

test("courses move to their second Way when that covers more", () => {
  assert.deepEqual(filled([course("A", ["EDP", "SI"]), course("B", ["EDP"])]), ["EDP:B", "SI:A"]);
});

test("courses under 3 units count only for Creative Expression", () => {
  assert.deepEqual(filled([course("A", ["SI"], 2), course("B", ["CE"], 2)]), ["CE:B"]);
});

test("a course taken twice counts once", () => {
  assert.deepEqual(filled([course("A", ["SI"]), course("A", ["SI"])]), ["SI:A"]);
});

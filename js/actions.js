// Changes to the plan. Each one can be undone from the message it shows.
import {label, plural, save} from "./util.js";
import {newId, statusIn} from "./plan.js";
import {store} from "./store.js";

const put = (c, message) => save(store.put(c), message, () => save(store.remove(c)));
export const add = (k, term) =>
  put(
    {
      id: newId(),
      code: k.code,
      title: k.title,
      units: k.max,
      term,
      status: statusIn(term),
      program: "other",
      ways: k.ways,
      notes: "",
      repeat: false,
    },
    `${k.code} added to ${label(term)}`,
  );
// Sections belong to a quarter, so a move leaves them behind.
export const move = (c, term) => {
  const moved = {...c, term};
  delete moved.sections;
  return save(store.put(moved), `${c.code} moved to ${label(term)}`, () => save(store.put(c)));
};
export const setUnits = (c, units) =>
  save(store.put({...c, units}), `${c.code} set to ${plural(units, "unit")}`, () => save(store.put(c)));
export const remove = (c) =>
  save(store.remove(c), `${c.code} removed from ${label(c.term)}`, () => save(store.put(c)));

// Changes to the plan. Each one can be undone from the message it shows.
import {state, ended, label, save} from "./util.js";
import {store} from "./store.js";

export const newId = () => "c" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
export const guess = (code) => state.programs.find((p) => p.subject === code.split(" ")[0])?.id || "other";
export const statusIn = (term) => (term && ended(term) ? "done" : "planned");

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
      program: guess(k.code),
      ways: k.ways,
      notes: "",
      repeat: false,
    },
    `${k.code} added to ${label(term)}`,
  );
export const move = (c, term) =>
  save(store.put({...c, term}), `${c.code} moved to ${label(term)}`, () => save(store.put(c)));
export const remove = (c) =>
  save(store.remove(c), `${c.code} removed from ${label(c.term)}`, () => save(store.put(c)));

// What a new course starts with.
import {state, ended} from "./util.js";

export const newId = () => "c" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
export const guess = (code) => state.programs.find((p) => p.subject === code.split(" ")[0])?.id || "other";
export const statusIn = (term) => (term && ended(term) ? "done" : "planned");

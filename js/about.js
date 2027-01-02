// A course's description and links to Stanford's pages about it.
import {el} from "./util.js";
import {store} from "./store.js";

const explore = (code) => {
  const [subject, number] = code.split(" "),
    q = new URLSearchParams({q: subject + number, view: "catalog", "filter-coursestatus-Active": "on"});
  q.set("filter-departmentcode-" + subject, "on");
  q.set("filter-catalognumber-" + parseInt(number, 10), "on");
  return "https://explorecourses.stanford.edu/search?" + q;
};
const reviews = (code) =>
  "https://carta-beta.stanford.edu/course/" + encodeURIComponent(code.replace(/\s/g, ""));

function link(text, href) {
  const a = el("a", "", text);
  return Object.assign(a, {href, target: "_blank", rel: "noopener"});
}
// Descriptions are private copies, so an account without them only sees the links.
export function about(code) {
  const text = el("p", ""),
    box = el(
      "div",
      "about",
      text,
      el("p", "links", link("ExploreCourses", explore(code)), link("Reviews on Carta", reviews(code))),
    );
  text.hidden = true;
  store.description(code).then((description) => {
    text.textContent = description;
    text.hidden = !description;
  });
  return box;
}

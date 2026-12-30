// Reads and saves the plan in a private GitHub repository, so it follows you between devices.
const REPO = "PauRoca06/course-planner-data";
const TOKEN_KEY = "course-planner-token";

const encode = (text) =>
  btoa(Array.from(new TextEncoder().encode(text), (b) => String.fromCharCode(b)).join(""));
const decode = (base64) =>
  new TextDecoder().decode(Uint8Array.from(atob(base64.replace(/\s/g, "")), (c) => c.charCodeAt(0)));

// One course per line keeps the saved history easy to read.
const lines = (list) => "[\n" + list.map((x) => JSON.stringify(x)).join(",\n") + "\n]";
const serialize = ({programs, courses}) =>
  `{\n"programs": ${lines(programs)},\n"courses": ${lines(courses)}\n}\n`;

async function github(path, options = {}) {
  const response = await fetch(`https://api.github.com/repos/${REPO}/contents/${path}`, {
    cache: "no-store",
    ...options,
    headers: {
      Authorization: `Bearer ${store.token}`,
      Accept: "application/vnd.github+json",
      ...options.headers,
    },
  });
  if (!response.ok) throw Object.assign(new Error(`GitHub ${response.status}`), {status: response.status});
  return response;
}

async function readPlan() {
  const file = await (await github("plan.json")).json();
  return {sha: file.sha, plan: JSON.parse(decode(file.content))};
}

function apply(plan, {id, course}) {
  const courses = plan.courses.filter((c) => c.id !== id);
  if (course) courses.push(course);
  courses.sort((a, b) => a.term.localeCompare(b.term) || a.code.localeCompare(b.code));
  return {...plan, courses};
}

// Re-reads the file before each save and changes one course, so edits from another device are kept.
async function commit(change) {
  for (let attempt = 0; ; attempt++) {
    const {sha, plan} = await readPlan();
    const next = apply(plan, change);
    try {
      await github("plan.json", {
        method: "PUT",
        body: JSON.stringify({message: change.message, content: encode(serialize(next)), sha}),
      });
      return next;
    } catch (error) {
      if (error.status !== 409 || attempt === 3) throw error;
    }
  }
}

// Saves run one at a time, in order.
let queue = Promise.resolve();
let pending = 0;
function save(change) {
  pending++;
  const result = queue.then(() => commit(change)).finally(() => pending--);
  queue = result.catch(() => {});
  return result.then((plan) => store.onChange(plan));
}

export const store = {
  onChange() {},

  get token() {
    return localStorage.getItem(TOKEN_KEY) || "";
  },
  set token(value) {
    if (value) localStorage.setItem(TOKEN_KEY, value);
    else localStorage.removeItem(TOKEN_KEY);
  },

  async load() {
    if (!this.token) throw Object.assign(new Error(""), {signin: true});
    try {
      const {plan} = await readPlan();
      if (!pending) this.onChange(plan);
    } catch (error) {
      if ([401, 403, 404].includes(error.status)) {
        throw Object.assign(
          new Error("That token can’t open your courses. Check its repository access and expiry date."),
          {signin: true},
        );
      }
      throw new Error("Your courses couldn’t be loaded. Check your connection and reload.");
    }
  },

  async loadCatalog() {
    const response = await github("catalog.json", {headers: {Accept: "application/vnd.github.raw+json"}});
    const {year, courses} = await response.json();
    const meeting = ([days, start, end]) => ({days, start, end});
    const section = ([id, type, meets]) => ({id, type, meets: meets.map(meeting)});
    return {
      year,
      courses: courses.map(([code, title, min, max, ways, quarters]) => ({
        code,
        title,
        min,
        max,
        ways,
        quarters: Object.fromEntries(
          Object.entries(quarters).map(([q, sections]) => [q, sections.map(section)]),
        ),
      })),
    };
  },

  put: (course) => save({id: course.id, course, message: `Save ${course.code}`}),
  remove: (course) => save({id: course.id, message: `Remove ${course.code}`}),
};

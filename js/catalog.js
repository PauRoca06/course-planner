// Loads catalog.json, the public course list made by scripts/fetch_catalog.py.
const meeting = ([days, start, end]) => ({days, start, end});
const section = ([id, type, meets]) => ({id, type, meets: meets.map(meeting)});
const course = ([code, title, min, max, ways, quarters]) => ({
  code,
  title,
  min,
  max,
  ways,
  quarters: Object.fromEntries(Object.entries(quarters).map(([q, sections]) => [q, sections.map(section)])),
});

export async function loadCatalog() {
  const response = await fetch("catalog.json");
  if (!response.ok) throw new Error(`Catalog ${response.status}`);
  const {year, courses} = await response.json();
  return {year, courses: new Map(courses.map((row) => [row[0], course(row)]))};
}

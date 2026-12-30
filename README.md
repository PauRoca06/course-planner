# Course planner

**Open it: https://pauroca06.github.io/course-planner/**

A four-year course planner for Stanford, in the style of OnCourse.

## How to use it

1. **Sign in** with Google.
2. **Add a course.** Search by code or title, pick a result, choose the quarter and save.
3. **Move a course.** Drag it to another quarter, or click it and change the quarter.
4. **Plan your week.** Click a quarter's name to see its calendar, then tick the sections you want.
5. **Check requirements.** The Requirements tab shows Ways, COLLEGE, Writing and unit totals.

Changes save automatically and appear on every device. Only the owner’s Google account can open the courses.

## Code

Plain HTML, CSS and JavaScript with no build step or dependencies.

| File                                   | What it does                               |
| -------------------------------------- | ------------------------------------------ |
| `index.html`, `style.css`              | Page and styles                            |
| `js/main.js`                           | Starts the page                            |
| `js/store.js`, `js/firebase-config.js` | Google sign-in and saving, with Firebase   |
| `firestore.rules`                      | Who can read and change the courses        |
| `js/planner.js`                        | Years by quarter                           |
| `js/schedule.js`                       | Week calendar and sections                 |
| `js/requirements.js`                   | Requirement checks                         |
| `js/search.js`, `js/editor.js`         | Catalog search, add and edit window        |
| `js/util.js`                           | Shared state and helpers                   |
| `js/catalog.js`, `catalog.json`        | Stanford’s public course list for one year |

Run it with `python3 -m http.server`, and test it with `node --test`. Pushing to `main` updates the site.

To load a new year of courses, run `python3 scripts/fetch_catalog.py 2027` (for 2027-28), then commit and push.

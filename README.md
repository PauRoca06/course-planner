# Course planner

**Open it: https://pauroca06.github.io/course-planner/**

A four-year course planner for Stanford, in the style of OnCourse.

## How to use it

1. **Sign in** with Google. Then import your OnCourse CSV if you have one, and add your majors in Requirements.
2. **Add a course.** Click **Add** in a quarter (or the search box), use the ‹ › arrows to change quarter, and click a
   course to add it.
3. **Move a course.** Each card shows the quarters it's offered in. Click one to move it there, or drag the card: the
   quarters light up when the course is offered. The × in the schedule removes it.
4. **Plan your week.** Click a quarter's name to see its calendar, then tick the sections you want.
5. **Check requirements.** The Requirements tab shows what each degree still needs, plus Ways, COLLEGE, Writing and
   total units.

Changes save automatically and appear on every device. Each person has a separate plan, and only
invited Google accounts can sign in.

## Code

Plain HTML, CSS and JavaScript with no build step or dependencies.

| File                                   | What it does                               |
| -------------------------------------- | ------------------------------------------ |
| `index.html`, `style.css`              | Page and styles                            |
| `js/main.js`                           | Starts the page                            |
| `js/store.js`, `js/firebase-config.js` | Google sign-in and saving, with Firebase   |
| `js/planner.js`                        | Years by quarter                           |
| `js/schedule.js`                       | Week calendar for one quarter              |
| `js/sections.js`                       | Class times and units, and choosing them   |
| `js/requirements.js`                   | Ways, COLLEGE and Writing                  |
| `js/degrees.js`                        | The rules for each degree                  |
| `js/audit.js`, `js/progress.js`        | Degree checks and how they’re shown        |
| `js/search.js`, `js/editor.js`         | Catalog search and the edit window         |
| `js/programs.js`                       | Majors and minors                          |
| `js/importer.js`, `js/csv.js`          | Import and export                          |
| `js/plan.js`                           | What a new course starts with              |
| `js/course.js`                         | The page for one course                    |
| `js/pages.js`                          | Which page is open, and going back         |
| `js/offered.js`                        | Quarters and units each course allows      |
| `js/actions.js`                        | Add, move and remove, with undo            |
| `js/util.js`                           | Shared state and helpers                   |
| `js/catalog.js`, `catalog.json`        | Stanford’s public course list for one year |

Run the tests with `node --test`. Pushing to `main` updates the site.

To add a degree, copy an entry in `js/degrees.js` and change its rules to match the Stanford Bulletin.

To load a new year of courses, run `python3 scripts/fetch_catalog.py 2027` (for 2027-28), then commit and push.

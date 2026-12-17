# T07 · Filter the student table by name

Depends on: T01, T02, T03, T04, T05, T06

## Goal

The teacher can type text into a search field above the student table and the table filters in real time, showing only the students whose name contains the typed text. The filter is a view only: it never changes the data.

## Context

- GitHub issue #1 (rusben/lliuraments): «Filtrar la taula d'alumnes pel nom». The student table shows all students at once, and when there are many it is hard to find a specific one. The issue asks for a text search field above the table that filters the list in real time as the user types, showing only the students whose name contains the typed text. The filter is only a view: it must not modify the data.
- This task builds on T01–T06: `server.js` already exports `createServer(dataFile)`, serves the files of `webs/` and the JSON API under `/api`, and `GET /api/data` already returns the whole state. `webs/lliuraments.js` already exports `cellStatus`, `formatDate`, `isValidStudentName`, `isValidPracticeTitle`, `isValidDueDate`, `addStudent`, `updateStudent`, `deleteStudent`, `addPractice`, `updatePractice`, `deletePractice`, `markDelivery`, `undoDelivery`, `studentTotals`, `practiceRate`, `daysRemaining` and `daysLabel`.
- The data lives in `data/lliuraments.json`: `students` is a list of `{ id, name, group }`. The page renders one row per student from the state returned by `GET /api/data`.
- The filter must ignore case and accents: «ana» matches «Anna» and «Joana»; «garcia» matches «García». Clearing the field shows all students again. When no student matches, the page shows the message `No s'ha trobat cap estudiant amb aquest nom.`
- The states of a delivery are always shown with these words: **Lliurat**, **Tard**, **Pendent**. Dates are shown on the page in the `DD/MM/YYYY` format. Text that comes from the data is inserted into the page with `textContent`, never with `innerHTML`.
- Load the `project-design` skill and follow its rules for the page.

## Do not

- Do not add or change any API endpoint: the filter is client-side only and must not call the API.
- Do not add or change any pure logic function other than the filter function of this task.
- Do not filter by any field other than the student name (no group filter, no sorting).
- Do not touch `data/lliuraments.json` or any file under `tests/` other than the two test files.
- Do not add dependencies: only Node built-in modules and no framework.
- Do not create any web file at the repository root.

## Acceptance criteria

1. **Server**: this task adds no new route and changes no existing one. `GET /api/data` keeps responding `200` with the whole state `{ practices, students, deliveries }`, and every other `/api` route keeps responding as in the previous tasks.
2. **Logic**: `webs/lliuraments.js` exports `filterStudents(students, query)`, which takes the list of students `{ id, name, group }` and a query string, and returns a new list with only the students whose name contains the query as a partial match, ignoring case and accents (for example «ana» matches «Anna» and «Joana», «garcia» matches «García»). An empty or whitespace-only query returns all students. It never mutates the input list.
3. **Page**: `webs/index.html` shows, above the student table, a text input with the label `Cerca per nom`. Typing in the field filters the table immediately (on every `input` event), showing only the students whose name contains the typed text, with the same case- and accent-insensitive partial match as `filterStudents`. Clearing the field shows all students again. When no student matches, the table area shows the message `No s'ha trobat cap estudiant amb aquest nom.` instead of rows. The filter never calls the API and never changes the data: `data/lliuraments.json` does not change when filtering. All the texts of this feature are in Catalan.
4. **Tests**: `npm test` passes. `tests/lliuraments.test.mjs` tests `filterStudents` (partial match, case-insensitivity, accent-insensitivity, empty and whitespace-only query returning all students, no match returning an empty list, and the input list not being mutated). `tests/api.test.mjs` keeps passing unchanged: `GET /api/data` responds `200` with `{ practices, students, deliveries }`. No test modifies `data/lliuraments.json`.

## Tests

- `tests/lliuraments.test.mjs` (unit, `node:test` + `node:assert`):
  - `filterStudents` returns only the students whose name contains the query (partial match, for example «ferr» matches «Laia Ferrer Puig»).
  - `filterStudents` ignores case («ana» matches «Anna»).
  - `filterStudents` ignores accents («garcia» matches «García»).
  - `filterStudents` returns all students when the query is empty or whitespace-only.
  - `filterStudents` returns an empty list when no student matches.
  - `filterStudents` does not mutate the input list.
- `tests/api.test.mjs` (integration, `createServer` on port `0` with a temporary copy of the data, `fetch`, close the server when done):
  - `GET /api/data` responds `200` with `{ practices, students, deliveries }` (unchanged from the previous tasks).
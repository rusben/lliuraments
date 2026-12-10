# T02 · Manage students

Depends on: T01

## Goal

The teacher can add, rename, change the group of, and delete students, and the table updates immediately. Deleting a student also removes their deliveries.

## Context

- This task builds on T01: `server.js` already exports `createServer(dataFile)`, serves the files of `webs/` and the JSON API under `/api`, and `GET /api/data` already returns the whole state. `webs/lliuraments.js` already exports `cellStatus` and `formatDate`.
- The data lives in `data/lliuraments.json`: `students` is a list of `{ id, name, group }` and `deliveries` is a list of `{ studentId, practiceId, date }`. Ids are sequential integers (max + 1). Deleting a student also deletes their related deliveries (cascade).
- The server reads the data file on every request and saves it on every change (first to a temporary file, then rename); it never keeps a copy of the data in memory. Every correct write responds with `200` and the full updated data. Invalid data or malformed JSON gets `400`; a route or an id that does not exist gets `404`. Errors always have the body `{ "error": "message" }` and change nothing. Never accept request bodies larger than 100 kB.
- The page gets the data from `GET /api/data` with `fetch` and `cache: "no-store"`, and saves every change by calling the API. After every change the page redraws itself with the data the server responded with, without reloading. If the server does not respond or returns an error, show a visible message instead of leaving the page blank.
- The states of a delivery are always shown with these words: **Lliurat**, **Tard**, **Pendent**. Dates are shown on the page in the `DD/MM/YYYY` format. Text that comes from the data is inserted into the page with `textContent`, never with `innerHTML`.
- Load the `project-design` skill and follow its rules for the page.

## Do not

- Do not add endpoints or controls for deliverables (practices): managing deliverables belongs to a later task.
- Do not add endpoints or controls for deliveries: marking and undoing deliveries belong to later tasks.
- Do not add per-student totals or per-deliverable delivery rates: they belong to a later task.
- Do not touch `data/lliuraments.json` or any file under `tests/` other than the two test files.
- Do not add dependencies: only Node built-in modules and no framework.
- Do not create any web file at the repository root.

## Acceptance criteria

1. **Server**: `POST /api/students` takes the body `{ name, group }` and responds `201` with the created student `{ id, name, group }` (a new sequential integer id) and the full updated data; it responds `400` with `{ "error": ... }` when `name` is missing or empty, and changes nothing. `PUT /api/students/:id` takes the body `{ name, group }` and responds `200` with the full updated data; it responds `400` with `{ "error": ... }` when `name` is missing or empty, and `404` with `{ "error": ... }` when the id does not exist, and changes nothing in both cases. `DELETE /api/students/:id` responds `200` with the full updated data and removes the student and their deliveries; it responds `404` with `{ "error": ... }` when the id does not exist and changes nothing. A request body larger than 100 kB responds `400`.
2. **Logic**: `webs/lliuraments.js` exports `addStudent(students, name, group)`, which takes the list of students and a name and a group, and returns `{ students, student }` with the new list and the created student `{ id, name, group }` (id = max existing id + 1, or 1 when the list is empty). It exports `updateStudent(students, id, name, group)`, which takes the list, an id, a name and a group, and returns `{ students, student }` with the updated list and student, or `null` when the id does not exist. It exports `deleteStudent(students, deliveries, id)`, which takes the lists of students and deliveries and an id, and returns `{ students, deliveries }` with the student and their deliveries removed, or `null` when the id does not exist.
3. **Page**: `webs/index.html` shows a `section` with an `h2` with the text `Afegir alumne` containing a form with the labels `Nom` and `Grup`, two fields, and a button with the text `Afegir`. Each student row shows, next to the name on the same line, a button with the text `Edita` and a button with the text `Esborra`. `Edita` lets the teacher change the name and the group of that student and saves the change; `Esborra` asks for confirmation and, when confirmed, deletes the student and their deliveries. After any change the table redraws itself with the data the server responded with, without reloading. If the server does not respond or returns an error, the page shows the message `No s'han pogut desar les dades.` instead of leaving the page blank.
4. **Tests**: `npm test` passes. `tests/lliuraments.test.mjs` tests `addStudent` (a new sequential id, the created student), `updateStudent` (the name and group change, `null` for a missing id) and `deleteStudent` (the student and their deliveries are removed, `null` for a missing id). `tests/api.test.mjs` starts `createServer` on port `0` with a temporary copy of the data and tests `POST /api/students` (`201`, `400` for an empty name), `PUT /api/students/:id` (`200`, `400` for an empty name, `404` for a missing id) and `DELETE /api/students/:id` (`200` and the cascade, `404` for a missing id). No test modifies `data/lliuraments.json`.

## Tests

- `tests/lliuraments.test.mjs` (unit, `node:test` + `node:assert`):
  - `addStudent` returns the created student with id = max existing id + 1, and id = 1 when the list is empty.
  - `updateStudent` changes the name and the group of the student with the given id.
  - `updateStudent` returns `null` when the id does not exist.
  - `deleteStudent` removes the student and their deliveries from the lists.
  - `deleteStudent` returns `null` when the id does not exist.
- `tests/api.test.mjs` (integration, `createServer` on port `0` with a temporary copy of the data, `fetch`, close the server when done):
  - `POST /api/students` with `{ name, group }` responds `201` with the created student and the full updated data.
  - `POST /api/students` with an empty or missing `name` responds `400` with `{ "error": ... }` and changes nothing.
  - `PUT /api/students/:id` with `{ name, group }` responds `200` with the full updated data.
  - `PUT /api/students/:id` with an empty or missing `name` responds `400` with `{ "error": ... }` and changes nothing.
  - `PUT /api/students/:id` with a missing id responds `404` with `{ "error": ... }` and changes nothing.
  - `DELETE /api/students/:id` responds `200` with the full updated data and removes the student and their deliveries.
  - `DELETE /api/students/:id` with a missing id responds `404` with `{ "error": ... }` and changes nothing.

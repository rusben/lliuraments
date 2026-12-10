# T03 · Manage deliverables

Depends on: T01

## Goal

The teacher can add, edit (title and deadline date), and delete deliverables, and the table's columns update immediately. Deleting a deliverable also removes its deliveries.

## Context

- This task builds on T01 and T02: `server.js` already exports `createServer(dataFile)`, serves the files of `webs/` and the JSON API under `/api`, `GET /api/data` already returns the whole state, and the student endpoints already exist. `webs/lliuraments.js` already exports `cellStatus`, `formatDate`, `addStudent`, `updateStudent` and `deleteStudent`.
- The data lives in `data/lliuraments.json`: `practices` is a list of `{ id, title, dueDate }` and `deliveries` is a list of `{ studentId, practiceId, date }`. Ids are sequential integers (max + 1). Deleting a deliverable also deletes its related deliveries (cascade).
- The server reads the data file on every request and saves it on every change (first to a temporary file, then rename); it never keeps a copy of the data in memory. Every correct write responds with `200` and the full updated data. Invalid data or malformed JSON gets `400`; a route or an id that does not exist gets `404`. Errors always have the body `{ "error": "message" }` and change nothing. Never accept request bodies larger than 100 kB.
- The page gets the data from `GET /api/data` with `fetch` and `cache: "no-store"`, and saves every change by calling the API. After every change the page redraws itself with the data the server responded with, without reloading. If the server does not respond or returns an error, show a visible message instead of leaving the page blank.
- The states of a delivery are always shown with these words: **Lliurat**, **Tard**, **Pendent**. Dates are shown on the page in the `DD/MM/YYYY` format. Text that comes from the data is inserted into the page with `textContent`, never with `innerHTML`.
- Load the `project-design` skill and follow its rules for the page.

## Do not

- Do not add endpoints or controls for deliveries: marking and undoing deliveries belong to later tasks.
- Do not add per-deliverable delivery rates or days remaining: they belong to a later task.
- Do not touch `data/lliuraments.json` or any file under `tests/` other than the two test files.
- Do not add dependencies: only Node built-in modules and no framework.
- Do not create any web file at the repository root.

## Acceptance criteria

1. **Server**: `POST /api/practices` takes the body `{ title, dueDate }` and responds `201` with the created deliverable `{ id, title, dueDate }` (a new sequential integer id) and the full updated data; it responds `400` with `{ "error": ... }` when `title` is missing or empty or when `dueDate` is missing or not a `YYYY-MM-DD` date, and changes nothing. `PUT /api/practices/:id` takes the body `{ title, dueDate }` and responds `200` with the full updated data; it responds `400` with `{ "error": ... }` when `title` is missing or empty or when `dueDate` is missing or not a `YYYY-MM-DD` date, and `404` with `{ "error": ... }` when the id does not exist, and changes nothing in both cases. `DELETE /api/practices/:id` responds `200` with the full updated data and removes the deliverable and its deliveries; it responds `404` with `{ "error": ... }` when the id does not exist and changes nothing. A request body larger than 100 kB responds `400`.
2. **Logic**: `webs/lliuraments.js` exports `addPractice(practices, title, dueDate)`, which takes the list of deliverables and a title and a due date, and returns `{ practices, practice }` with the new list and the created deliverable `{ id, title, dueDate }` (id = max existing id + 1, or 1 when the list is empty). It exports `updatePractice(practices, id, title, dueDate)`, which takes the list, an id, a title and a due date, and returns `{ practices, practice }` with the updated list and deliverable, or `null` when the id does not exist. It exports `deletePractice(practices, deliveries, id)`, which takes the lists of deliverables and deliveries and an id, and returns `{ practices, deliveries }` with the deliverable and its deliveries removed, or `null` when the id does not exist.
3. **Page**: `webs/index.html` shows a `section` with an `h2` with the text `Afegir pràctica` containing a form with the labels `Títol` and `Data límit`, two fields, and a button with the text `Afegir`. Each deliverable column header shows, in a line of small text below the title, the due date in `DD/MM/YYYY`, and the buttons `Edita` and `Esborra`. `Edita` lets the teacher change the title and the due date of that deliverable and saves the change; `Esborra` asks for confirmation and, when confirmed, deletes the deliverable and its deliveries. After any change the table redraws itself with the data the server responded with, without reloading. If the server does not respond or returns an error, the page shows the message `No s'han pogut desar les dades.` instead of leaving the page blank.
4. **Tests**: `npm test` passes. `tests/lliuraments.test.mjs` tests `addPractice` (a new sequential id, the created deliverable), `updatePractice` (the title and due date change, `null` for a missing id) and `deletePractice` (the deliverable and its deliveries are removed, `null` for a missing id). `tests/api.test.mjs` starts `createServer` on port `0` with a temporary copy of the data and tests `POST /api/practices` (`201`, `400` for an empty title or a malformed date), `PUT /api/practices/:id` (`200`, `400` for an empty title or a malformed date, `404` for a missing id) and `DELETE /api/practices/:id` (`200` and the cascade, `404` for a missing id). No test modifies `data/lliuraments.json`.

## Tests

- `tests/lliuraments.test.mjs` (unit, `node:test` + `node:assert`):
  - `addPractice` returns the created deliverable with id = max existing id + 1, and id = 1 when the list is empty.
  - `updatePractice` changes the title and the due date of the deliverable with the given id.
  - `updatePractice` returns `null` when the id does not exist.
  - `deletePractice` removes the deliverable and its deliveries from the lists.
  - `deletePractice` returns `null` when the id does not exist.
- `tests/api.test.mjs` (integration, `createServer` on port `0` with a temporary copy of the data, `fetch`, close the server when done):
  - `POST /api/practices` with `{ title, dueDate }` responds `201` with the created deliverable and the full updated data.
  - `POST /api/practices` with an empty or missing `title` responds `400` with `{ "error": ... }` and changes nothing.
  - `POST /api/practices` with a missing or malformed `dueDate` responds `400` with `{ "error": ... }` and changes nothing.
  - `PUT /api/practices/:id` with `{ title, dueDate }` responds `200` with the full updated data.
  - `PUT /api/practices/:id` with an empty or missing `title` responds `400` with `{ "error": ... }` and changes nothing.
  - `PUT /api/practices/:id` with a missing or malformed `dueDate` responds `400` with `{ "error": ... }` and changes nothing.
  - `PUT /api/practices/:id` with a missing id responds `404` with `{ "error": ... }` and changes nothing.
  - `DELETE /api/practices/:id` responds `200` with the full updated data and removes the deliverable and its deliveries.
  - `DELETE /api/practices/:id` with a missing id responds `404` with `{ "error": ... }` and changes nothing.

# T01 · Server skeleton and read-only table

Depends on: —

## Goal

Start the app with `npm start` and see, at `http://localhost:3000`, a read-only table with one row per student and one column per deliverable, showing the status of each cell (on time / late / pending), loaded from `data/lliuraments.json`. Nothing can be edited.

## Context

- `server.js` lives at the repository root and uses only Node built-in modules (`node:http`, `node:fs`, `node:path`, ...). It exports `createServer(dataFile)`, which returns the server without making it listen; it listens only when run directly, on the port from the `PORT` environment variable or `3000`, with `data/lliuraments.json`.
- The whole web lives in `webs/`: `index.html` (the page), `styles.css` (the styles), `main.js` (DOM code), `lliuraments.js` (pure app logic, an ES module used by both the page and the server). No web file lives at the repository root.
- The data lives in `data/lliuraments.json` and holds three lists: `practices` (`{ id, title, dueDate }`), `students` (`{ id, name, group }`), `deliveries` (`{ studentId, practiceId, date }`). Cell status is derived, not stored: `date ≤ dueDate` → on time, `date > dueDate` → late, no delivery → pending.
- The server reads the data file on every request and never keeps a copy of the data in memory. It serves the files of `webs/` and a JSON API under `/api`.
- The page gets the data from `GET /api/data` with `fetch` and `cache: "no-store"`. It never reads the JSON file directly and never carries written data in the code or in the HTML.
- The states of a delivery are always shown with these words: **Lliurat**, **Tard**, **Pendent**. Dates are shown on the page in the `DD/MM/YYYY` format, even though the JSON stores `YYYY-MM-DD`.
- Load the `project-design` skill and follow its rules for the page.

## Do not

- Do not add any write endpoint (`POST`, `PUT`, `DELETE`) or any editing control: adding, editing and deleting students and deliverables, and marking and undoing deliveries, belong to later tasks.
- Do not add per-student totals or per-deliverable delivery rates: they belong to a later task.
- Do not touch `data/lliuraments.json` or any file under `tests/` other than the two test files this task creates.
- Do not add dependencies: only Node built-in modules and no framework.
- Do not create any web file at the repository root.

## Acceptance criteria

1. **Server**: `server.js` exports `createServer(dataFile)`, which returns the server without making it listen; it listens only when run directly, on the port from `PORT` or `3000`, with `data/lliuraments.json`. It serves the files of `webs/` (`/` returns `webs/index.html`) and the JSON API under `/api`. `GET /api/data` responds `200` with the whole state `{ practices, students, deliveries }` read from the data file on every request. Any other method or path under `/api` responds `404` with the body `{ "error": "message" }`. A request for a file outside `webs/` responds `404`. This task has no request with a body, so there is no `400` case.
2. **Logic**: `webs/lliuraments.js` exports `cellStatus(delivery, practice)`, which takes a delivery record `{ studentId, practiceId, date }` or `null` and a practice `{ id, title, dueDate }`, and returns `"on time"` when `date ≤ dueDate`, `"late"` when `date > dueDate`, and `"pending"` when there is no delivery. It also exports `formatDate(isoDate)`, which takes a `YYYY-MM-DD` string and returns the `DD/MM/YYYY` string.
3. **Page**: `webs/index.html` shows, at `http://localhost:3000`, a table with one row per student and one column per deliverable. The page has an `h1` with the text `Lliuraments` and a `section` with an `h2` with the text `Taula de lliuraments`. Each row header (`th scope="row"`) shows the student name; each column header (`th scope="col"`) shows the deliverable title. Each cell shows a badge with the text `Lliurat`, `Tard` or `Pendent`, and, when there is a delivery, the date in `DD/MM/YYYY` next to the badge. There is no button, form or control that edits anything. While the data is loading the page shows the message `Carregant les dades…`; if the server does not respond or returns an error, it shows the message `No s'han pogut carregar les dades.` instead of a blank page.
4. **Tests**: `npm test` passes. `tests/lliuraments.test.mjs` tests `cellStatus` (on time when `date < dueDate`, on time when `date = dueDate`, late when `date > dueDate`, pending when there is no delivery) and `formatDate` (a `YYYY-MM-DD` string becomes `DD/MM/YYYY`). `tests/api.test.mjs` starts `createServer` on port `0` with a temporary copy of the data and tests that `GET /api/data` responds `200` with `{ practices, students, deliveries }`, that an unknown `/api` route responds `404` with `{ "error": ... }`, and that a request for a file outside `webs/` responds `404`. No test modifies `data/lliuraments.json`.

## Tests

- `tests/lliuraments.test.mjs` (unit, `node:test` + `node:assert`):
  - `cellStatus` returns `"on time"` when the delivery date is before the due date.
  - `cellStatus` returns `"on time"` when the delivery date equals the due date.
  - `cellStatus` returns `"late"` when the delivery date is after the due date.
  - `cellStatus` returns `"pending"` when there is no delivery.
  - `formatDate` converts `2026-03-05` to `05/03/2026`.
- `tests/api.test.mjs` (integration, `createServer` on port `0` with a temporary copy of the data, `fetch`, close the server when done):
  - `GET /api/data` responds `200` with `{ practices, students, deliveries }`.
  - An unknown `/api` route responds `404` with `{ "error": ... }`.
  - A request for a file outside `webs/` responds `404`.

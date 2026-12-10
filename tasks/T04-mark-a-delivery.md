# T04 · Mark a delivery

Depends on: T02, T03

## Goal

The teacher can click on any pending cell, pick the delivery date, and the cell changes to on time or late depending on whether the date is on or before the deadline. Once marked, the cell is locked and cannot be edited.

## Context

- This task builds on T01, T02 and T03: `server.js` already exports `createServer(dataFile)`, serves the files of `webs/` and the JSON API under `/api`, `GET /api/data` already returns the whole state, and the student and deliverable endpoints already exist. `webs/lliuraments.js` already exports `cellStatus`, `formatDate`, `addStudent`, `updateStudent`, `deleteStudent`, `addPractice`, `updatePractice` and `deletePractice`.
- The data lives in `data/lliuraments.json`: `deliveries` is a list of `{ studentId, practiceId, date }`. A delivery is uniquely identified by the pair `(studentId, practiceId)`; there can only be one per pair. Cell status is derived, not stored: `date ≤ dueDate` → on time, `date > dueDate` → late, no delivery → pending.
- A marked delivery is locked: the API rejects any change unless the delivery is deleted first. Undoing a delivery belongs to a later task.
- The server reads the data file on every request and saves it on every change (first to a temporary file, then rename); it never keeps a copy of the data in memory. Every correct write responds with `200` and the full updated data. Invalid data or malformed JSON gets `400`; a route or an id that does not exist gets `404`; a locked cell gets `409`. Errors always have the body `{ "error": "message" }` and change nothing. Never accept request bodies larger than 100 kB.
- The page gets the data from `GET /api/data` with `fetch` and `cache: "no-store"`, and saves every change by calling the API. After every change the page redraws itself with the data the server responded with, without reloading. If the server does not respond or returns an error, show a visible message instead of leaving the page blank.
- The states of a delivery are always shown with these words: **Lliurat**, **Tard**, **Pendent**. Dates are shown on the page in the `DD/MM/YYYY` format. Text that comes from the data is inserted into the page with `textContent`, never with `innerHTML`.
- Load the `project-design` skill and follow its rules for the page.

## Do not

- Do not add an endpoint or control to undo a delivery: undoing belongs to a later task.
- Do not add per-student totals or per-deliverable delivery rates: they belong to a later task.
- Do not touch `data/lliuraments.json` or any file under `tests/` other than the two test files.
- Do not add dependencies: only Node built-in modules and no framework.
- Do not create any web file at the repository root.

## Acceptance criteria

1. **Server**: `POST /api/deliveries` takes the body `{ studentId, practiceId, date }` and responds `201` with the created delivery `{ studentId, practiceId, date }` and the full updated data; it responds `400` with `{ "error": ... }` when `studentId` or `practiceId` is missing or not an integer, or when `date` is missing or not a `YYYY-MM-DD` date, and changes nothing; it responds `404` with `{ "error": ... }` when the student or the deliverable does not exist, and changes nothing; it responds `409` with `{ "error": ... }` when a delivery for the pair `(studentId, practiceId)` already exists, and changes nothing. A request body larger than 100 kB responds `400`.
2. **Logic**: `webs/lliuraments.js` exports `markDelivery(deliveries, studentId, practiceId, date)`, which takes the list of deliveries, a student id, a practice id and a date, and returns `{ deliveries, delivery }` with the new list and the created delivery `{ studentId, practiceId, date }`, or `null` when a delivery for the pair already exists (locked cell).
3. **Page**: `webs/index.html` shows, in every pending cell, a button with the text `Marcar`. Clicking it opens a form with the label `Data`, a date field, and the buttons `Desa` and `Cancel·la`. When the teacher saves a date, the cell shows the badge `Lliurat` or `Tard` (depending on whether the date is on or before the deadline) with the date in `DD/MM/YYYY` next to it, and the cell is no longer a button. After any change the table redraws itself with the data the server responded with, without reloading. If the server does not respond or returns an error, the page shows the message `No s'han pogut desar les dades.` instead of leaving the page blank.
4. **Tests**: `npm test` passes. `tests/lliuraments.test.mjs` tests `markDelivery` (the delivery is added to the list, `null` when the pair already exists). `tests/api.test.mjs` starts `createServer` on port `0` with a temporary copy of the data and tests `POST /api/deliveries` (`201`, `400` for a malformed date or a missing id, `404` for a missing student or practice, `409` for a pair that already exists). No test modifies `data/lliuraments.json`.

## Tests

- `tests/lliuraments.test.mjs` (unit, `node:test` + `node:assert`):
  - `markDelivery` adds the delivery `{ studentId, practiceId, date }` to the list and returns it.
  - `markDelivery` returns `null` when a delivery for the pair already exists.
- `tests/api.test.mjs` (integration, `createServer` on port `0` with a temporary copy of the data, `fetch`, close the server when done):
  - `POST /api/deliveries` with `{ studentId, practiceId, date }` responds `201` with the created delivery and the full updated data.
  - `POST /api/deliveries` with a missing or malformed `date` responds `400` with `{ "error": ... }` and changes nothing.
  - `POST /api/deliveries` with a missing or non-integer `studentId` or `practiceId` responds `400` with `{ "error": ... }` and changes nothing.
  - `POST /api/deliveries` with a student or practice id that does not exist responds `404` with `{ "error": ... }` and changes nothing.
  - `POST /api/deliveries` for a pair that already exists responds `409` with `{ "error": ... }` and changes nothing.
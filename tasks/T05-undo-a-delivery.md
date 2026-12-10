# T05 · Undo a delivery

Depends on: T04

## Goal

The teacher can click on a marked cell to undo the delivery via a button that asks for confirmation, which puts the cell back to pending and unlocks it.

## Context

- This task builds on T01, T02, T03 and T04: `server.js` already exports `createServer(dataFile)`, serves the files of `webs/` and the JSON API under `/api`, `GET /api/data` already returns the whole state, the student and deliverable endpoints already exist, and `POST /api/deliveries` already marks a delivery. `webs/lliuraments.js` already exports `cellStatus`, `formatDate`, `addStudent`, `updateStudent`, `deleteStudent`, `addPractice`, `updatePractice`, `deletePractice` and `markDelivery`.
- The data lives in `data/lliuraments.json`: `deliveries` is a list of `{ studentId, practiceId, date }`. A delivery is uniquely identified by the pair `(studentId, practiceId)`. Undoing a delivery removes it from the list, which puts the cell back to pending and unlocks it.
- The server reads the data file on every request and saves it on every change (first to a temporary file, then rename); it never keeps a copy of the data in memory. Every correct write responds with `200` and the full updated data. Invalid data or malformed JSON gets `400`; a route or an id that does not exist gets `404`. Errors always have the body `{ "error": "message" }` and change nothing. Never accept request bodies larger than 100 kB.
- The page gets the data from `GET /api/data` with `fetch` and `cache: "no-store"`, and saves every change by calling the API. After every change the page redraws itself with the data the server responded with, without reloading. If the server does not respond or returns an error, show a visible message instead of leaving the page blank.
- The states of a delivery are always shown with these words: **Lliurat**, **Tard**, **Pendent**. Dates are shown on the page in the `DD/MM/YYYY` format. Text that comes from the data is inserted into the page with `textContent`, never with `innerHTML`.
- Load the `project-design` skill and follow its rules for the page.

## Do not

- Do not add an endpoint or control to mark a delivery: marking belongs to a previous task.
- Do not add per-student totals or per-deliverable delivery rates: they belong to a later task.
- Do not touch `data/lliuraments.json` or any file under `tests/` other than the two test files.
- Do not add dependencies: only Node built-in modules and no framework.
- Do not create any web file at the repository root.

## Acceptance criteria

1. **Server**: `DELETE /api/deliveries/:studentId/:practiceId` responds `200` with the full updated data and removes the delivery for the pair `(studentId, practiceId)`; it responds `404` with `{ "error": ... }` when the delivery does not exist, and changes nothing. This task adds no request with a body, so there is no `400` case.
2. **Logic**: `webs/lliuraments.js` exports `undoDelivery(deliveries, studentId, practiceId)`, which takes the list of deliveries, a student id and a practice id, and returns `{ deliveries }` with the delivery for the pair removed, or `null` when the delivery does not exist.
3. **Page**: `webs/index.html` shows, in every marked cell (badge `Lliurat` or `Tard`), a button with the text `Desfer`. Clicking it asks for confirmation with the message `Segur que vols desfer el lliurament?`; when confirmed, the delivery is undone and the cell shows the badge `Pendent` again and is no longer marked. After any change the table redraws itself with the data the server responded with, without reloading. If the server does not respond or returns an error, the page shows the message `No s'han pogut desar les dades.` instead of leaving the page blank.
4. **Tests**: `npm test` passes. `tests/lliuraments.test.mjs` tests `undoDelivery` (the delivery is removed from the list, `null` when the delivery does not exist). `tests/api.test.mjs` starts `createServer` on port `0` with a temporary copy of the data and tests `DELETE /api/deliveries/:studentId/:practiceId` (`200` and the delivery is removed, `404` for a delivery that does not exist). No test modifies `data/lliuraments.json`.

## Tests

- `tests/lliuraments.test.mjs` (unit, `node:test` + `node:assert`):
  - `undoDelivery` removes the delivery for the pair from the list.
  - `undoDelivery` returns `null` when the delivery does not exist.
- `tests/api.test.mjs` (integration, `createServer` on port `0` with a temporary copy of the data, `fetch`, close the server when done):
  - `DELETE /api/deliveries/:studentId/:practiceId` responds `200` with the full updated data and removes the delivery.
  - `DELETE /api/deliveries/:studentId/:practiceId` for a delivery that does not exist responds `404` with `{ "error": ... }` and changes nothing.
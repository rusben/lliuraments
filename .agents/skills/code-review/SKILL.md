---
name: code-review
description: Reviews changes to this app, built with HTML, CSS, JavaScript and a dependency-free Node server. Use it whenever reviewing code changes or verifying that a task is done.
---

# Code review

Review the changes of the current task against the checks below, in this exact order. Report the result of each check and state whether the task can be marked as done.

## Checks, in order

1. **Acceptance criteria**: every acceptance criterion of the current task is met.
2. **No regressions**: existing functionality still works; nothing that worked before is broken.
3. **Structure**: `server.js` is at the repository root and uses only Node built-in modules (`node:http`, `node:fs`, `node:path`, ...). It exports `createServer(dataFile)`, which returns the server without making it listen; it listens only when run directly, on the port from `PORT` or `3000`, with `data/lliuraments.json`. The whole web is in `webs/` (`index.html`, `styles.css`, `main.js`, `lliuraments.js`); no web file exists at the repository root.
4. **Data only through the API**: the page gets the data from `GET /api/data` with `fetch` and `cache: "no-store"`, and saves every change by calling the API. It never reads the JSON file directly and never carries written data in the code or in the HTML.
5. **Server rules**: the server reads the data file on every request and saves it on every change (first to a temporary file, then rename), with no copy kept in memory. Every correct write responds with `200` and the full updated data. Invalid data or malformed JSON gets `400`; a route or an id that does not exist gets `404`. Errors always have the body `{ "error": "message" }` and change nothing. Bodies larger than 100 kB are rejected, and no file outside `webs/` is ever served (no path traversal).
6. **Visible on the page**: every task that adds a functionality makes it visible on the page, not only in the tests. After every change the page redraws itself with the data the server responded with, without reloading. If the server does not respond or returns an error, a visible message appears instead of a blank page.
7. **Language and formats**: the text the user sees is in Catalan. The states of a delivery are always shown with these words: **Lliurat**, **Tard**, **Pendent**. Dates are shown on the page as `DD/MM/YYYY` (for example `05/03/2026`), even though the JSON stores `YYYY-MM-DD`.
8. **Safe DOM insertion**: text that comes from data is inserted into the page with `textContent`, never with `innerHTML`.
9. **Logic and tests**: the app logic lives as pure functions in `webs/lliuraments.js` (an ES module used by both the page and the server), separated from the DOM code and from the server. The logic tests are in `tests/lliuraments.test.mjs` and the API tests in `tests/api.test.mjs` (they start `createServer` on port `0` with a temporary copy of the data, make requests with `fetch`, and close the server). No test modifies `data/lliuraments.json`.
10. **Design rules**: the page complies with the rules of the `project-design` skill. Load that skill and check every rule against the changed HTML and CSS.
11. **Simple, readable code**: the code is simple and readable, with no dead code and no `console.log` left behind.

## How to review

- Prefer small, concrete corrections: point out exactly what to change and where.
- Avoid asking for large refactorizations. If something works and only looks improvable, leave it alone unless it breaks one of the checks above.
- Run `npm test` (all tests, not only the new ones) and include its full output in the report. Never run `npm start`: it does not finish.
- Check the acceptance criteria against the actual behavior, not just the diff.
- A task is only "done" if every test passes. If any test fails, the task is not done.

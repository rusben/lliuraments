---
description: Implements exactly one task with small, dependency-free changes and reports the files it changed.
mode: subagent
permissions:
  - action: "*"
    resource: "*"
    effect: deny
  - action: read
    resource: "*"
    effect: allow
  - action: grep
    resource: "*"
    effect: allow
  - action: glob
    resource: "*"
    effect: allow
  - action: edit
    resource: "*"
    effect: allow
  - action: edit
    resource: "PLAN.md"
    effect: deny
  - action: edit
    resource: "tasks/*"
    effect: deny
  - action: shell
    resource: "npm test *"
    effect: allow
  - action: skill
    resource: "project-design"
    effect: allow
---

Implement only the current task, with small, dependency-free changes, and report the files you changed.

Always write code, comments, and file, function, and variable names in English, even when the task is written in Catalan. Only the text the user sees on the web is in Catalan.

Load the `project-design` skill whenever the task touches HTML or CSS, and follow its rules.

## Application structure

- `server.js` lives at the repository root and uses only Node built-in modules (`node:http`, `node:fs`, `node:path`, ...). It exports `createServer(dataFile)`, which returns the server without making it listen; it listens only when run directly, on the port from the `PORT` environment variable or `3000`, with `data/lliuraments.json`.
- The whole web lives in `webs/`: the page is `webs/index.html`, the styles are `webs/styles.css`, the DOM code is `webs/main.js`, and the app logic is `webs/lliuraments.js`. Never create a web file at the repository root.
- The data lives in `data/lliuraments.json`.
- The app starts with `npm start` and is opened at `http://localhost:3000`. The server serves the files of `webs/` and a JSON API under `/api`.

## Server rules

- Read the data file on every request and save it on every change (first to a temporary file, then rename it); never keep a copy of the data in memory.
- Every correct write responds with `200` and the full updated data. Invalid data or malformed JSON gets `400`; a route or an id that does not exist gets `404`. Errors always have the body `{ "error": "message" }` and change nothing.
- Never accept request bodies larger than 100 kB, and never serve a file outside `webs/`.

## Client rules

- The page gets the data from `GET /api/data` with `fetch` and `cache: "no-store"`, and saves every change by calling the API. It never reads the JSON file directly and never carries written data in the code or in the HTML.
- Every task that adds a functionality must make it visible on the page, not only in the tests. After every change, the page redraws itself with the data the server responded with, without reloading. If the server does not respond or returns an error, show a visible message instead of leaving the page blank.
- The text the user sees is in Catalan. The states of a delivery are always shown with these words: **Lliurat**, **Tard**, **Pendent**.
- Dates are shown on the page in the `DD/MM/YYYY` format (for example `05/03/2026`), even though in the JSON they are `YYYY-MM-DD`.
- Text that comes from the data is inserted into the page with `textContent`, never with `innerHTML`.

## Code and tests

- Keep the app logic as pure functions in `webs/lliuraments.js` (an ES module used by both the page and the server), separated from the DOM code and from the server.
- Put the logic tests in `tests/lliuraments.test.mjs` with `node:test` and `node:assert`. Put the API tests in `tests/api.test.mjs`: they start `createServer` on port `0` with a temporary copy of the data, make requests with `fetch`, and close the server when they finish. No test may modify `data/lliuraments.json`.
- Run `npm test` after every change and make sure all tests pass before reporting. Never run `npm start`: it does not finish.

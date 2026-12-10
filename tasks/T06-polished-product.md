# T06 · Polished product

Depends on: T04, T05

## Goal

The teacher sees per-student totals (delivered/late/pending) and per-deliverable delivery rate (%) and days remaining until the deadline, with a clean, mobile-friendly, accessible design (status distinguishable without relying on color, keyboard navigation, aria labels).

## Context

- This task builds on T01, T02, T03, T04 and T05: `server.js` already exports `createServer(dataFile)`, serves the files of `webs/` and the JSON API under `/api`, `GET /api/data` already returns the whole state, and all the student, deliverable and delivery endpoints already exist. `webs/lliuraments.js` already exports `cellStatus`, `formatDate`, `addStudent`, `updateStudent`, `deleteStudent`, `addPractice`, `updatePractice`, `deletePractice`, `markDelivery` and `undoDelivery`.
- The data lives in `data/lliuraments.json`: `practices` is a list of `{ id, title, dueDate }`, `students` is a list of `{ id, name, group }` and `deliveries` is a list of `{ studentId, practiceId, date }`. Cell status is derived, not stored: `date ≤ dueDate` → on time, `date > dueDate` → late, no delivery → pending.
- This task only adds derived totals, rates and polish to the page; it does not change the data model or the API.
- The page gets the data from `GET /api/data` with `fetch` and `cache: "no-store"`. Text that comes from the data is inserted into the page with `textContent`, never with `innerHTML`.
- The states of a delivery are always shown with these words: **Lliurat**, **Tard**, **Pendent**. Dates are shown on the page in the `DD/MM/YYYY` format.
- Load the `project-design` skill and follow its rules for the page.

## Do not

- Do not add or change any API endpoint: the API is already complete.
- Do not add or change any pure logic function other than the totals and rate functions of this task.
- Do not touch `data/lliuraments.json` or any file under `tests/` other than the two test files.
- Do not add dependencies: only Node built-in modules and no framework.
- Do not create any web file at the repository root.

## Acceptance criteria

1. **Server**: this task adds no new route. `GET /api/data` keeps responding `200` with the whole state `{ practices, students, deliveries }`, and every other `/api` route keeps responding as in the previous tasks.
2. **Logic**: `webs/lliuraments.js` exports `studentTotals(data, studentId)`, which takes the whole state `{ practices, students, deliveries }` and a student id, and returns `{ delivered, late, pending }`: the number of practices that student delivered on time, delivered late and has not delivered (the three numbers add up to the number of practices). It exports `practiceRate(data, practiceId)`, which returns the percentage of students who have delivered that practice (on time or late), as an integer from `0` to `100` rounded with `Math.round`, and `0` when there are no students. It exports `daysRemaining(dueDate, today)`, which takes two `YYYY-MM-DD` dates and returns the whole number of days from `today` to `dueDate` (`0` on the due date, negative when the due date is in the past). It exports `daysLabel(days)`, which takes the result of `daysRemaining` and returns the Catalan text for the header: `Queden N dies` when N > 1, `Queda 1 dia` when 1, `Acaba avui` when 0, `Va acabar fa 1 dia` when -1 and `Va acabar fa N dies` when N < -1. It never returns a negative number.
3. **Page**: `webs/index.html` shows, at the end of each student row, a cell with the text `Lliurats: X · Tard: Y · Pendents: Z`, where X, Y and Z are the per-student totals for that student across all deliverables. Each deliverable column header shows, in a line of small text below the title and the due date, the text `Lliurats: X% · <deadline>`, where X is the delivery rate and `<deadline>` is the text returned by `daysLabel` (for example `Lliurats: 80% · Va acabar fa 56 dies` or `Lliurats: 0% · Queden 2 dies`). The page follows every rule of the `project-design` skill (compact table from 700px, one card per student below 700px, no horizontal page scroll from 360px: below 700px, the content of a cell — badge, date and button — wraps inside the right half of its line and is never cut off), the status is distinguishable without relying on color (each cell has a letter/icon plus text), the keyboard navigation is logical, and every cell and control has a readable screen-reader label (`aria-label`).
4. **Tests**: `npm test` passes. `tests/lliuraments.test.mjs` tests `studentTotals` (the counts of delivered, late and pending across all practices), `practiceRate` (the percentage, `0` when there are no students) `daysRemaining` (a positive number before the deadline, `0` on the deadline, a negative number after it) and `daysLabel` (the five texts, never a negative number). `tests/api.test.mjs` keeps passing unchanged: `GET /api/data` responds `200` with `{ practices, students, deliveries }`. No test modifies `data/lliuraments.json`.

## Tests

- `tests/lliuraments.test.mjs` (unit, `node:test` + `node:assert`):
  - `studentTotals` returns the number of delivered, late and pending practices for a student, and they add up to the number of practices.
  - `practiceRate` returns the rounded percentage of students who have delivered the practice.
  - `practiceRate` returns `0` when there are no students.
  - `daysRemaining` returns a positive number when the due date is in the future.
  - `daysRemaining` returns `0` when the due date is today.
  - `daysRemaining` returns a negative number when the due date is in the past.
  - `daysLabel` shows the days left before the due date (`Queden 41 dies`, `Queda 1 dia`).
  - `daysLabel` shows `Acaba avui` when the due date is today.
  - `daysLabel` never shows a negative number when the due date is past (`Va acabar fa 1 dia`, `Va acabar fa 56 dies`).
- `tests/api.test.mjs` (integration, `createServer` on port `0` with a temporary copy of the data, `fetch`, close the server when done):
  - `GET /api/data` responds `200` with `{ practices, students, deliveries }` (unchanged from the previous tasks).
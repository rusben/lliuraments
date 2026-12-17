# Plan: Lliuraments — a single-user web app for tracking student deliverables

## Goal

A web app that lets a teacher keep track of their class's project deliverables. It shows a grid with one row per student and one column per deliverable; each cell shows whether the deliverable was **delivered on time**, **delivered late**, or is **pending**. The teacher marks a delivery by entering a date (once marked, the cell is locked and can only be undone via a button that asks for confirmation), and can add, edit, and delete students and deliverables. The table shows per-student totals (delivered / late / pending) and per-deliverable delivery rate (%) and days remaining until the deadline. No login, single user, runs locally on the teacher's machine.

## Folder structure

```
lliuraments/
├── server.js                  # HTTP server: serves webs/ + JSON API under /api (only Node built-in modules)
├── package.json               # "type": "module"; scripts: "test": "node --test", "start": "node server.js" (no dependencies)
├── webs/
│   ├── index.html             # Single page of the app
│   ├── styles.css             # Clean, mobile-friendly design
│   ├── main.js                # Client: fetch to /api and DOM rendering (no framework)
│   └── lliuraments.js         # Pure app logic (ESM), used by both the page and the server
├── data/
│   └── lliuraments.json       # Data file (created/updated by server.js)
└── tests/
    ├── lliuraments.test.mjs   # Unit tests for webs/lliuraments.js (node:test, node:assert)
    └── api.test.mjs           # API tests: createServer on port 0 with a temporary copy of the data
```

`webs/lliuraments.js` is imported both by `server.js` and by `webs/main.js` (relative path `../webs/lliuraments.js`), so the same logic is used in the browser and in Node tests without installing anything. No web file lives at the repository root.

## Data model

`data/lliuraments.json` holds three lists with integer ids and `YYYY-MM-DD` dates:

```json
{
  "practices": [{ "id": 1, "title": "PDF Export", "dueDate": "2026-10-15" }],
  "students":  [{ "id": 2, "name": "Ana Ferrer", "group": "2DAM" }],
  "deliveries": [{ "studentId": 2, "practiceId": 1, "date": "2026-10-20" }]
}
```

Invariants (enforced in `webs/lliuraments.js`):
- A delivery is uniquely identified by the pair `(studentId, practiceId)`; there can only be one per pair.
- Cell status is derived, not stored: `date ≤ dueDate` → **on time**, `date > dueDate` → **late**, no delivery → **pending**.
- A marked delivery is locked: the API rejects any change unless the delivery is deleted first (the UI's "undo" button does exactly that, after confirmation).
- Deleting a student or a deliverable also deletes their related deliveries (cascade).
- Ids are sequential integers (max + 1).

## API (all JSON under `/api`)

| Method & path | Purpose |
|---|---|
| `GET /api/data` | Returns the whole state `{ practices, students, deliveries }` |
| `POST /api/students` | Add a student `{ name, group }` → returns the created student |
| `PUT /api/students/:id` | Edit name/group |
| `DELETE /api/students/:id` | Delete a student and their deliveries |
| `POST /api/practices` | Add a deliverable `{ title, dueDate }` |
| `PUT /api/practices/:id` | Edit title/dueDate |
| `DELETE /api/practices/:id` | Delete a deliverable and its deliveries |
| `POST /api/deliveries` | Mark a delivery `{ studentId, practiceId, date }`; `409` if it already exists (lock) |
| `DELETE /api/deliveries/:studentId/:practiceId` | Undo a delivery (unlock) |

Errors: `404` for non-existent ids, `400` for invalid payloads (missing or malformed date, empty name), `409` for locked cells. Every successful write operation rewrites `data/lliuraments.json` atomically (write to a temporary file and rename) and the client reloads the state after each change.

## Testing strategy

**Automated tests** (`node --test`, no dependencies, run with `npm test`):
- `tests/lliuraments.test.mjs` (unit): on-time/late/pending status depending on the date relative to the deadline (including same-day and month/year boundaries); lock (reject marking an already-marked cell); cascade delete of deliveries when deleting a student or deliverable; per-student counters and per-deliverable percentages; sequential integer ids; add/update/delete of students and deliverables.
- `tests/api.test.mjs` (integration): start the server on an ephemeral port with a temporary data file and make real HTTP requests: correct status codes (`200/201/400/404/409`), persistence (data survives after a restart), and that `/api` never returns HTML and static files never escape from `webs/` (no path traversal).

**Manual testing** (checklist, not automatable):
- Visual design on mobile and desktop (table scrolls horizontally without breaking the layout).
- Accessibility: sufficient color contrast (status never conveyed by color alone — each cell has a letter/icon + text), logical keyboard navigation, readable screen-reader labels.
- The confirmation dialog when undoing a delivery, and the overall editing UX (forms, modals, toasts).

## The six features, in build order

1. **Server skeleton + read-only table**: the teacher can start the app with `npm start` and see, at `http://localhost:3000`, the student × deliverable table with the status of each cell (on time / late / pending) and the per-student and per-deliverable totals, loaded from `data/lliuraments.json` — without being able to edit anything.
2. **Manage students**: the teacher can add, rename, change the group of, and delete students (deleting also removes their deliveries), and the table updates immediately.
3. **Manage deliverables**: the teacher can add, edit (title and deadline date), and delete deliverables (deleting also removes their deliveries), and the table's columns update immediately.
4. **Mark a delivery**: the teacher can click on any pending cell, pick the delivery date, and the cell changes to on time or late depending on whether the date is on or before the deadline; once marked, the cell is locked and cannot be edited.
5. **Undo a delivery**: the teacher can click on a marked cell to undo the delivery via a button that asks for confirmation, which puts the cell back to pending and unlocks it.
6. **Polished product**: the teacher sees per-student totals (delivered/late/pending) and per-deliverable delivery rate (%) and days remaining until the deadline, with a clean, mobile-friendly, accessible design (status distinguishable without relying on color, keyboard navigation, aria labels).

---

Two notes before we start: (1) I have understood that the app does not *open* the browser automatically, it is *accessible* at `http://localhost:3000` (auto-opening would require depending on `child_process`, which I don't like if we can avoid it; say the word if you want it anyway). (2) I have kept `data/lliuraments.json` inside the repository as you indicated; if you prefer to keep the data out of git, we can add it to `.gitignore`.

## Tasks

1:[done] T01 · Server skeleton and read-only table · tasks/T01-server-skeleton-and-read-only-table.md
2:[done] T02 · Manage students · tasks/T02-manage-students.md
3:[done] T03 · Manage deliverables · tasks/T03-manage-deliverables.md
4:[done] T04 · Mark a delivery · tasks/T04-mark-a-delivery.md
5:[done] T05 · Undo a delivery · tasks/T05-undo-a-delivery.md
6:[done] T06 · Polished product · tasks/T06-polished-product.md
7:[done] T07 · Filter the student table by name · tasks/T07-filter-students-by-name.md

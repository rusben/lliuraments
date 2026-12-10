import test from "node:test";
import assert from "node:assert/strict";
import { cellStatus, formatDate } from "../webs/lliuraments.js";

const practice = { id: 1, title: "Calculadora RPN", dueDate: "2026-10-15" };

test('cellStatus returns "on time" when the delivery date is before the due date', () => {
  const delivery = { studentId: 1, practiceId: 1, date: "2026-10-13" };
  assert.equal(cellStatus(delivery, practice), "on time");
});

test('cellStatus returns "on time" when the delivery date equals the due date', () => {
  const delivery = { studentId: 1, practiceId: 1, date: "2026-10-15" };
  assert.equal(cellStatus(delivery, practice), "on time");
});

test('cellStatus returns "late" when the delivery date is after the due date', () => {
  const delivery = { studentId: 1, practiceId: 1, date: "2026-10-16" };
  assert.equal(cellStatus(delivery, practice), "late");
});

test('cellStatus returns "pending" when there is no delivery', () => {
  assert.equal(cellStatus(null, practice), "pending");
});

test("formatDate converts 2026-03-05 to 05/03/2026", () => {
  assert.equal(formatDate("2026-03-05"), "05/03/2026");
});
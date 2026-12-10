import test from "node:test";
import assert from "node:assert/strict";
import {
  cellStatus,
  formatDate,
  addStudent,
  updateStudent,
  deleteStudent,
} from "../webs/lliuraments.js";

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

const students = [
  { id: 1, name: "Laia Ferrer Puig", group: "2DAM" },
  { id: 2, name: "Marc Solé Rovira", group: "2DAM" },
];

test("addStudent creates a student with id = max existing id + 1", () => {
  const result = addStudent(students, "Núria Bosch Camps", "2DAM");
  assert.deepEqual(result.student, { id: 3, name: "Núria Bosch Camps", group: "2DAM" });
  assert.equal(result.students.length, 3);
  assert.deepEqual(result.students[2], result.student);
  assert.deepEqual(students[0], { id: 1, name: "Laia Ferrer Puig", group: "2DAM" });
});

test("addStudent uses id 1 when the list is empty", () => {
  const result = addStudent([], "Ana Ferrer", "2DAW");
  assert.deepEqual(result.student, { id: 1, name: "Ana Ferrer", group: "2DAW" });
  assert.deepEqual(result.students, [result.student]);
});

test("updateStudent changes the name and the group of the student with the given id", () => {
  const result = updateStudent(students, 2, "Marc Solé", "2DAW");
  assert.deepEqual(result.student, { id: 2, name: "Marc Solé", group: "2DAW" });
  assert.deepEqual(result.students, [
    { id: 1, name: "Laia Ferrer Puig", group: "2DAM" },
    { id: 2, name: "Marc Solé", group: "2DAW" },
  ]);
});

test("updateStudent returns null when the id does not exist", () => {
  assert.equal(updateStudent(students, 99, "Nou", "2DAM"), null);
});

test("deleteStudent removes the student and their deliveries", () => {
  const deliveries = [
    { studentId: 1, practiceId: 1, date: "2026-10-13" },
    { studentId: 2, practiceId: 1, date: "2026-10-21" },
    { studentId: 2, practiceId: 2, date: "2026-11-09" },
  ];
  const result = deleteStudent(students, deliveries, 2);
  assert.deepEqual(result.students, [
    { id: 1, name: "Laia Ferrer Puig", group: "2DAM" },
  ]);
  assert.deepEqual(result.deliveries, [
    { studentId: 1, practiceId: 1, date: "2026-10-13" },
  ]);
});

test("deleteStudent returns null when the id does not exist", () => {
  const deliveries = [{ studentId: 1, practiceId: 1, date: "2026-10-13" }];
  assert.equal(deleteStudent(students, deliveries, 99), null);
});
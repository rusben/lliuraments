import test from "node:test";
import assert from "node:assert/strict";
import {
  cellStatus,
  formatDate,
  filterStudents,
  addStudent,
  updateStudent,
  deleteStudent,
  addPractice,
  updatePractice,
  deletePractice,
  markDelivery,
  undoDelivery,
  isValidDueDate,
  isValidPracticeTitle,
  studentTotals,
  practiceRate,
  daysRemaining,
  daysLabel,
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

const practices = [
  { id: 1, title: "Calculadora RPN", dueDate: "2026-10-15" },
  { id: 2, title: "Conversor Markdown a PDF", dueDate: "2026-11-10" },
];

test("addPractice creates a practice with id = max existing id + 1", () => {
  const result = addPractice(practices, "Gestor de fitxers amb CLI", "2026-12-12");
  assert.deepEqual(result.practice, {
    id: 3,
    title: "Gestor de fitxers amb CLI",
    dueDate: "2026-12-12",
  });
  assert.equal(result.practices.length, 3);
  assert.deepEqual(result.practices[2], result.practice);
  assert.deepEqual(practices[0], { id: 1, title: "Calculadora RPN", dueDate: "2026-10-15" });
});

test("addPractice uses id 1 when the list is empty", () => {
  const result = addPractice([], "Pràctica Nova", "2027-01-31");
  assert.deepEqual(result.practice, { id: 1, title: "Pràctica Nova", dueDate: "2027-01-31" });
  assert.deepEqual(result.practices, [result.practice]);
});

test("updatePractice changes the title and the due date of the practice with the given id", () => {
  const result = updatePractice(practices, 2, "Conversor Markdown", "2026-11-20");
  assert.deepEqual(result.practice, {
    id: 2,
    title: "Conversor Markdown",
    dueDate: "2026-11-20",
  });
  assert.deepEqual(result.practices, [
    { id: 1, title: "Calculadora RPN", dueDate: "2026-10-15" },
    { id: 2, title: "Conversor Markdown", dueDate: "2026-11-20" },
  ]);
});

test("updatePractice returns null when the id does not exist", () => {
  assert.equal(updatePractice(practices, 99, "Nova", "2027-01-31"), null);
});

test("deletePractice removes the practice and its deliveries", () => {
  const deliveries = [
    { studentId: 1, practiceId: 1, date: "2026-10-13" },
    { studentId: 2, practiceId: 1, date: "2026-10-21" },
    { studentId: 2, practiceId: 2, date: "2026-11-09" },
  ];
  const result = deletePractice(practices, deliveries, 1);
  assert.deepEqual(result.practices, [
    { id: 2, title: "Conversor Markdown a PDF", dueDate: "2026-11-10" },
  ]);
  assert.deepEqual(result.deliveries, [
    { studentId: 2, practiceId: 2, date: "2026-11-09" },
  ]);
});

test("deletePractice returns null when the id does not exist", () => {
  const deliveries = [{ studentId: 1, practiceId: 1, date: "2026-10-13" }];
  assert.equal(deletePractice(practices, deliveries, 99), null);
});

const markedDeliveries = [
  { studentId: 1, practiceId: 1, date: "2026-10-13" },
  { studentId: 2, practiceId: 1, date: "2026-10-21" },
];

test("markDelivery adds the delivery to the list and returns it", () => {
  const result = markDelivery(markedDeliveries, 1, 2, "2026-11-12");
  assert.deepEqual(result.delivery, { studentId: 1, practiceId: 2, date: "2026-11-12" });
  assert.deepEqual(result.deliveries, [
    ...markedDeliveries,
    { studentId: 1, practiceId: 2, date: "2026-11-12" },
  ]);
  assert.equal(markedDeliveries.length, 2);
});

test("markDelivery returns null when the pair already exists", () => {
  assert.equal(markDelivery(markedDeliveries, 1, 1, "2026-10-20"), null);
  assert.equal(markedDeliveries.length, 2);
});

test("undoDelivery removes the delivery for the pair from the list", () => {
  const result = undoDelivery(markedDeliveries, 1, 1);
  assert.deepEqual(result.deliveries, [
    { studentId: 2, practiceId: 1, date: "2026-10-21" },
  ]);
  assert.equal(markedDeliveries.length, 2);
});

test("undoDelivery returns null when the delivery does not exist", () => {
  assert.equal(undoDelivery(markedDeliveries, 1, 2), null);
  assert.equal(undoDelivery(markedDeliveries, 99, 1), null);
  assert.equal(markedDeliveries.length, 2);
});

test("isValidDueDate accepts real YYYY-MM-DD dates", () => {
  assert.equal(isValidDueDate("2026-10-15"), true);
  assert.equal(isValidDueDate("2024-02-29"), true);
  assert.equal(isValidDueDate("2026-12-31"), true);
});

test("isValidDueDate rejects malformed or non-existent dates", () => {
  assert.equal(isValidDueDate("2026-2-3"), false);
  assert.equal(isValidDueDate("15/10/2026"), false);
  assert.equal(isValidDueDate("2026-13-01"), false);
  assert.equal(isValidDueDate("2026-02-30"), false);
  assert.equal(isValidDueDate("2023-02-29"), false);
  assert.equal(isValidDueDate("2026-00-10"), false);
  assert.equal(isValidDueDate("2026-10-00"), false);
  assert.equal(isValidDueDate(""), false);
  assert.equal(isValidDueDate(null), false);
  assert.equal(isValidDueDate(20261015), false);
});

test("isValidPracticeTitle accepts non-empty titles and rejects empty ones", () => {
  assert.equal(isValidPracticeTitle("Calculadora RPN"), true);
  assert.equal(isValidPracticeTitle("  "), false);
  assert.equal(isValidPracticeTitle(""), false);
  assert.equal(isValidPracticeTitle(null), false);
});

const totalsData = {
  practices: [
    { id: 1, title: "Calculadora RPN", dueDate: "2026-10-15" },
    { id: 2, title: "Conversor Markdown a PDF", dueDate: "2026-11-10" },
    { id: 3, title: "Gestor de fitxers amb CLI", dueDate: "2026-12-12" },
  ],
  students: [
    { id: 1, name: "Laia Ferrer Puig", group: "2DAM" },
    { id: 2, name: "Marc Solé Rovira", group: "2DAM" },
  ],
  deliveries: [
    { studentId: 1, practiceId: 1, date: "2026-10-13" },
    { studentId: 1, practiceId: 2, date: "2026-11-16" },
    { studentId: 2, practiceId: 1, date: "2026-10-21" },
    { studentId: 2, practiceId: 2, date: "2026-11-09" },
  ],
};

test("studentTotals counts delivered, late and pending practices for a student", () => {
  assert.deepEqual(studentTotals(totalsData, 1), {
    delivered: 1,
    late: 1,
    pending: 1,
  });
  assert.deepEqual(studentTotals(totalsData, 2), {
    delivered: 1,
    late: 1,
    pending: 1,
  });
});

test("studentTotals returns all pending when the student has no deliveries", () => {
  assert.deepEqual(studentTotals(totalsData, 99), {
    delivered: 0,
    late: 0,
    pending: 3,
  });
});

test("studentTotals counts add up to the number of practices", () => {
  for (const student of totalsData.students) {
    const totals = studentTotals(totalsData, student.id);
    assert.equal(
      totals.delivered + totals.late + totals.pending,
      totalsData.practices.length
    );
  }
});

test("studentTotals does not mutate the input data", () => {
  const snapshot = JSON.parse(JSON.stringify(totalsData));
  studentTotals(totalsData, 1);
  assert.deepEqual(totalsData, snapshot);
});

const rateData = {
  practices: [
    { id: 1, title: "Calculadora RPN", dueDate: "2026-10-15" },
    { id: 2, title: "Conversor Markdown a PDF", dueDate: "2026-11-10" },
  ],
  students: [
    { id: 1, name: "Laia Ferrer Puig", group: "2DAM" },
    { id: 2, name: "Marc Solé Rovira", group: "2DAM" },
    { id: 3, name: "Núria Bosch Camps", group: "2DAM" },
  ],
  deliveries: [
    { studentId: 1, practiceId: 1, date: "2026-10-13" },
    { studentId: 2, practiceId: 1, date: "2026-10-21" },
  ],
};

test("practiceRate returns the rounded percentage of students who delivered", () => {
  assert.equal(practiceRate(rateData, 1), 67);
  assert.equal(practiceRate(rateData, 2), 0);
});

test("practiceRate returns 100 when every student delivered", () => {
  const data = {
    ...rateData,
    deliveries: [
      ...rateData.deliveries,
      { studentId: 3, practiceId: 1, date: "2026-10-15" },
    ],
  };
  assert.equal(practiceRate(data, 1), 100);
});

test("practiceRate returns 0 when there are no students", () => {
  assert.equal(practiceRate({ ...rateData, students: [] }, 1), 0);
});

test("daysRemaining returns a positive number when the due date is in the future", () => {
  assert.equal(daysRemaining("2026-10-20", "2026-10-15"), 5);
});

test("daysRemaining returns 0 when the due date is today", () => {
  assert.equal(daysRemaining("2026-10-15", "2026-10-15"), 0);
});

test("daysRemaining returns a negative number when the due date is in the past", () => {
  assert.equal(daysRemaining("2026-10-10", "2026-10-15"), -5);
});

test("daysRemaining handles month and year boundaries", () => {
  assert.equal(daysRemaining("2027-01-01", "2026-12-31"), 1);
  assert.equal(daysRemaining("2026-03-01", "2026-02-28"), 1);
});

test("daysLabel shows the days left before the due date", () => {
  assert.equal(daysLabel(41), "Queden 41 dies");
  assert.equal(daysLabel(1), "Queda 1 dia");
});

test("daysLabel shows the due date is today", () => {
  assert.equal(daysLabel(0), "Acaba avui");
});

test("daysLabel never shows a negative number when the due date is past", () => {
  assert.equal(daysLabel(-1), "Va acabar fa 1 dia");
  assert.equal(daysLabel(-56), "Va acabar fa 56 dies");
});

const searchStudents = [
  { id: 1, name: "Laia Ferrer Puig", group: "2DAM" },
  { id: 2, name: "Anna Bosch", group: "2DAM" },
  { id: 3, name: "Joana Vidal", group: "2DAW" },
  { id: 4, name: "Marc García Solé", group: "2DAW" },
];

test("filterStudents returns only the students whose name contains the query (partial match)", () => {
  const result = filterStudents(searchStudents, "ferr");
  assert.deepEqual(result, [
    { id: 1, name: "Laia Ferrer Puig", group: "2DAM" },
  ]);
});

test("filterStudents ignores case", () => {
  const result = filterStudents(searchStudents, "ANNA");
  assert.deepEqual(result.map((student) => student.name), [
    "Anna Bosch",
  ]);
});

test("filterStudents ignores accents", () => {
  const result = filterStudents(searchStudents, "garcia");
  assert.deepEqual(result.map((student) => student.name), [
    "Marc García Solé",
  ]);
});

test("filterStudents returns all students when the query is empty or whitespace-only", () => {
  assert.deepEqual(filterStudents(searchStudents, ""), searchStudents);
  assert.deepEqual(filterStudents(searchStudents, "   "), searchStudents);
});

test("filterStudents returns an empty list when no student matches", () => {
  assert.deepEqual(filterStudents(searchStudents, "zzz"), []);
});

test("filterStudents does not mutate the input list", () => {
  const snapshot = JSON.parse(JSON.stringify(searchStudents));
  filterStudents(searchStudents, "ana");
  assert.deepEqual(searchStudents, snapshot);
});


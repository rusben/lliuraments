import test from "node:test";
import assert from "node:assert/strict";
import {
  getPending,
  addDelivery,
  removeDelivery,
  isValidDate,
} from "./server.js";

// Sample data, independent from data/lliuraments.json.
function sampleData() {
  return {
    practices: [
      { id: 1, title: "Calculadora RPN", dueDate: "2026-10-15" },
      { id: 2, title: "Conversor Markdown a PDF", dueDate: "2026-11-10" },
    ],
    students: [
      { id: 1, name: "Laia Ferrer Puig", group: "2DAM" },
      { id: 2, name: "Marc Solé Rovira", group: "2DAM" },
      { id: 3, name: "Ivan Roig Vidal", group: "2DAW" },
    ],
    deliveries: [
      { studentId: 1, practiceId: 1, date: "2026-10-13" },
      { studentId: 2, practiceId: 1, date: "2026-10-21" },
    ],
  };
}

test("getPending returns the practices not delivered by each student", () => {
  const pending = getPending(sampleData());
  assert.equal(pending.length, 3);
  assert.deepEqual(pending[0], {
    studentId: 1,
    name: "Laia Ferrer Puig",
    group: "2DAM",
    pending: [{ id: 2, title: "Conversor Markdown a PDF", dueDate: "2026-11-10" }],
  });
  assert.deepEqual(pending[1].pending.map((p) => p.id), [2]);
  assert.deepEqual(pending[2].pending.map((p) => p.id), [1, 2]);
});

test("getPending filters students by group", () => {
  const pending = getPending(sampleData(), "2DAW");
  assert.equal(pending.length, 1);
  assert.equal(pending[0].studentId, 3);
});

test("getPending with an unknown group returns an empty list", () => {
  assert.deepEqual(getPending(sampleData(), "9000"), []);
});

test("isValidDate accepts real YYYY-MM-DD dates", () => {
  assert.ok(isValidDate("2026-10-15"));
  assert.ok(isValidDate("2024-02-29")); // leap year
  assert.ok(isValidDate("2026-12-31"));
});

test("isValidDate rejects invalid dates and formats", () => {
  assert.ok(!isValidDate("2026-02-30")); // February never has 30 days
  assert.ok(!isValidDate("2025-02-29")); // not a leap year
  assert.ok(!isValidDate("2026-13-01")); // month out of range
  assert.ok(!isValidDate("2026-00-10")); // month out of range
  assert.ok(!isValidDate("2026-10-00")); // day out of range
  assert.ok(!isValidDate("2026-10-32")); // day out of range
  assert.ok(!isValidDate("26-10-15")); // wrong format
  assert.ok(!isValidDate("2026-1-5")); // not zero-padded
  assert.ok(!isValidDate("2026-10-15T00:00")); // extra content
  assert.ok(!isValidDate(""));
  assert.ok(!isValidDate(null));
});

test("addDelivery adds a valid delivery", () => {
  const data = sampleData();
  const delivery = addDelivery(data, 3, 2, "2026-11-20");
  assert.deepEqual(delivery, { studentId: 3, practiceId: 2, date: "2026-11-20" });
  assert.deepEqual(data.deliveries.at(-1), delivery);
});

test("addDelivery fails when the student does not exist", () => {
  const data = sampleData();
  assert.throws(
    () => addDelivery(data, 99, 1, "2026-11-20"),
    /Student with id 99 does not exist/
  );
  assert.equal(data.deliveries.length, 2); // nothing saved
});

test("addDelivery fails when the practice does not exist", () => {
  const data = sampleData();
  assert.throws(
    () => addDelivery(data, 1, 99, "2026-11-20"),
    /Practice with id 99 does not exist/
  );
  assert.equal(data.deliveries.length, 2);
});

test("addDelivery fails when the date is not a real YYYY-MM-DD date", () => {
  const data = sampleData();
  assert.throws(
    () => addDelivery(data, 1, 2, "2026-02-30"),
    /Invalid date "2026-02-30"/
  );
  assert.throws(
    () => addDelivery(data, 1, 2, "not-a-date"),
    /Invalid date "not-a-date"/
  );
  assert.equal(data.deliveries.length, 2);
});

test("addDelivery fails when the student already delivered the practice", () => {
  const data = sampleData();
  assert.throws(
    () => addDelivery(data, 1, 1, "2026-10-14"),
    /has already delivered practice Calculadora RPN/
  );
  assert.equal(data.deliveries.length, 2);
});

test("removeDelivery removes an existing delivery", () => {
  const data = sampleData();
  removeDelivery(data, 1, 1);
  assert.equal(data.deliveries.length, 1);
  assert.ok(
    !data.deliveries.some((d) => d.studentId === 1 && d.practiceId === 1)
  );
});

test("removeDelivery fails when the delivery does not exist", () => {
  const data = sampleData();
  assert.throws(
    () => removeDelivery(data, 3, 1),
    /Delivery of practice 1 by student 3 does not exist/
  );
  assert.equal(data.deliveries.length, 2); // nothing changed
});

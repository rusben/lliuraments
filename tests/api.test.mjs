import test from "node:test";
import assert from "node:assert/strict";
import { copyFile, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "../server.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_FILE = path.join(__dirname, "..", "data", "lliuraments.json");

async function startTestServer(t) {
  const dir = await mkdtemp(path.join(tmpdir(), "lliuraments-test-"));
  const dataFile = path.join(dir, "lliuraments.json");
  await copyFile(DATA_FILE, dataFile);

  const server = createServer(dataFile);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();

  t.after(async () => {
    await new Promise((resolve) => server.close(resolve));
    await rm(dir, { recursive: true, force: true });
  });

  return `http://127.0.0.1:${port}`;
}

test("GET /api/data responds 200 with { practices, students, deliveries }", async (t) => {
  const base = await startTestServer(t);
  const response = await fetch(`${base}/api/data`);
  assert.equal(response.status, 200);
  const data = await response.json();
  assert.ok(Array.isArray(data.practices));
  assert.ok(Array.isArray(data.students));
  assert.ok(Array.isArray(data.deliveries));
  assert.deepEqual(Object.keys(data).sort(), ["deliveries", "practices", "students"]);
});

test('an unknown /api route responds 404 with { "error": ... }', async (t) => {
  const base = await startTestServer(t);
  const response = await fetch(`${base}/api/unknown`);
  assert.equal(response.status, 404);
  const body = await response.json();
  assert.equal(typeof body.error, "string");
  assert.ok(body.error.length > 0);
});

test("a request for a file outside webs/ responds 404", async (t) => {
  const base = await startTestServer(t);
  const response = await fetch(`${base}/..%2fserver.js`);
  assert.equal(response.status, 404);
  const body = await response.json();
  assert.equal(typeof body.error, "string");
  assert.ok(body.error.length > 0);
});

async function getData(base) {
  const response = await fetch(`${base}/api/data`);
  assert.equal(response.status, 200);
  return response.json();
}

test("POST /api/students responds 201 with the created student and the full updated data", async (t) => {
  const base = await startTestServer(t);
  const before = await getData(base);
  const response = await fetch(`${base}/api/students`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: "Júlia Vidal", group: "2DAW" }),
  });
  assert.equal(response.status, 201);
  const body = await response.json();
  const expectedId = Math.max(...before.students.map((s) => s.id)) + 1;
  assert.deepEqual(body.student, { id: expectedId, name: "Júlia Vidal", group: "2DAW" });
  assert.deepEqual(body.students, [...before.students, body.student]);
  assert.deepEqual(body.practices, before.practices);
  assert.deepEqual(body.deliveries, before.deliveries);
});

test("POST /api/students with an empty name responds 400 and changes nothing", async (t) => {
  const base = await startTestServer(t);
  const before = await getData(base);
  const response = await fetch(`${base}/api/students`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: "   ", group: "2DAM" }),
  });
  assert.equal(response.status, 400);
  const body = await response.json();
  assert.equal(typeof body.error, "string");
  assert.ok(body.error.length > 0);
  assert.deepEqual(await getData(base), before);
});

test("POST /api/students with a missing name responds 400 and changes nothing", async (t) => {
  const base = await startTestServer(t);
  const before = await getData(base);
  const response = await fetch(`${base}/api/students`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ group: "2DAM" }),
  });
  assert.equal(response.status, 400);
  const body = await response.json();
  assert.equal(typeof body.error, "string");
  assert.ok(body.error.length > 0);
  assert.deepEqual(await getData(base), before);
});

test("PUT /api/students/:id responds 200 with the full updated data", async (t) => {
  const base = await startTestServer(t);
  const before = await getData(base);
  const id = before.students[0].id;
  const response = await fetch(`${base}/api/students/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: "Nom Nou", group: "2DAW" }),
  });
  assert.equal(response.status, 200);
  const body = await response.json();
  const expectedStudents = before.students.map((s) =>
    s.id === id ? { ...s, name: "Nom Nou", group: "2DAW" } : s
  );
  assert.deepEqual(body.students, expectedStudents);
  assert.deepEqual(body.practices, before.practices);
  assert.deepEqual(body.deliveries, before.deliveries);
});

test("PUT /api/students/:id with an empty name responds 400 and changes nothing", async (t) => {
  const base = await startTestServer(t);
  const before = await getData(base);
  const id = before.students[0].id;
  const response = await fetch(`${base}/api/students/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: "", group: "2DAW" }),
  });
  assert.equal(response.status, 400);
  const body = await response.json();
  assert.equal(typeof body.error, "string");
  assert.ok(body.error.length > 0);
  assert.deepEqual(await getData(base), before);
});

test("PUT /api/students/:id with a missing id responds 404 and changes nothing", async (t) => {
  const base = await startTestServer(t);
  const before = await getData(base);
  const missingId = Math.max(...before.students.map((s) => s.id)) + 100;
  const response = await fetch(`${base}/api/students/${missingId}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: "Nom Nou", group: "2DAW" }),
  });
  assert.equal(response.status, 404);
  const body = await response.json();
  assert.equal(typeof body.error, "string");
  assert.ok(body.error.length > 0);
  assert.deepEqual(await getData(base), before);
});

test("DELETE /api/students/:id responds 200 and removes the student and their deliveries", async (t) => {
  const base = await startTestServer(t);
  const before = await getData(base);
  const id = before.students[0].id;
  const response = await fetch(`${base}/api/students/${id}`, { method: "DELETE" });
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.deepEqual(
    body.students,
    before.students.filter((s) => s.id !== id)
  );
  assert.deepEqual(
    body.deliveries,
    before.deliveries.filter((d) => d.studentId !== id)
  );
  assert.deepEqual(body.practices, before.practices);
  assert.ok(!body.deliveries.some((d) => d.studentId === id));
});

test("DELETE /api/students/:id with a missing id responds 404 and changes nothing", async (t) => {
  const base = await startTestServer(t);
  const before = await getData(base);
  const missingId = Math.max(...before.students.map((s) => s.id)) + 100;
  const response = await fetch(`${base}/api/students/${missingId}`, { method: "DELETE" });
  assert.equal(response.status, 404);
  const body = await response.json();
  assert.equal(typeof body.error, "string");
  assert.ok(body.error.length > 0);
  assert.deepEqual(await getData(base), before);
});

test("a request body larger than 100 kB responds 400", async (t) => {
  const base = await startTestServer(t);
  const before = await getData(base);
  const response = await fetch(`${base}/api/students`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: "a".repeat(100 * 1024 + 1), group: "2DAM" }),
  });
  assert.equal(response.status, 400);
  const body = await response.json();
  assert.equal(typeof body.error, "string");
  assert.ok(body.error.length > 0);
  assert.deepEqual(await getData(base), before);
});

test("POST /api/practices responds 201 with the created practice and the full updated data", async (t) => {
  const base = await startTestServer(t);
  const before = await getData(base);
  const response = await fetch(`${base}/api/practices`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title: "API REST amb Express", dueDate: "2027-01-31" }),
  });
  assert.equal(response.status, 201);
  const body = await response.json();
  const expectedId = Math.max(...before.practices.map((p) => p.id)) + 1;
  assert.deepEqual(body.practice, {
    id: expectedId,
    title: "API REST amb Express",
    dueDate: "2027-01-31",
  });
  assert.deepEqual(body.practices, [...before.practices, body.practice]);
  assert.deepEqual(body.students, before.students);
  assert.deepEqual(body.deliveries, before.deliveries);
});

test("POST /api/practices with an empty title responds 400 and changes nothing", async (t) => {
  const base = await startTestServer(t);
  const before = await getData(base);
  const response = await fetch(`${base}/api/practices`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title: "   ", dueDate: "2027-01-31" }),
  });
  assert.equal(response.status, 400);
  const body = await response.json();
  assert.equal(typeof body.error, "string");
  assert.ok(body.error.length > 0);
  assert.deepEqual(await getData(base), before);
});

test("POST /api/practices with a missing title responds 400 and changes nothing", async (t) => {
  const base = await startTestServer(t);
  const before = await getData(base);
  const response = await fetch(`${base}/api/practices`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ dueDate: "2027-01-31" }),
  });
  assert.equal(response.status, 400);
  const body = await response.json();
  assert.equal(typeof body.error, "string");
  assert.ok(body.error.length > 0);
  assert.deepEqual(await getData(base), before);
});

test("POST /api/practices with a malformed dueDate responds 400 and changes nothing", async (t) => {
  const base = await startTestServer(t);
  const before = await getData(base);
  const response = await fetch(`${base}/api/practices`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title: "Pràctica Nova", dueDate: "31/01/2027" }),
  });
  assert.equal(response.status, 400);
  const body = await response.json();
  assert.equal(typeof body.error, "string");
  assert.ok(body.error.length > 0);
  assert.deepEqual(await getData(base), before);
});

test("POST /api/practices with a missing dueDate responds 400 and changes nothing", async (t) => {
  const base = await startTestServer(t);
  const before = await getData(base);
  const response = await fetch(`${base}/api/practices`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title: "Pràctica Nova" }),
  });
  assert.equal(response.status, 400);
  const body = await response.json();
  assert.equal(typeof body.error, "string");
  assert.ok(body.error.length > 0);
  assert.deepEqual(await getData(base), before);
});

test("PUT /api/practices/:id responds 200 with the full updated data", async (t) => {
  const base = await startTestServer(t);
  const before = await getData(base);
  const id = before.practices[0].id;
  const response = await fetch(`${base}/api/practices/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title: "Títol Nou", dueDate: "2027-02-28" }),
  });
  assert.equal(response.status, 200);
  const body = await response.json();
  const expectedPractices = before.practices.map((p) =>
    p.id === id ? { ...p, title: "Títol Nou", dueDate: "2027-02-28" } : p
  );
  assert.deepEqual(body.practices, expectedPractices);
  assert.deepEqual(body.students, before.students);
  assert.deepEqual(body.deliveries, before.deliveries);
});

test("PUT /api/practices/:id with an empty title responds 400 and changes nothing", async (t) => {
  const base = await startTestServer(t);
  const before = await getData(base);
  const id = before.practices[0].id;
  const response = await fetch(`${base}/api/practices/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title: "", dueDate: "2027-02-28" }),
  });
  assert.equal(response.status, 400);
  const body = await response.json();
  assert.equal(typeof body.error, "string");
  assert.ok(body.error.length > 0);
  assert.deepEqual(await getData(base), before);
});

test("PUT /api/practices/:id with a malformed dueDate responds 400 and changes nothing", async (t) => {
  const base = await startTestServer(t);
  const before = await getData(base);
  const id = before.practices[0].id;
  const response = await fetch(`${base}/api/practices/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title: "Títol Nou", dueDate: "2027-02-30" }),
  });
  assert.equal(response.status, 400);
  const body = await response.json();
  assert.equal(typeof body.error, "string");
  assert.ok(body.error.length > 0);
  assert.deepEqual(await getData(base), before);
});

test("PUT /api/practices/:id with a missing id responds 404 and changes nothing", async (t) => {
  const base = await startTestServer(t);
  const before = await getData(base);
  const missingId = Math.max(...before.practices.map((p) => p.id)) + 100;
  const response = await fetch(`${base}/api/practices/${missingId}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title: "Títol Nou", dueDate: "2027-02-28" }),
  });
  assert.equal(response.status, 404);
  const body = await response.json();
  assert.equal(typeof body.error, "string");
  assert.ok(body.error.length > 0);
  assert.deepEqual(await getData(base), before);
});

test("DELETE /api/practices/:id responds 200 and removes the practice and its deliveries", async (t) => {
  const base = await startTestServer(t);
  const before = await getData(base);
  const id = before.practices[0].id;
  const response = await fetch(`${base}/api/practices/${id}`, { method: "DELETE" });
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.deepEqual(
    body.practices,
    before.practices.filter((p) => p.id !== id)
  );
  assert.deepEqual(
    body.deliveries,
    before.deliveries.filter((d) => d.practiceId !== id)
  );
  assert.deepEqual(body.students, before.students);
  assert.ok(!body.deliveries.some((d) => d.practiceId === id));
});

test("DELETE /api/practices/:id with a missing id responds 404 and changes nothing", async (t) => {
  const base = await startTestServer(t);
  const before = await getData(base);
  const missingId = Math.max(...before.practices.map((p) => p.id)) + 100;
  const response = await fetch(`${base}/api/practices/${missingId}`, { method: "DELETE" });
  assert.equal(response.status, 404);
  const body = await response.json();
  assert.equal(typeof body.error, "string");
  assert.ok(body.error.length > 0);
  assert.deepEqual(await getData(base), before);
});

test("POST /api/deliveries responds 201 with the created delivery and the full updated data", async (t) => {
  const base = await startTestServer(t);
  const before = await getData(base);
  const studentId = before.students[3].id;
  const practiceId = before.practices[1].id;
  const response = await fetch(`${base}/api/deliveries`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ studentId, practiceId, date: "2026-11-12" }),
  });
  assert.equal(response.status, 201);
  const body = await response.json();
  assert.deepEqual(body.delivery, { studentId, practiceId, date: "2026-11-12" });
  assert.deepEqual(body.deliveries, [...before.deliveries, body.delivery]);
  assert.deepEqual(body.students, before.students);
  assert.deepEqual(body.practices, before.practices);
});

test("POST /api/deliveries with a malformed date responds 400 and changes nothing", async (t) => {
  const base = await startTestServer(t);
  const before = await getData(base);
  const response = await fetch(`${base}/api/deliveries`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      studentId: before.students[3].id,
      practiceId: before.practices[1].id,
      date: "12/11/2026",
    }),
  });
  assert.equal(response.status, 400);
  const body = await response.json();
  assert.equal(typeof body.error, "string");
  assert.ok(body.error.length > 0);
  assert.deepEqual(await getData(base), before);
});

test("POST /api/deliveries with a missing date responds 400 and changes nothing", async (t) => {
  const base = await startTestServer(t);
  const before = await getData(base);
  const response = await fetch(`${base}/api/deliveries`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      studentId: before.students[3].id,
      practiceId: before.practices[1].id,
    }),
  });
  assert.equal(response.status, 400);
  const body = await response.json();
  assert.equal(typeof body.error, "string");
  assert.ok(body.error.length > 0);
  assert.deepEqual(await getData(base), before);
});

test("POST /api/deliveries with a missing studentId responds 400 and changes nothing", async (t) => {
  const base = await startTestServer(t);
  const before = await getData(base);
  const response = await fetch(`${base}/api/deliveries`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ practiceId: before.practices[1].id, date: "2026-11-12" }),
  });
  assert.equal(response.status, 400);
  const body = await response.json();
  assert.equal(typeof body.error, "string");
  assert.ok(body.error.length > 0);
  assert.deepEqual(await getData(base), before);
});

test("POST /api/deliveries with a non-integer practiceId responds 400 and changes nothing", async (t) => {
  const base = await startTestServer(t);
  const before = await getData(base);
  const response = await fetch(`${base}/api/deliveries`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      studentId: before.students[3].id,
      practiceId: "2",
      date: "2026-11-12",
    }),
  });
  assert.equal(response.status, 400);
  const body = await response.json();
  assert.equal(typeof body.error, "string");
  assert.ok(body.error.length > 0);
  assert.deepEqual(await getData(base), before);
});

test("POST /api/deliveries with a missing student responds 404 and changes nothing", async (t) => {
  const base = await startTestServer(t);
  const before = await getData(base);
  const missingStudentId = Math.max(...before.students.map((s) => s.id)) + 100;
  const response = await fetch(`${base}/api/deliveries`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      studentId: missingStudentId,
      practiceId: before.practices[1].id,
      date: "2026-11-12",
    }),
  });
  assert.equal(response.status, 404);
  const body = await response.json();
  assert.equal(typeof body.error, "string");
  assert.ok(body.error.length > 0);
  assert.deepEqual(await getData(base), before);
});

test("POST /api/deliveries with a missing practice responds 404 and changes nothing", async (t) => {
  const base = await startTestServer(t);
  const before = await getData(base);
  const missingPracticeId = Math.max(...before.practices.map((p) => p.id)) + 100;
  const response = await fetch(`${base}/api/deliveries`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      studentId: before.students[3].id,
      practiceId: missingPracticeId,
      date: "2026-11-12",
    }),
  });
  assert.equal(response.status, 404);
  const body = await response.json();
  assert.equal(typeof body.error, "string");
  assert.ok(body.error.length > 0);
  assert.deepEqual(await getData(base), before);
});

test("POST /api/deliveries for a pair that already exists responds 409 and changes nothing", async (t) => {
  const base = await startTestServer(t);
  const before = await getData(base);
  const existing = before.deliveries[0];
  const response = await fetch(`${base}/api/deliveries`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      studentId: existing.studentId,
      practiceId: existing.practiceId,
      date: "2026-11-12",
    }),
  });
  assert.equal(response.status, 409);
  const body = await response.json();
  assert.equal(typeof body.error, "string");
  assert.ok(body.error.length > 0);
  assert.deepEqual(await getData(base), before);
});

test("DELETE /api/deliveries/:studentId/:practiceId responds 200 and removes the delivery", async (t) => {
  const base = await startTestServer(t);
  const before = await getData(base);
  const existing = before.deliveries[0];
  const response = await fetch(
    `${base}/api/deliveries/${existing.studentId}/${existing.practiceId}`,
    { method: "DELETE" }
  );
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.deepEqual(
    body.deliveries,
    before.deliveries.filter(
      (d) =>
        !(d.studentId === existing.studentId && d.practiceId === existing.practiceId)
    )
  );
  assert.deepEqual(body.students, before.students);
  assert.deepEqual(body.practices, before.practices);
  assert.ok(
    !body.deliveries.some(
      (d) =>
        d.studentId === existing.studentId && d.practiceId === existing.practiceId
    )
  );
});

test("DELETE /api/deliveries/:studentId/:practiceId for a delivery that does not exist responds 404 and changes nothing", async (t) => {
  const base = await startTestServer(t);
  const before = await getData(base);
  const missing = before.students
    .flatMap((student) =>
      before.practices.map((practice) => ({
        studentId: student.id,
        practiceId: practice.id,
      }))
    )
    .find(
      (pair) =>
        !before.deliveries.some(
          (d) => d.studentId === pair.studentId && d.practiceId === pair.practiceId
        )
    );
  assert.ok(missing, "the test data must have at least one pair without a delivery");
  const response = await fetch(
    `${base}/api/deliveries/${missing.studentId}/${missing.practiceId}`,
    { method: "DELETE" }
  );
  assert.equal(response.status, 404);
  const body = await response.json();
  assert.equal(typeof body.error, "string");
  assert.ok(body.error.length > 0);
  assert.deepEqual(await getData(base), before);
});

test("DELETE /api/deliveries with invalid ids responds 404 and changes nothing", async (t) => {
  const base = await startTestServer(t);
  const before = await getData(base);
  const response = await fetch(
    `${base}/api/deliveries/abc/${before.practices[0].id}`,
    { method: "DELETE" }
  );
  assert.equal(response.status, 404);
  const body = await response.json();
  assert.equal(typeof body.error, "string");
  assert.ok(body.error.length > 0);
  assert.deepEqual(await getData(base), before);
});
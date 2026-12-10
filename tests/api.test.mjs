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
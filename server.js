import { createServer as createHttpServer } from "node:http";
import { readFile, writeFile, rename } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  addStudent,
  updateStudent,
  deleteStudent,
  isValidStudentName,
  addPractice,
  updatePractice,
  deletePractice,
  isValidPracticeTitle,
  isValidDueDate,
  markDelivery,
  undoDelivery,
} from "./webs/lliuraments.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WEB_DIR = path.join(__dirname, "webs");
const DEFAULT_DATA_FILE = path.join(__dirname, "data", "lliuraments.json");
const MAX_BODY_BYTES = 100 * 1024;

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
};

function sendJson(res, status, body) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(body));
}

/**
 * Reads the request body as JSON, rejecting bodies larger than 100 kB.
 * @param {import("node:http").IncomingMessage} req
 * @returns {Promise<unknown>} the parsed JSON body
 */
function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    let settled = false;

    const finish = (fn, value) => {
      if (settled) return;
      settled = true;
      fn(value);
    };

    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        // Reject immediately and stop storing chunks; the rest of the body
        // is drained so the 400 response can still be sent.
        finish(reject, new Error("Body too large"));
      } else {
        chunks.push(chunk);
      }
    });
    req.on("end", () => {
      try {
        finish(resolve, JSON.parse(Buffer.concat(chunks).toString("utf8")));
      } catch {
        finish(reject, new Error("Malformed JSON"));
      }
    });
    req.on("error", () => finish(reject, new Error("Request error")));
  });
}

/**
 * Reads the data file and returns the parsed state.
 * @param {string} dataFile
 */
async function readData(dataFile) {
  const content = await readFile(dataFile, "utf8");
  return JSON.parse(content);
}

/**
 * Saves the data atomically: writes a temporary file first, then renames it.
 * @param {string} dataFile
 * @param {{ practices: unknown[], students: unknown[], deliveries: unknown[] }} data
 */
async function saveData(dataFile, data) {
  const tempFile = `${dataFile}.${process.pid}.tmp`;
  await writeFile(tempFile, JSON.stringify(data, null, 2) + "\n", "utf8");
  await rename(tempFile, dataFile);
}

/**
 * Parses an id from a route segment; returns null when it is not a positive integer.
 * @param {string} value
 * @returns {number | null}
 */
function parseId(value) {
  if (!/^\d+$/.test(value)) return null;
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

export function createServer(dataFile = DEFAULT_DATA_FILE) {
  return createHttpServer(async (req, res) => {
    try {
      const url = new URL(req.url, "http://localhost");
      const pathname = decodeURIComponent(url.pathname);

      // JSON API under /api
      if (pathname === "/api" || pathname.startsWith("/api/")) {
        if (pathname === "/api/data" && req.method === "GET") {
          try {
            sendJson(res, 200, await readData(dataFile));
          } catch {
            sendJson(res, 500, { error: "No s'ha pogut llegir el fitxer de dades." });
          }
          return;
        }

        if (pathname === "/api/students" && req.method === "POST") {
          let body;
          try {
            body = await readJsonBody(req);
          } catch {
            sendJson(res, 400, { error: "Cos de la petició no vàlid." });
            return;
          }
          const name = body !== null && typeof body === "object" ? body.name : undefined;
          const group = body !== null && typeof body === "object" ? body.group : undefined;
          if (!isValidStudentName(name)) {
            sendJson(res, 400, { error: "El nom de l'estudiant és obligatori." });
            return;
          }
          try {
            const data = await readData(dataFile);
            const result = addStudent(data.students, name, group);
            const updated = {
              practices: data.practices,
              students: result.students,
              deliveries: data.deliveries,
            };
            await saveData(dataFile, updated);
            sendJson(res, 201, { student: result.student, ...updated });
          } catch {
            sendJson(res, 500, { error: "No s'han pogut desar les dades." });
          }
          return;
        }

        const studentMatch = pathname.match(/^\/api\/students\/([^/]+)$/);
        if (studentMatch) {
          const id = parseId(studentMatch[1]);

          if (req.method === "PUT") {
            if (id === null) {
              sendJson(res, 404, { error: "Estudiant no trobat." });
              return;
            }
            let body;
            try {
              body = await readJsonBody(req);
            } catch {
              sendJson(res, 400, { error: "Cos de la petició no vàlid." });
              return;
            }
            const name = body !== null && typeof body === "object" ? body.name : undefined;
            const group = body !== null && typeof body === "object" ? body.group : undefined;
            if (!isValidStudentName(name)) {
              sendJson(res, 400, { error: "El nom de l'estudiant és obligatori." });
              return;
            }
            try {
              const data = await readData(dataFile);
              const result = updateStudent(data.students, id, name, group);
              if (!result) {
                sendJson(res, 404, { error: "Estudiant no trobat." });
                return;
              }
              const updated = {
                practices: data.practices,
                students: result.students,
                deliveries: data.deliveries,
              };
              await saveData(dataFile, updated);
              sendJson(res, 200, updated);
            } catch {
              sendJson(res, 500, { error: "No s'han pogut desar les dades." });
            }
            return;
          }

          if (req.method === "DELETE") {
            if (id === null) {
              sendJson(res, 404, { error: "Estudiant no trobat." });
              return;
            }
            try {
              const data = await readData(dataFile);
              const result = deleteStudent(data.students, data.deliveries, id);
              if (!result) {
                sendJson(res, 404, { error: "Estudiant no trobat." });
                return;
              }
              const updated = {
                practices: data.practices,
                students: result.students,
                deliveries: result.deliveries,
              };
              await saveData(dataFile, updated);
              sendJson(res, 200, updated);
            } catch {
              sendJson(res, 500, { error: "No s'han pogut desar les dades." });
            }
            return;
          }
        }

        if (pathname === "/api/practices" && req.method === "POST") {
          let body;
          try {
            body = await readJsonBody(req);
          } catch {
            sendJson(res, 400, { error: "Cos de la petició no vàlid." });
            return;
          }
          const title = body !== null && typeof body === "object" ? body.title : undefined;
          const dueDate = body !== null && typeof body === "object" ? body.dueDate : undefined;
          if (!isValidPracticeTitle(title)) {
            sendJson(res, 400, { error: "El títol de la pràctica és obligatori." });
            return;
          }
          if (!isValidDueDate(dueDate)) {
            sendJson(res, 400, { error: "La data límit no és vàlida." });
            return;
          }
          try {
            const data = await readData(dataFile);
            const result = addPractice(data.practices, title, dueDate);
            const updated = {
              practices: result.practices,
              students: data.students,
              deliveries: data.deliveries,
            };
            await saveData(dataFile, updated);
            sendJson(res, 201, { practice: result.practice, ...updated });
          } catch {
            sendJson(res, 500, { error: "No s'han pogut desar les dades." });
          }
          return;
        }

        const practiceMatch = pathname.match(/^\/api\/practices\/([^/]+)$/);
        if (practiceMatch) {
          const id = parseId(practiceMatch[1]);

          if (req.method === "PUT") {
            if (id === null) {
              sendJson(res, 404, { error: "Pràctica no trobada." });
              return;
            }
            let body;
            try {
              body = await readJsonBody(req);
            } catch {
              sendJson(res, 400, { error: "Cos de la petició no vàlid." });
              return;
            }
            const title = body !== null && typeof body === "object" ? body.title : undefined;
            const dueDate = body !== null && typeof body === "object" ? body.dueDate : undefined;
            if (!isValidPracticeTitle(title)) {
              sendJson(res, 400, { error: "El títol de la pràctica és obligatori." });
              return;
            }
            if (!isValidDueDate(dueDate)) {
              sendJson(res, 400, { error: "La data límit no és vàlida." });
              return;
            }
            try {
              const data = await readData(dataFile);
              const result = updatePractice(data.practices, id, title, dueDate);
              if (!result) {
                sendJson(res, 404, { error: "Pràctica no trobada." });
                return;
              }
              const updated = {
                practices: result.practices,
                students: data.students,
                deliveries: data.deliveries,
              };
              await saveData(dataFile, updated);
              sendJson(res, 200, updated);
            } catch {
              sendJson(res, 500, { error: "No s'han pogut desar les dades." });
            }
            return;
          }

          if (req.method === "DELETE") {
            if (id === null) {
              sendJson(res, 404, { error: "Pràctica no trobada." });
              return;
            }
            try {
              const data = await readData(dataFile);
              const result = deletePractice(data.practices, data.deliveries, id);
              if (!result) {
                sendJson(res, 404, { error: "Pràctica no trobada." });
                return;
              }
              const updated = {
                practices: result.practices,
                students: data.students,
                deliveries: result.deliveries,
              };
              await saveData(dataFile, updated);
              sendJson(res, 200, updated);
            } catch {
              sendJson(res, 500, { error: "No s'han pogut desar les dades." });
            }
            return;
          }
        }

        if (pathname === "/api/deliveries" && req.method === "POST") {
          let body;
          try {
            body = await readJsonBody(req);
          } catch {
            sendJson(res, 400, { error: "Cos de la petició no vàlid." });
            return;
          }
          const studentId =
            body !== null && typeof body === "object" ? body.studentId : undefined;
          const practiceId =
            body !== null && typeof body === "object" ? body.practiceId : undefined;
          const date = body !== null && typeof body === "object" ? body.date : undefined;
          if (
            !Number.isInteger(studentId) ||
            studentId <= 0 ||
            !Number.isInteger(practiceId) ||
            practiceId <= 0
          ) {
            sendJson(res, 400, { error: "L'estudiant i la pràctica són obligatoris." });
            return;
          }
          if (!isValidDueDate(date)) {
            sendJson(res, 400, { error: "La data del lliurament no és vàlida." });
            return;
          }
          try {
            const data = await readData(dataFile);
            const studentExists = data.students.some((s) => s.id === studentId);
            const practiceExists = data.practices.some((p) => p.id === practiceId);
            if (!studentExists || !practiceExists) {
              sendJson(res, 404, { error: "Estudiant o pràctica no trobats." });
              return;
            }
            const result = markDelivery(data.deliveries, studentId, practiceId, date);
            if (!result) {
              sendJson(res, 409, { error: "Aquest lliurament ja existeix." });
              return;
            }
            const updated = {
              practices: data.practices,
              students: data.students,
              deliveries: result.deliveries,
            };
            await saveData(dataFile, updated);
            sendJson(res, 201, { delivery: result.delivery, ...updated });
          } catch {
            sendJson(res, 500, { error: "No s'han pogut desar les dades." });
          }
          return;
        }

        const deliveryMatch = pathname.match(/^\/api\/deliveries\/([^/]+)\/([^/]+)$/);
        if (deliveryMatch) {
          const studentId = parseId(deliveryMatch[1]);
          const practiceId = parseId(deliveryMatch[2]);

          if (req.method === "DELETE") {
            if (studentId === null || practiceId === null) {
              sendJson(res, 404, { error: "Lliurament no trobat." });
              return;
            }
            try {
              const data = await readData(dataFile);
              const result = undoDelivery(data.deliveries, studentId, practiceId);
              if (!result) {
                sendJson(res, 404, { error: "Lliurament no trobat." });
                return;
              }
              const updated = {
                practices: data.practices,
                students: data.students,
                deliveries: result.deliveries,
              };
              await saveData(dataFile, updated);
              sendJson(res, 200, updated);
            } catch {
              sendJson(res, 500, { error: "No s'han pogut desar les dades." });
            }
            return;
          }
        }

        sendJson(res, 404, { error: "Ruta d'API no trobada." });
        return;
      }

      // Static files from webs/
      if (req.method !== "GET" && req.method !== "HEAD") {
        sendJson(res, 404, { error: "Mètode no permès." });
        return;
      }

      const relativePath = pathname === "/" ? "index.html" : pathname.slice(1);
      const filePath = path.resolve(WEB_DIR, relativePath);
      if (filePath !== WEB_DIR && !filePath.startsWith(WEB_DIR + path.sep)) {
        sendJson(res, 404, { error: "Fitxer no trobat." });
        return;
      }

      try {
        const content = await readFile(filePath);
        const contentType = MIME_TYPES[path.extname(filePath).toLowerCase()] ?? "application/octet-stream";
        res.writeHead(200, { "Content-Type": contentType });
        res.end(content);
      } catch {
        sendJson(res, 404, { error: "Fitxer no trobat." });
      }
    } catch {
      sendJson(res, 404, { error: "Fitxer no trobat." });
    }
  });
}

// Listen only when run directly
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT) || 3000;
  createServer().listen(port, () => {
    console.log(`Lliuraments server at http://localhost:${port}`);
  });
}
import { createServer as createHttpServer } from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WEB_DIR = path.join(__dirname, "webs");
const DEFAULT_DATA_FILE = path.join(__dirname, "data", "lliuraments.json");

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

export function createServer(dataFile = DEFAULT_DATA_FILE) {
  return createHttpServer(async (req, res) => {
    try {
      const url = new URL(req.url, "http://localhost");
      const pathname = decodeURIComponent(url.pathname);

      // JSON API under /api
      if (pathname === "/api" || pathname.startsWith("/api/")) {
        if (pathname === "/api/data" && req.method === "GET") {
          try {
            const content = await readFile(dataFile, "utf8");
            sendJson(res, 200, JSON.parse(content));
          } catch {
            sendJson(res, 500, { error: "No s'ha pogut llegir el fitxer de dades." });
          }
          return;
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
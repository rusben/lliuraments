import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

// Data file path resolved from this file's location, not the current
// working directory: OpenCode starts the MCP server from another folder.
const DATA_FILE = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../../data/lliuraments.json"
);

// ---------------------------------------------------------------------------
// Pure logic (exported for tests; they receive the data as a parameter)
// ---------------------------------------------------------------------------

/**
 * Returns, for each student (or only those of the given group), the
 * practices they have not delivered yet.
 */
export function getPending(data, group) {
  const delivered = new Set(
    data.deliveries.map((d) => `${d.studentId}:${d.practiceId}`)
  );
  const students = group
    ? data.students.filter((s) => s.group === group)
    : data.students;
  return students.map((student) => ({
    studentId: student.id,
    name: student.name,
    group: student.group,
    pending: data.practices
      .filter((p) => !delivered.has(`${student.id}:${p.id}`))
      .map((p) => ({ id: p.id, title: p.title, dueDate: p.dueDate })),
  }));
}

/** Checks that a string is a real date in YYYY-MM-DD format. */
export function isValidDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const [year, month, day] = value.split("-").map(Number);
  if (month < 1 || month > 12 || day < 1) return false;
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return day <= daysInMonth;
}

/**
 * Adds a delivery to the data (mutates it) after validating everything.
 * Throws a descriptive Error without modifying the data on any failure.
 */
export function addDelivery(data, studentId, practiceId, date) {
  const student = data.students.find((s) => s.id === studentId);
  if (!student) {
    throw new Error(`Student with id ${studentId} does not exist.`);
  }
  const practice = data.practices.find((p) => p.id === practiceId);
  if (!practice) {
    throw new Error(`Practice with id ${practiceId} does not exist.`);
  }
  if (!isValidDate(date)) {
    throw new Error(
      `Invalid date "${date}": it must be a real date in YYYY-MM-DD format.`
    );
  }
  const already = data.deliveries.some(
    (d) => d.studentId === studentId && d.practiceId === practiceId
  );
  if (already) {
    throw new Error(
      `Student ${student.name} (id ${studentId}) has already delivered practice ${practice.title} (id ${practiceId}).`
    );
  }
  const delivery = { studentId, practiceId, date };
  data.deliveries.push(delivery);
  return delivery;
}

/**
 * Removes a delivery from the data (mutates it).
 * Throws a descriptive Error if the delivery does not exist.
 */
export function removeDelivery(data, studentId, practiceId) {
  const index = data.deliveries.findIndex(
    (d) => d.studentId === studentId && d.practiceId === practiceId
  );
  if (index === -1) {
    throw new Error(
      `Delivery of practice ${practiceId} by student ${studentId} does not exist.`
    );
  }
  data.deliveries.splice(index, 1);
}

// ---------------------------------------------------------------------------
// File access
// ---------------------------------------------------------------------------

async function loadData() {
  const raw = await readFile(DATA_FILE, "utf8");
  return JSON.parse(raw);
}

async function saveData(data) {
  await writeFile(DATA_FILE, JSON.stringify(data, null, 2) + "\n", "utf8");
}

// ---------------------------------------------------------------------------
// MCP server
// ---------------------------------------------------------------------------

function toolResult(value) {
  return { content: [{ type: "text", text: JSON.stringify(value, null, 2) }] };
}

function toolError(error) {
  return {
    content: [{ type: "text", text: error.message }],
    isError: true,
  };
}

const server = new McpServer({
  name: "deliveries",
  version: "1.0.0",
});

server.registerTool(
  "list_pending",
  {
    title: "List pending deliveries",
    description:
      "For each student (or only those of the given group), lists the practices they have not delivered yet.",
    inputSchema: {
      group: z
        .string()
        .optional()
        .describe("Filter students by group, e.g. \"2DAM\"."),
    },
  },
  async ({ group }) => {
    try {
      const data = await loadData();
      return toolResult(getPending(data, group));
    } catch (error) {
      return toolError(error);
    }
  }
);

server.registerTool(
  "add_delivery",
  {
    title: "Add a delivery",
    description:
      "Records a delivery of a practice by a student and saves the data file. Fails with a clear error if the student or practice does not exist, the date is not a real YYYY-MM-DD date, or the student already delivered that practice.",
    inputSchema: {
      studentId: z.number().int().describe("Id of the student."),
      practiceId: z.number().int().describe("Id of the practice."),
      date: z
        .string()
        .describe("Delivery date in YYYY-MM-DD format."),
    },
  },
  async ({ studentId, practiceId, date }) => {
    try {
      const data = await loadData();
      const delivery = addDelivery(data, studentId, practiceId, date);
      await saveData(data);
      return toolResult(delivery);
    } catch (error) {
      return toolError(error);
    }
  }
);

server.registerTool(
  "remove_delivery",
  {
    title: "Remove a delivery",
    description:
      "Removes a delivery of a practice by a student and saves the data file. Fails with a clear error if the delivery does not exist.",
    inputSchema: {
      studentId: z.number().int().describe("Id of the student."),
      practiceId: z.number().int().describe("Id of the practice."),
    },
  },
  async ({ studentId, practiceId }) => {
    try {
      const data = await loadData();
      removeDelivery(data, studentId, practiceId);
      await saveData(data);
      return toolResult({ removed: { studentId, practiceId } });
    } catch (error) {
      return toolError(error);
    }
  }
);

// Only start the server when this file is run directly, so tests can
// import the pure functions without launching the stdio server.
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

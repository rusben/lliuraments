import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

// Resolve the data file relative to this module, not the current working
// directory, so the tools work no matter where they are launched from.
const currentDir = dirname(fileURLToPath(import.meta.url));
const dataPath = join(currentDir, "..", "..", "data", "lliuraments.json");

/**
 * Reads and parses the data file. Called on every tool invocation so the
 * tools always see the latest data. Never writes to the file.
 * @returns {{ practices: unknown[], students: unknown[], deliveries: unknown[] }}
 */
function readData() {
  const content = readFileSync(dataPath, "utf8");
  return JSON.parse(content);
}

/**
 * Normalizes a name for comparison: trims it, removes accents and applies
 * lowercase, so "julia" matches "Júlia".
 * @param {string} value
 * @returns {string}
 */
function normalizeName(value) {
  return value.trim().normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}

/**
 * Returns true when the value is a plain object usable as an argument bag.
 * @param {unknown} value
 * @returns {boolean}
 */
function isArgumentsObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

/**
 * Finds a student by first name, ignoring case and accents. Only the first
 * name of the student is considered ("julia" finds "Júlia Ferrer").
 * @param {{ name: string }} args
 * @returns {object} the student, or { error } when invalid or not found
 */
export function get_student_by_name(args) {
  try {
    if (!isArgumentsObject(args)) {
      return { error: "arguments must be an object" };
    }
    const { name } = args;
    if (typeof name !== "string" || name.trim() === "") {
      return { error: "name must be a non-empty string" };
    }
    const data = readData();
    const wanted = normalizeName(name);
    const student = data.students.find(
      (candidate) => normalizeName(candidate.name).split(/\s+/)[0] === wanted
    );
    if (!student) {
      return { error: "student not found" };
    }
    return student;
  } catch (error) {
    return { error: error.message };
  }
}

/**
 * Returns the delivery totals of a student across all practices: how many
 * were delivered on time (date on or before the due date), how many were
 * delivered late (date after the due date), and how many are pending.
 * @param {{ studentId: number }} args
 * @returns {object} { studentId, delivered, late, pending }, or { error }
 */
export function get_student_summary(args) {
  try {
    if (!isArgumentsObject(args)) {
      return { error: "arguments must be an object" };
    }
    const { studentId } = args;
    if (!Number.isInteger(studentId)) {
      return { error: "studentId must be an integer" };
    }
    const data = readData();
    const student = data.students.find((candidate) => candidate.id === studentId);
    if (!student) {
      return { error: "student not found" };
    }
    let delivered = 0;
    let late = 0;
    let pending = 0;
    for (const practice of data.practices) {
      const delivery = data.deliveries.find(
        (candidate) =>
          candidate.studentId === studentId && candidate.practiceId === practice.id
      );
      if (!delivery) {
        pending += 1;
      } else if (delivery.date <= practice.dueDate) {
        delivered += 1;
      } else {
        late += 1;
      }
    }
    return { studentId, delivered, late, pending };
  } catch (error) {
    return { error: error.message };
  }
}

/**
 * Returns the practices a student has not delivered yet, with their id,
 * title and due date.
 * @param {{ studentId: number }} args
 * @returns {object} { studentId, practices }, or { error }
 */
export function get_pending_practices(args) {
  try {
    if (!isArgumentsObject(args)) {
      return { error: "arguments must be an object" };
    }
    const { studentId } = args;
    if (!Number.isInteger(studentId)) {
      return { error: "studentId must be an integer" };
    }
    const data = readData();
    const student = data.students.find((candidate) => candidate.id === studentId);
    if (!student) {
      return { error: "student not found" };
    }
    const practices = data.practices
      .filter(
        (practice) =>
          !data.deliveries.some(
            (delivery) =>
              delivery.studentId === studentId &&
              delivery.practiceId === practice.id
          )
      )
      .map((practice) => ({
        id: practice.id,
        title: practice.title,
        dueDate: practice.dueDate,
      }));
    return { studentId, practices };
  } catch (error) {
    return { error: error.message };
  }
}

/** Maps each tool name to its function. */
export const TOOLS = {
  get_student_by_name,
  get_student_summary,
  get_pending_practices,
};

/** Tool definitions in the OpenAI function-calling format. */
export const TOOL_DEFINITIONS = [
  {
    type: "function",
    function: {
      name: "get_student_by_name",
      description:
        "Finds a student by their first name, ignoring case and accents. Use this first to look up a student and obtain their studentId, which is required by the other tools.",
      parameters: {
        type: "object",
        additionalProperties: false,
        properties: {
          name: {
            type: "string",
            description: "The student's first name.",
          },
        },
        required: ["name"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_student_summary",
      description:
        "Returns a student's delivery totals across all practices: how many were delivered on time, how many were delivered late, and how many are pending. Use this when asked for a student's overall progress or summary. The studentId is obtained with get_student_by_name.",
      parameters: {
        type: "object",
        additionalProperties: false,
        properties: {
          studentId: {
            type: "integer",
            description:
              "The id of the student, obtained with get_student_by_name.",
          },
        },
        required: ["studentId"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_pending_practices",
      description:
        "Returns the practices a student has not delivered yet, with their id, title and due date. Use this when asked which practices a student still has to hand in. The studentId is obtained with get_student_by_name.",
      parameters: {
        type: "object",
        additionalProperties: false,
        properties: {
          studentId: {
            type: "integer",
            description:
              "The id of the student, obtained with get_student_by_name.",
          },
        },
        required: ["studentId"],
      },
    },
  },
];

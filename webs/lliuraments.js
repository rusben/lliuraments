// Pure app logic, shared by the page and the server.

/**
 * Returns the status of a cell in the delivery table.
 * @param {{ studentId: number, practiceId: number, date: string } | null} delivery
 * @param {{ id: number, title: string, dueDate: string }} practice
 * @returns {"on time" | "late" | "pending"}
 */
export function cellStatus(delivery, practice) {
  if (!delivery) return "pending";
  return delivery.date <= practice.dueDate ? "on time" : "late";
}

/**
 * Converts a YYYY-MM-DD string to DD/MM/YYYY.
 * @param {string} isoDate
 * @returns {string}
 */
export function formatDate(isoDate) {
  const [year, month, day] = isoDate.split("-");
  return `${day}/${month}/${year}`;
}

/**
 * Returns true when a student name is valid: a non-empty string after trimming.
 * @param {unknown} name
 * @returns {boolean}
 */
export function isValidStudentName(name) {
  return typeof name === "string" && name.trim().length > 0;
}

/**
 * Adds a student with a new sequential id (max existing id + 1, or 1 when empty).
 * @param {{ id: number, name: string, group: string }[]} students
 * @param {string} name
 * @param {string} group
 * @returns {{ students: { id: number, name: string, group: string }[], student: { id: number, name: string, group: string } }}
 */
export function addStudent(students, name, group) {
  const id = students.reduce((max, student) => Math.max(max, student.id), 0) + 1;
  const student = { id, name, group };
  return { students: [...students, student], student };
}

/**
 * Updates the name and group of the student with the given id.
 * @param {{ id: number, name: string, group: string }[]} students
 * @param {number} id
 * @param {string} name
 * @param {string} group
 * @returns {{ students: { id: number, name: string, group: string }[], student: { id: number, name: string, group: string } } | null}
 *   The updated list and student, or null when the id does not exist.
 */
export function updateStudent(students, id, name, group) {
  const index = students.findIndex((student) => student.id === id);
  if (index === -1) return null;
  const student = { ...students[index], id, name, group };
  const updated = students.map((current, i) => (i === index ? student : current));
  return { students: updated, student };
}

/**
 * Removes a student and their deliveries (cascade).
 * @param {{ id: number, name: string, group: string }[]} students
 * @param {{ studentId: number, practiceId: number, date: string }[]} deliveries
 * @param {number} id
 * @returns {{ students: { id: number, name: string, group: string }[], deliveries: { studentId: number, practiceId: number, date: string }[] } | null}
 *   The lists without the student and their deliveries, or null when the id does not exist.
 */
export function deleteStudent(students, deliveries, id) {
  const exists = students.some((student) => student.id === id);
  if (!exists) return null;
  return {
    students: students.filter((student) => student.id !== id),
    deliveries: deliveries.filter((delivery) => delivery.studentId !== id),
  };
}
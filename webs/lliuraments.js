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
 * Returns a new list with only the students whose name contains the query as
 * a partial match, ignoring case and accents (for example «ana» matches
 * «Anna» and «Joana», «garcia» matches «García»). An empty or whitespace-only
 * query returns all students. Does not mutate the input list.
 * @param {{ id: number, name: string, group: string }[]} students
 * @param {string} query
 * @returns {{ id: number, name: string, group: string }[]}
 */
export function filterStudents(students, query) {
  const normalizedQuery = String(query ?? "")
    .trim()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
  if (normalizedQuery === "") return [...students];
  return students.filter((student) =>
    String(student.name ?? "")
      .normalize("NFD")
      .replace(/\p{Diacritic}/gu, "")
      .toLowerCase()
      .includes(normalizedQuery)
  );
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
 * Returns true when a practice title is valid: a non-empty string after trimming.
 * @param {unknown} title
 * @returns {boolean}
 */
export function isValidPracticeTitle(title) {
  return typeof title === "string" && title.trim().length > 0;
}

/**
 * Returns true when a due date is a real calendar date in YYYY-MM-DD format.
 * @param {unknown} dueDate
 * @returns {boolean}
 */
export function isValidDueDate(dueDate) {
  if (typeof dueDate !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) return false;
  const [year, month, day] = dueDate.split("-").map(Number);
  if (month < 1 || month > 12 || day < 1) return false;
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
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

/**
 * Adds a practice with a new sequential id (max existing id + 1, or 1 when empty).
 * @param {{ id: number, title: string, dueDate: string }[]} practices
 * @param {string} title
 * @param {string} dueDate
 * @returns {{ practices: { id: number, title: string, dueDate: string }[], practice: { id: number, title: string, dueDate: string } }}
 */
export function addPractice(practices, title, dueDate) {
  const id = practices.reduce((max, practice) => Math.max(max, practice.id), 0) + 1;
  const practice = { id, title, dueDate };
  return { practices: [...practices, practice], practice };
}

/**
 * Updates the title and due date of the practice with the given id.
 * @param {{ id: number, title: string, dueDate: string }[]} practices
 * @param {number} id
 * @param {string} title
 * @param {string} dueDate
 * @returns {{ practices: { id: number, title: string, dueDate: string }[], practice: { id: number, title: string, dueDate: string } } | null}
 *   The updated list and practice, or null when the id does not exist.
 */
export function updatePractice(practices, id, title, dueDate) {
  const index = practices.findIndex((practice) => practice.id === id);
  if (index === -1) return null;
  const practice = { ...practices[index], id, title, dueDate };
  const updated = practices.map((current, i) => (i === index ? practice : current));
  return { practices: updated, practice };
}

/**
 * Removes a practice and its deliveries (cascade).
 * @param {{ id: number, title: string, dueDate: string }[]} practices
 * @param {{ studentId: number, practiceId: number, date: string }[]} deliveries
 * @param {number} id
 * @returns {{ practices: { id: number, title: string, dueDate: string }[], deliveries: { studentId: number, practiceId: number, date: string }[] } | null}
 *   The lists without the practice and its deliveries, or null when the id does not exist.
 */
export function deletePractice(practices, deliveries, id) {
  const exists = practices.some((practice) => practice.id === id);
  if (!exists) return null;
  return {
    practices: practices.filter((practice) => practice.id !== id),
    deliveries: deliveries.filter((delivery) => delivery.practiceId !== id),
  };
}

/**
 * Marks a delivery for the (studentId, practiceId) pair. A pair can only
 * have one delivery: when it already exists, the cell is locked.
 * @param {{ studentId: number, practiceId: number, date: string }[]} deliveries
 * @param {number} studentId
 * @param {number} practiceId
 * @param {string} date
 * @returns {{ deliveries: { studentId: number, practiceId: number, date: string }[], delivery: { studentId: number, practiceId: number, date: string } } | null}
 *   The new list and the created delivery, or null when the pair already exists.
 */
export function markDelivery(deliveries, studentId, practiceId, date) {
  const exists = deliveries.some(
    (delivery) =>
      delivery.studentId === studentId && delivery.practiceId === practiceId
  );
  if (exists) return null;
  const delivery = { studentId, practiceId, date };
  return { deliveries: [...deliveries, delivery], delivery };
}

/**
 * Removes the delivery for the (studentId, practiceId) pair, putting the
 * cell back to pending. Does not mutate the input list.
 * @param {{ studentId: number, practiceId: number, date: string }[]} deliveries
 * @param {number} studentId
 * @param {number} practiceId
 * @returns {{ deliveries: { studentId: number, practiceId: number, date: string }[] } | null}
 *   The list without the delivery, or null when the delivery does not exist.
 */
export function undoDelivery(deliveries, studentId, practiceId) {
  const exists = deliveries.some(
    (delivery) =>
      delivery.studentId === studentId && delivery.practiceId === practiceId
  );
  if (!exists) return null;
  return {
    deliveries: deliveries.filter(
      (delivery) =>
        delivery.studentId !== studentId || delivery.practiceId !== practiceId
    ),
  };
}

/**
 * Returns the totals of a student across all practices: how many were
 * delivered on time, how many were delivered late, and how many are pending.
 * The three numbers add up to the number of practices. Does not mutate the
 * input.
 * @param {{ practices: { id: number, title: string, dueDate: string }[], students: { id: number, name: string, group: string }[], deliveries: { studentId: number, practiceId: number, date: string }[] }} data
 * @param {number} studentId
 * @returns {{ delivered: number, late: number, pending: number }}
 */
export function studentTotals(data, studentId) {
  const { practices, deliveries } = data;
  let delivered = 0;
  let late = 0;
  let pending = 0;
  for (const practice of practices) {
    const delivery =
      deliveries.find(
        (d) => d.studentId === studentId && d.practiceId === practice.id
      ) ?? null;
    const status = cellStatus(delivery, practice);
    if (status === "on time") delivered += 1;
    else if (status === "late") late += 1;
    else pending += 1;
  }
  return { delivered, late, pending };
}

/**
 * Returns the percentage of students who have delivered a practice (on time
 * or late), as an integer from 0 to 100 rounded with Math.round. Returns 0
 * when there are no students.
 * @param {{ practices: { id: number, title: string, dueDate: string }[], students: { id: number, name: string, group: string }[], deliveries: { studentId: number, practiceId: number, date: string }[] }} data
 * @param {number} practiceId
 * @returns {number}
 */
export function practiceRate(data, practiceId) {
  const { students, deliveries } = data;
  if (students.length === 0) return 0;
  const deliveredCount = students.filter((student) =>
    deliveries.some(
      (d) => d.studentId === student.id && d.practiceId === practiceId
    )
  ).length;
  return Math.round((deliveredCount / students.length) * 100);
}

/**
 * Returns the whole number of days from today to the due date: 0 on the due
 * date, positive when the due date is in the future, negative when it is in
 * the past. Both dates are parsed as UTC to avoid timezone issues.
 * @param {string} dueDate a YYYY-MM-DD date
 * @param {string} today a YYYY-MM-DD date
 * @returns {number}
 */
export function daysRemaining(dueDate, today) {
  const due = new Date(`${dueDate}T00:00:00Z`);
  const start = new Date(`${today}T00:00:00Z`);
  return Math.round((due.getTime() - start.getTime()) / 86400000);
}

/**
 * Returns the Catalan text shown for the days left until a due date.
 * Past due dates say how long ago they expired instead of a negative number.
 * @param {number} days the result of daysRemaining
 * @returns {string}
 */
export function daysLabel(days) {
  if (days > 1) return `Queden ${days} dies`;
  if (days === 1) return "Queda 1 dia";
  if (days === 0) return "Acaba avui";
  if (days === -1) return "Va acabar fa 1 dia";
  return `Va acabar fa ${-days} dies`;
}

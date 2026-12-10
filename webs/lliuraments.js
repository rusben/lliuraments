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
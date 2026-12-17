import {
  cellStatus,
  formatDate,
  filterStudents,
  studentTotals,
  practiceRate,
  daysRemaining,
  daysLabel,
} from "./lliuraments.js";

const STATUS_LABELS = {
  "on time": "Lliurat",
  "late": "Tard",
  "pending": "Pendent",
};

const STATUS_ICONS = {
  "on time": "✓",
  "late": "✗",
  "pending": "○",
};

const SAVE_ERROR_MESSAGE = "No s'han pogut desar les dades.";

const statusMessage = document.getElementById("status-message");
const tableContainer = document.getElementById("table-container");
const studentSearchInput = document.getElementById("student-search");
const studentForm = document.getElementById("student-form");
const studentNameInput = document.getElementById("student-name");
const studentGroupInput = document.getElementById("student-group");
const practiceForm = document.getElementById("practice-form");
const practiceTitleInput = document.getElementById("practice-title");
const practiceDueDateInput = document.getElementById("practice-due-date");

let currentData = null;

function showMessage(text) {
  statusMessage.textContent = text;
  statusMessage.hidden = false;
  tableContainer.hidden = true;
  tableContainer.replaceChildren();
}

function buildCell(delivery, practice, student) {
  const status = cellStatus(delivery, practice);
  const td = document.createElement("td");
  td.dataset.label = practice.title;

  const badge = document.createElement("span");
  badge.className = `badge badge-${status}`;
  const icon = document.createElement("span");
  icon.className = "badge-icon";
  icon.setAttribute("aria-hidden", "true");
  icon.textContent = STATUS_ICONS[status];
  badge.appendChild(icon);
  badge.appendChild(document.createTextNode(STATUS_LABELS[status]));
  td.appendChild(badge);

  if (delivery) {
    const date = document.createElement("span");
    date.className = "cell-date";
    date.textContent = formatDate(delivery.date);
    td.appendChild(date);

    const undoButton = document.createElement("button");
    undoButton.type = "button";
    undoButton.className = "undo-button";
    undoButton.textContent = "Desfer";
    undoButton.setAttribute(
      "aria-label",
      `Desfer el lliurament de ${student.name} a ${practice.title}`
    );
    undoButton.addEventListener("click", () => removeDelivery(student, practice));
    td.appendChild(undoButton);
  } else {
    const markButton = document.createElement("button");
    markButton.type = "button";
    markButton.className = "mark-button";
    markButton.textContent = "Marcar";
    markButton.setAttribute(
      "aria-label",
      `Marcar el lliurament de ${student.name} a ${practice.title}`
    );
    markButton.addEventListener("click", () => startMarking(td, student, practice));
    td.appendChild(markButton);
  }

  const parts = [STATUS_LABELS[status]];
  if (delivery) parts.push(formatDate(delivery.date));
  td.setAttribute(
    "aria-label",
    `${student.name}, ${practice.title}: ${parts.join(", ")}`
  );
  return td;
}

/**
 * Replaces a pending cell with an inline form to mark the delivery date.
 * @param {HTMLTableCellElement} td
 * @param {{ id: number, name: string, group: string }} student
 * @param {{ id: number, title: string, dueDate: string }} practice
 */
function startMarking(td, student, practice) {
  td.replaceChildren();

  const form = document.createElement("form");
  form.className = "mark-form";

  const dateLabel = document.createElement("label");
  dateLabel.className = "visually-hidden";
  dateLabel.textContent = "Data";
  const dateInput = document.createElement("input");
  dateInput.type = "date";
  dateInput.required = true;
  dateLabel.htmlFor = dateInput.id = `mark-date-${student.id}-${practice.id}`;

  const saveButton = document.createElement("button");
  saveButton.type = "submit";
  saveButton.className = "button";
  saveButton.textContent = "Desa";

  const cancelButton = document.createElement("button");
  cancelButton.type = "button";
  cancelButton.className = "button button-secondary";
  cancelButton.textContent = "Cancel·la";
  cancelButton.addEventListener("click", () => {
    if (currentData) render(currentData);
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const ok = await sendRequest("POST", "/api/deliveries", {
      studentId: student.id,
      practiceId: practice.id,
      date: dateInput.value,
    });
    if (!ok) showMessage(SAVE_ERROR_MESSAGE);
  });

  form.appendChild(dateLabel);
  form.appendChild(dateInput);
  form.appendChild(saveButton);
  form.appendChild(cancelButton);
  td.appendChild(form);
  dateInput.focus();
}

/**
 * Asks for confirmation and undoes the delivery for the (student, practice)
 * pair, putting the cell back to pending.
 * @param {{ id: number, name: string, group: string }} student
 * @param {{ id: number, title: string, dueDate: string }} practice
 */
async function removeDelivery(student, practice) {
  const confirmed = window.confirm("Segur que vols desfer el lliurament?");
  if (!confirmed) return;
  const ok = await sendRequest(
    "DELETE",
    `/api/deliveries/${student.id}/${practice.id}`,
    null
  );
  if (!ok) showMessage(SAVE_ERROR_MESSAGE);
}

function buildStudentRow(student, data) {
  const { practices, deliveries } = data;
  const row = document.createElement("tr");

  const rowHeader = document.createElement("th");
  rowHeader.scope = "row";

  const nameCell = document.createElement("span");
  nameCell.className = "student-name";
  nameCell.textContent = student.name;
  rowHeader.appendChild(nameCell);

  const actions = document.createElement("span");
  actions.className = "row-actions";

  const editButton = document.createElement("button");
  editButton.type = "button";
  editButton.className = "action-button";
  editButton.textContent = "Edita";
  editButton.setAttribute("aria-label", `Edita ${student.name}`);
  editButton.addEventListener("click", () => startEditing(rowHeader, student));

  const deleteButton = document.createElement("button");
  deleteButton.type = "button";
  deleteButton.className = "action-button action-button-danger";
  deleteButton.textContent = "Esborra";
  deleteButton.setAttribute("aria-label", `Esborra ${student.name}`);
  deleteButton.addEventListener("click", () => removeStudent(student));

  actions.appendChild(editButton);
  actions.appendChild(deleteButton);
  rowHeader.appendChild(actions);
  row.appendChild(rowHeader);

  for (const practice of practices) {
    const delivery =
      deliveries.find(
        (d) => d.studentId === student.id && d.practiceId === practice.id
      ) ?? null;
    row.appendChild(buildCell(delivery, practice, student));
  }

  const totals = studentTotals(data, student.id);
  const totalsCell = document.createElement("td");
  totalsCell.className = "totals-cell";
  totalsCell.dataset.label = "Resum";
  totalsCell.textContent = `Lliurats: ${totals.delivered} · Tard: ${totals.late} · Pendents: ${totals.pending}`;
  totalsCell.setAttribute(
    "aria-label",
    `Resum de ${student.name}: ${totals.delivered} lliurats a temps, ${totals.late} tardis i ${totals.pending} pendents`
  );
  row.appendChild(totalsCell);

  return row;
}

function buildPracticeHeader(practice, data) {
  const th = document.createElement("th");
  th.scope = "col";

  const title = document.createElement("span");
  title.className = "practice-title";
  title.textContent = practice.title;
  th.appendChild(title);

  const meta = document.createElement("span");
  meta.className = "practice-meta";

  const dueDate = document.createElement("span");
  dueDate.className = "practice-due-date";
  dueDate.textContent = formatDate(practice.dueDate);
  meta.appendChild(dueDate);

  const actions = document.createElement("span");
  actions.className = "practice-actions";

  const editButton = document.createElement("button");
  editButton.type = "button";
  editButton.className = "action-button";
  editButton.textContent = "Edita";
  editButton.setAttribute("aria-label", `Edita ${practice.title}`);
  editButton.addEventListener("click", () => startEditingPractice(th, practice));

  const deleteButton = document.createElement("button");
  deleteButton.type = "button";
  deleteButton.className = "action-button action-button-danger";
  deleteButton.textContent = "Esborra";
  deleteButton.setAttribute("aria-label", `Esborra ${practice.title}`);
  deleteButton.addEventListener("click", () => removePractice(practice));

  actions.appendChild(editButton);
  actions.appendChild(deleteButton);
  meta.appendChild(actions);
  th.appendChild(meta);

  const rate = practiceRate(data, practice.id);
  const days = daysRemaining(practice.dueDate, todayIso());
  const stats = document.createElement("span");
  stats.className = "practice-stats";
  const deadline = daysLabel(days);
  stats.textContent = `Lliurats: ${rate}% · ${deadline}`;
  stats.setAttribute(
    "aria-label",
    `${practice.title}: ${rate}% de lliuraments, ${deadline.toLowerCase()}`
  );
  th.appendChild(stats);

  return th;
}

/**
 * Returns today's date as a YYYY-MM-DD string in the local timezone.
 * @returns {string}
 */
function todayIso() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function renderTable(data) {
  const { practices } = data;
  const students = filterStudents(data.students, studentSearchInput.value);

  if (students.length === 0) {
    showMessage("No s'ha trobat cap estudiant amb aquest nom.");
    return;
  }

  const table = document.createElement("table");
  table.className = "delivery-table";

  const thead = document.createElement("thead");
  const headRow = document.createElement("tr");
  const corner = document.createElement("th");
  corner.scope = "col";
  corner.textContent = "Estudiant";
  corner.setAttribute("aria-label", "Estudiant");
  headRow.appendChild(corner);
  for (const practice of practices) {
    headRow.appendChild(buildPracticeHeader(practice, data));
  }
  thead.appendChild(headRow);
  table.appendChild(thead);

  const tbody = document.createElement("tbody");
  for (const student of students) {
    tbody.appendChild(buildStudentRow(student, data));
  }
  table.appendChild(tbody);

  tableContainer.replaceChildren(table);
  statusMessage.hidden = true;
  tableContainer.hidden = false;
}

function render(data) {
  currentData = data;
  if (data.students.length === 0) {
    showMessage("No hi ha cap estudiant. Afegiu-ne un amb el formulari «Afegir alumne».");
    return;
  }
  renderTable(data);
}

/**
 * Sends a write request to the API and redraws the page with the data
 * the server responded with. Returns true on success.
 * @param {string} method
 * @param {string} path
 * @param {object | null} body
 */
async function sendRequest(method, path, body) {
  try {
    const response = await fetch(path, {
      method,
      cache: "no-store",
      headers: body !== null ? { "Content-Type": "application/json" } : undefined,
      body: body !== null ? JSON.stringify(body) : undefined,
    });
    if (!response.ok) return false;
    const data = await response.json();
    render(data);
    return true;
  } catch {
    return false;
  }
}

function startEditing(rowHeader, student) {
  rowHeader.replaceChildren();

  const form = document.createElement("form");
  form.className = "edit-form";

  const nameLabel = document.createElement("label");
  nameLabel.className = "visually-hidden";
  nameLabel.textContent = "Nom";
  const nameInput = document.createElement("input");
  nameInput.type = "text";
  nameInput.value = student.name;
  nameInput.required = true;
  nameLabel.htmlFor = nameInput.id = `edit-name-${student.id}`;

  const groupLabel = document.createElement("label");
  groupLabel.className = "visually-hidden";
  groupLabel.textContent = "Grup";
  const groupInput = document.createElement("input");
  groupInput.type = "text";
  groupInput.value = student.group;
  groupLabel.htmlFor = groupInput.id = `edit-group-${student.id}`;

  const saveButton = document.createElement("button");
  saveButton.type = "submit";
  saveButton.className = "button";
  saveButton.textContent = "Desa";

  const cancelButton = document.createElement("button");
  cancelButton.type = "button";
  cancelButton.className = "button button-secondary";
  cancelButton.textContent = "Cancel·la";
  cancelButton.addEventListener("click", () => {
    if (currentData) render(currentData);
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const ok = await sendRequest(
      "PUT",
      `/api/students/${student.id}`,
      { name: nameInput.value, group: groupInput.value }
    );
    if (!ok) showMessage(SAVE_ERROR_MESSAGE);
  });

  form.appendChild(nameLabel);
  form.appendChild(nameInput);
  form.appendChild(groupLabel);
  form.appendChild(groupInput);
  form.appendChild(saveButton);
  form.appendChild(cancelButton);
  rowHeader.appendChild(form);
  nameInput.focus();
}

async function removeStudent(student) {
  const confirmed = window.confirm(
    `Esborrar ${student.name} i totes les seves lliuraments?`
  );
  if (!confirmed) return;
  const ok = await sendRequest("DELETE", `/api/students/${student.id}`, null);
  if (!ok) showMessage(SAVE_ERROR_MESSAGE);
}

function startEditingPractice(th, practice) {
  th.replaceChildren();

  const form = document.createElement("form");
  form.className = "edit-form edit-form-practice";

  const titleLabel = document.createElement("label");
  titleLabel.className = "visually-hidden";
  titleLabel.textContent = "Títol";
  const titleInput = document.createElement("input");
  titleInput.type = "text";
  titleInput.value = practice.title;
  titleInput.required = true;
  titleLabel.htmlFor = titleInput.id = `edit-practice-title-${practice.id}`;

  const dueDateLabel = document.createElement("label");
  dueDateLabel.className = "visually-hidden";
  dueDateLabel.textContent = "Data límit";
  const dueDateInput = document.createElement("input");
  dueDateInput.type = "date";
  dueDateInput.value = practice.dueDate;
  dueDateInput.required = true;
  dueDateLabel.htmlFor = dueDateInput.id = `edit-practice-due-date-${practice.id}`;

  const saveButton = document.createElement("button");
  saveButton.type = "submit";
  saveButton.className = "button";
  saveButton.textContent = "Desa";

  const cancelButton = document.createElement("button");
  cancelButton.type = "button";
  cancelButton.className = "button button-secondary";
  cancelButton.textContent = "Cancel·la";
  cancelButton.addEventListener("click", () => {
    if (currentData) render(currentData);
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const ok = await sendRequest(
      "PUT",
      `/api/practices/${practice.id}`,
      { title: titleInput.value, dueDate: dueDateInput.value }
    );
    if (!ok) showMessage(SAVE_ERROR_MESSAGE);
  });

  form.appendChild(titleLabel);
  form.appendChild(titleInput);
  form.appendChild(dueDateLabel);
  form.appendChild(dueDateInput);
  form.appendChild(saveButton);
  form.appendChild(cancelButton);
  th.appendChild(form);
  titleInput.focus();
}

async function removePractice(practice) {
  const confirmed = window.confirm(
    `Esborrar ${practice.title} i totes les seves lliuraments?`
  );
  if (!confirmed) return;
  const ok = await sendRequest("DELETE", `/api/practices/${practice.id}`, null);
  if (!ok) showMessage(SAVE_ERROR_MESSAGE);
}

async function loadData() {
  try {
    const response = await fetch("/api/data", { cache: "no-store" });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    render(data);
  } catch {
    showMessage("No s'han pogut carregar les dades.");
  }
}

studentSearchInput.addEventListener("input", () => {
  if (currentData) render(currentData);
});

studentForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const ok = await sendRequest("POST", "/api/students", {
    name: studentNameInput.value,
    group: studentGroupInput.value,
  });
  if (ok) {
    studentForm.reset();
    studentNameInput.focus();
  } else {
    showMessage(SAVE_ERROR_MESSAGE);
  }
});

practiceForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const ok = await sendRequest("POST", "/api/practices", {
    title: practiceTitleInput.value,
    dueDate: practiceDueDateInput.value,
  });
  if (ok) {
    practiceForm.reset();
    practiceTitleInput.focus();
  } else {
    showMessage(SAVE_ERROR_MESSAGE);
  }
});

loadData();
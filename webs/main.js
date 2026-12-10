import { cellStatus, formatDate } from "./lliuraments.js";

const STATUS_LABELS = {
  "on time": "Lliurat",
  "late": "Tard",
  "pending": "Pendent",
};

const STATUS_ICONS = {
  "on time": "✓",
  "late": "!",
  "pending": "…",
};

const statusMessage = document.getElementById("status-message");
const tableContainer = document.getElementById("table-container");

function showMessage(text) {
  statusMessage.textContent = text;
  statusMessage.hidden = false;
  tableContainer.hidden = true;
  tableContainer.replaceChildren();
}

function buildCell(delivery, practice) {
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
  }

  const parts = [STATUS_LABELS[status]];
  if (delivery) parts.push(formatDate(delivery.date));
  td.setAttribute("aria-label", `${practice.title}: ${parts.join(", ")}`);
  return td;
}

function renderTable(data) {
  const { practices, students, deliveries } = data;

  const table = document.createElement("table");
  table.className = "delivery-table";

  const thead = document.createElement("thead");
  const headRow = document.createElement("tr");
  const corner = document.createElement("th");
  corner.scope = "col";
  corner.textContent = "Estudiant";
  headRow.appendChild(corner);
  for (const practice of practices) {
    const th = document.createElement("th");
    th.scope = "col";
    th.textContent = practice.title;
    headRow.appendChild(th);
  }
  thead.appendChild(headRow);
  table.appendChild(thead);

  const tbody = document.createElement("tbody");
  for (const student of students) {
    const row = document.createElement("tr");
    const rowHeader = document.createElement("th");
    rowHeader.scope = "row";
    rowHeader.textContent = student.name;
    row.appendChild(rowHeader);
    for (const practice of practices) {
      const delivery =
        deliveries.find(
          (d) => d.studentId === student.id && d.practiceId === practice.id
        ) ?? null;
      row.appendChild(buildCell(delivery, practice));
    }
    tbody.appendChild(row);
  }
  table.appendChild(tbody);

  tableContainer.replaceChildren(table);
  statusMessage.hidden = true;
  tableContainer.hidden = false;
}

async function loadData() {
  try {
    const response = await fetch("/api/data", { cache: "no-store" });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    renderTable(data);
  } catch {
    showMessage("No s'han pogut carregar les dades.");
  }
}

loadData();
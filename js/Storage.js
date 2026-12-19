// Storage.js: the ONLY file that reads or writes your data.
// Everything is kept in the phone's browser storage (localStorage),
// as one JSON object:
//
// {
//   services: [{ id, name, amount, dueDay, isDirectDebit }],
//   payments: [{ serviceId, serviceName, month: "2026-12", amount, paidAt: "2026-12-05" }]
//
// serviceName is a copy of the service name, so History still knows
// what a payment was for after the service is deleted.
// }

import { getText } from "./TextProperties.js";

const app_data = "financeapp-data";

// Read the saved data, or start empty the first time.
export function load() {
  const saved_text = localStorage.getItem(app_data);
  if (!saved_text) return { services: [], payments: [] };
  return JSON.parse(saved_text);
}

// Write the whole data object back to the phone.
function save(data) {
  localStorage.setItem(app_data, JSON.stringify(data));
}

// A unique id for each new service, e.g. "s1734360000000"
function createId() {
  return "s" + Date.now();
}

// True when a payment belongs to that service and that month.
function isPaymentOf(payment, service_id, month) {
  return payment.serviceId === service_id && payment.month === month;
}

// ---------- Services ----------

export function addService(name, amount, due_day, is_direct_debit) {
  const data = load();
  data.services.push({
    id: createId(),
    name,
    amount: Number(amount),
    dueDay: Number(due_day),
    isDirectDebit: Boolean(is_direct_debit),
  });
  save(data);
}

export function updateService(
  service_id,
  name,
  amount,
  due_day,
  is_direct_debit,
) {
  const data = load();
  const service = data.services.find(
    (current_service) => current_service.id === service_id,
  );
  if (!service) return;
  service.name = name;
  service.amount = Number(amount);
  service.dueDay = Number(due_day);
  service.isDirectDebit = Boolean(is_direct_debit);
  save(data);
}

// Removes the service. Its old payments stay, so History is not changed.
// Before removing it, its name is copied into all its payments
// (also older ones saved before serviceName existed).
export function deleteService(service_id) {
  const data = load();
  const service = data.services.find(
    (current_service) => current_service.id === service_id,
  );
  if (service) {
    data.payments
      .filter((payment) => payment.serviceId === service_id)
      .forEach((payment) => {
        payment.serviceName = service.name;
      });
  }
  data.services = data.services.filter(
    (current_service) => current_service.id !== service_id,
  );
  save(data);
}

// ---------- Payments ----------

// Mark a service as paid in a month ("2026-12"), with the amount you paid.
// If it was already paid that month, only the amount is changed
// and the original payment date is kept.
export function markPaid(service_id, month, amount) {
  const data = load();
  const existing_payment = data.payments.find((payment) =>
    isPaymentOf(payment, service_id, month),
  );
  const service = data.services.find(
    (current_service) => current_service.id === service_id,
  );
  if (existing_payment) {
    existing_payment.amount = Number(amount);
  } else {
    data.payments.push({
      serviceId: service_id,
      serviceName: service ? service.name : "",
      month,
      amount: Number(amount),
      paidAt: getTodayText(),
    });
  }
  save(data);
}

// Today's date as text in the phone's time zone: "2026-12-16"
function getTodayText() {
  const today = new Date();
  const month_number = String(today.getMonth() + 1).padStart(2, "0");
  const day_number = String(today.getDate()).padStart(2, "0");
  return `${today.getFullYear()}-${month_number}-${day_number}`;
}

// Undo a payment (if you tapped by mistake).
export function unmarkPaid(service_id, month) {
  const data = load();
  data.payments = data.payments.filter(
    (payment) => !isPaymentOf(payment, service_id, month),
  );
  save(data);
}

// ---------- Backup (used by the Export/Import buttons in step 7) ----------

// Returns all data as text, to be saved in a file.
export function exportData() {
  return JSON.stringify(load(), null, 2);
}

// Replaces all data with the content of a backup file.
// Throws an error if the file is not a valid backup.
export function importData(backup_text) {
  const data = JSON.parse(backup_text);
  if (!Array.isArray(data.services) || !Array.isArray(data.payments)) {
    throw new Error(getText("backup.invalid_file"));
  }
  save(data);
}

// ---------- Delete data ----------

// Removes all services and all payment history from the app.
export function deleteAllData() {
  save({ services: [], payments: [] });
}

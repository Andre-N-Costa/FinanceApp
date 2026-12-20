// Storage.js: the ONLY file that reads or writes your data.
// Everything is kept in the phone's browser storage (localStorage),
// as one JSON object:
//
// {
//   services: [{ id, name, isDirectDebit,
//                subservices: [{ id, name, amount, dueDay }],
//                members: [{ id, name, share, sinceMonth: "2026-12" }] }],
//   payments: [{ serviceId, subserviceId, serviceName, subserviceName,
//                month: "2026-12", amount, paidAt: "2026-12-05" }],
//   receipts: [{ serviceId, memberId, serviceName, memberName,
//                month: "2026-12", amount, receivedAt: "2026-12-06" }]
// }
//
// A service has one or more subservices: the payments it makes each month.
//   "Renda"       -> 1 subservice  (name "", 650,00 € on day 1)
//   "Seguro casa" -> 2 subservices ("1.ª prestação" day 5, "2.ª prestação" day 20)
// Each subservice is marked as paid on its own.
//
// members are the people who pay you back part of a shared service
// (e.g. Spotify family: you pay 17,99 €, Ana and Rui give you 3,00 € each).
// share = what each one gives you per month. sinceMonth = the month they were
// added, so older months don't show them as owing money.
// receipts = the money they gave you back, one per person per month.
//
// serviceName and subserviceName are copies of the names, so History still
// knows what a payment was for after the service is deleted.

import { getText } from "./TextProperties.js";

const app_data = "financeapp-data";

// Read the saved data, or start empty the first time.
// Old data (from before subservices existed) is converted here.
export function load() {
  const saved_text = localStorage.getItem(app_data);
  if (!saved_text) return { services: [], payments: [], receipts: [] };
  const data = JSON.parse(saved_text);
  if (convertOldData(data)) save(data);
  return data;
}

// Write the whole data object back to the phone.
function save(data) {
  localStorage.setItem(app_data, JSON.stringify(data));
}

// A unique id, e.g. "s1734360000000" for a service.
// extra_number keeps ids different when several are made at the same moment.
function createId(prefix, extra_number = 0) {
  return `${prefix}${Date.now()}-${extra_number}`;
}

// True when a payment belongs to that subservice and that month.
function isPaymentOf(payment, service_id, subservice_id, month) {
  return (
    payment.serviceId === service_id &&
    payment.subserviceId === subservice_id &&
    payment.month === month
  );
}

// ---------- Old data ----------

// Before subservices, a service was { id, name, amount, dueDay, isDirectDebit }
// and a payment had no subserviceId. This turns the old service into a service
// with ONE subservice, and links its old payments to that subservice.
// The new id is always "<service id>-1", so converting twice gives the same result.
// Data from before shared services gets empty members and receipts lists.
// Returns true when something was changed.
function convertOldData(data) {
  let is_changed = false;

  if (!Array.isArray(data.receipts)) {
    data.receipts = [];
    is_changed = true;
  }
  data.services.forEach((service) => {
    if (Array.isArray(service.members)) return;
    service.members = [];
    is_changed = true;
  });

  data.services.forEach((service) => {
    if (Array.isArray(service.subservices)) return;
    service.subservices = [
      {
        id: `${service.id}-1`,
        name: "",
        amount: Number(service.amount),
        dueDay: Number(service.dueDay),
      },
    ];
    delete service.amount;
    delete service.dueDay;
    is_changed = true;
  });

  data.payments.forEach((payment) => {
    if (payment.subserviceId) return;
    payment.subserviceId = `${payment.serviceId}-1`;
    is_changed = true;
  });

  return is_changed;
}

// ---------- Services ----------

// subservices: [{ id, name, amount, dueDay }]
// id is null for a subservice that is new (it gets one here).
function buildSubservices(subservices) {
  return subservices.map((subservice, subservice_index) => ({
    id: subservice.id || createId("p", subservice_index),
    name: subservice.name,
    amount: Number(subservice.amount),
    dueDay: Number(subservice.dueDay),
  }));
}

// members: [{ id, name, share }]
// id is null for a new person: they get an id, and this month as sinceMonth.
function buildMembers(members, old_members = []) {
  return members.map((member, member_index) => {
    const old_member = old_members.find(
      (current_member) => current_member.id === member.id,
    );
    return {
      id: member.id || createId("m", member_index),
      name: member.name,
      share: Number(member.share),
      sinceMonth: old_member
        ? old_member.sinceMonth
        : getTodayText().slice(0, 7),
    };
  });
}

export function addService(name, is_direct_debit, subservices, members) {
  const data = load();
  data.services.push({
    id: createId("s"),
    name,
    isDirectDebit: Boolean(is_direct_debit),
    subservices: buildSubservices(subservices),
    members: buildMembers(members),
  });
  save(data);
}

export function updateService(
  service_id,
  name,
  is_direct_debit,
  subservices,
  members,
) {
  const data = load();
  const service = data.services.find(
    (current_service) => current_service.id === service_id,
  );
  if (!service) return;

  // Subservices removed in the form: keep their names in their old payments,
  // so History still shows them.
  const new_subservices = buildSubservices(subservices);
  service.subservices
    .filter(
      (old_subservice) =>
        !new_subservices.some(
          (new_subservice) => new_subservice.id === old_subservice.id,
        ),
    )
    .forEach((removed_subservice) =>
      keepNamesInPayments(data, service, removed_subservice),
    );

  service.name = name;
  service.isDirectDebit = Boolean(is_direct_debit);
  service.subservices = new_subservices;
  service.members = buildMembers(members, service.members);
  save(data);
}

// Removes the service. Its old payments stay, so History is not changed.
// Before removing it, its names are copied into all its payments.
export function deleteService(service_id) {
  const data = load();
  const service = data.services.find(
    (current_service) => current_service.id === service_id,
  );
  if (service) {
    service.subservices.forEach((subservice) =>
      keepNamesInPayments(data, service, subservice),
    );
    data.receipts
      .filter((receipt) => receipt.serviceId === service_id)
      .forEach((receipt) => {
        receipt.serviceName = service.name;
      });
  }
  data.services = data.services.filter(
    (current_service) => current_service.id !== service_id,
  );
  save(data);
}

// Copies the service and subservice names into the payments of that subservice.
function keepNamesInPayments(data, service, subservice) {
  data.payments
    .filter(
      (payment) =>
        payment.serviceId === service.id &&
        payment.subserviceId === subservice.id,
    )
    .forEach((payment) => {
      payment.serviceName = service.name;
      payment.subserviceName = subservice.name;
    });
}

// ---------- Payments ----------

// Mark a subservice as paid in a month ("2026-12"), with the amount you paid.
// If it was already paid that month, only the amount is changed
// and the original payment date is kept.
export function markPaid(service_id, subservice_id, month, amount) {
  const data = load();
  const existing_payment = data.payments.find((payment) =>
    isPaymentOf(payment, service_id, subservice_id, month),
  );
  const service = data.services.find(
    (current_service) => current_service.id === service_id,
  );
  const subservice = service
    ? service.subservices.find(
        (current_subservice) => current_subservice.id === subservice_id,
      )
    : null;
  if (existing_payment) {
    existing_payment.amount = Number(amount);
  } else {
    data.payments.push({
      serviceId: service_id,
      subserviceId: subservice_id,
      serviceName: service ? service.name : "",
      subserviceName: subservice ? subservice.name : "",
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
export function unmarkPaid(service_id, subservice_id, month) {
  const data = load();
  data.payments = data.payments.filter(
    (payment) => !isPaymentOf(payment, service_id, subservice_id, month),
  );
  save(data);
}

// ---------- Receipts (money people give you back) ----------

// True when a receipt is from that person, for that service and month.
function isReceiptOf(receipt, service_id, member_id, month) {
  return (
    receipt.serviceId === service_id &&
    receipt.memberId === member_id &&
    receipt.month === month
  );
}

// Mark that a person paid you back their share in a month ("2026-12").
export function markReceived(service_id, member_id, month, amount) {
  const data = load();
  if (
    data.receipts.some((receipt) =>
      isReceiptOf(receipt, service_id, member_id, month),
    )
  )
    return;
  const service = data.services.find(
    (current_service) => current_service.id === service_id,
  );
  const member = service
    ? service.members.find((current_member) => current_member.id === member_id)
    : null;
  data.receipts.push({
    serviceId: service_id,
    memberId: member_id,
    serviceName: service ? service.name : "",
    memberName: member ? member.name : "",
    month,
    amount: Number(amount),
    receivedAt: getTodayText(),
  });
  save(data);
}

// Undo it (if you tapped by mistake).
export function unmarkReceived(service_id, member_id, month) {
  const data = load();
  data.receipts = data.receipts.filter(
    (receipt) => !isReceiptOf(receipt, service_id, member_id, month),
  );
  save(data);
}

// ---------- Backup (used by the Export/Import buttons in step 7) ----------

// Returns all data as text, to be saved in a file.
export function exportData() {
  return JSON.stringify(load(), null, 2);
}

// Replaces all data with the content of a backup file.
// An old backup (without subservices or receipts) is converted too.
// Throws an error if the file is not a valid backup.
export function importData(backup_text) {
  const data = JSON.parse(backup_text);
  if (!Array.isArray(data.services) || !Array.isArray(data.payments)) {
    throw new Error(getText("backup.invalid_file"));
  }
  convertOldData(data);
  save(data);
}

// ---------- Delete data ----------

// Removes all services and all payment history from the app.
export function deleteAllData() {
  save({ services: [], payments: [], receipts: [] });
}

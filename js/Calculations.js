// Calculations.js: only does math on the data. It never saves and never draws.
// The screens call these functions with the data from Storage.load().

import { getText } from "./TextProperties.js";

// ---------- Months ----------

// Month of a date as text: new Date(2026, 11, 16) -> "2026-12"
export function getMonthKey(date = new Date()) {
  const month_number = String(date.getMonth() + 1).padStart(2, "0");
  return `${date.getFullYear()}-${month_number}`;
}

// Today as text: "2026-12-16" (the format saved in paidAt and receivedAt)
export function getTodayText() {
  const today = new Date();
  const day_number = String(today.getDate()).padStart(2, "0"); // 5 -> "05"
  return `${getMonthKey(today)}-${day_number}`;
}

// Day and month of a saved date, to show on screen:
// getDayAndMonth("2026-12-05") -> { day: "05", month: "12" }
export function getDayAndMonth(date_text) {
  const date_parts = date_text.split("-"); // ["2026", "12", "05"]
  return { day: date_parts[2], month: date_parts[1] };
}

// Move a month forward or back: addMonths("2026-12", 1) -> "2027-01"
export function addMonths(month, months_to_add) {
  const [year, month_number] = month.split("-").map(Number);
  return getMonthKey(new Date(year, month_number - 1 + months_to_add, 1));
}

// Nice name for the screen: "2026-12" -> "Dezembro 2026"
// The language comes from common.locale in the properties file.
export function getMonthName(month) {
  const [year, month_number] = month.split("-").map(Number);
  const month_name = new Date(year, month_number - 1, 1).toLocaleString(getText("common.locale"), { month: "long" });
  return `${capitalizeFirstLetter(month_name)} ${year}`;
}

// "dezembro" -> "Dezembro"
function capitalizeFirstLetter(text) {
  const first_letter = text.charAt(0).toUpperCase();
  const other_letters = text.substring(1);
  return first_letter + other_letters;
}

// ---------- Payments ----------

// The payment of one subservice in one month, or undefined if not paid.
export function getPayment(data, service_id, subservice_id, month) {
  return data.payments.find(
    (payment) => payment.serviceId === service_id && payment.subserviceId === subservice_id && payment.month === month
  );
}

// All payments of one subservice, oldest first.
function getSubservicePayments(data, service_id, subservice_id) {
  return data.payments
    .filter((payment) => payment.serviceId === service_id && payment.subserviceId === subservice_id)
    .sort((first_payment, second_payment) => first_payment.month.localeCompare(second_payment.month));
}

// Total paid in one month.
export function getMonthTotal(data, month) {
  return data.payments
    .filter((payment) => payment.month === month)
    .reduce((total, payment) => total + payment.amount, 0);
}

// ---------- Services and subservices ----------

// Sum of the usual amounts of all subservices of a service.
export function getServiceAmount(service) {
  return service.subservices.reduce((total, subservice) => total + subservice.amount, 0);
}

// Subservices of a service ordered by the day they are paid.
export function getSortedSubservices(service) {
  return [...service.subservices].sort(
    (first_subservice, second_subservice) => first_subservice.dueDay - second_subservice.dueDay
  );
}

// The earliest day a service pays something.
function getFirstDueDay(service) {
  return Math.min(...service.subservices.map((subservice) => subservice.dueDay));
}

// Services ordered by the first day they are paid.
export function sortByDueDay(services) {
  return [...services].sort(
    (first_service, second_service) => getFirstDueDay(first_service) - getFirstDueDay(second_service)
  );
}

// ---------- Shared services (people who pay you back) ----------

// The money one person gave back for a service in a month, or undefined.
export function getReceipt(data, service_id, member_id, month) {
  return data.receipts.find(
    (receipt) => receipt.serviceId === service_id && receipt.memberId === member_id && receipt.month === month
  );
}

// The people of a service that already existed in that month
// (someone added in January does not owe December).
function getActiveMembers(service, month) {
  return service.members.filter((member) => member.sinceMonth <= month);
}

// Sum of the shares of the people of a service.
export function getSharesTotal(service) {
  return service.members.reduce((total, member) => total + member.share, 0);
}

// ---------- "Este mês" screen ----------

// Every service with its subservices and their payment (if any) this month,
// and the people who pay you back, ordered by due day.
// Returns {
//   rows: [{ service, parts: [{ subservice, payment, amount }], amount, paidCount,
//            members: [{ member, receipt, amount }], shares, received, realCost }],
//   paid, expected, shares, received, realCost
// }
// amount = what was paid, or the expected amount if not paid yet.
// shares = what the people should give you back; received = what they already gave.
// realCost = what the service really costs you: amount - shares.
export function getMonthStatus(data, month) {
  const rows = sortByDueDay(data.services).map((service) => {
    const parts = getSortedSubservices(service).map((subservice) => {
      const payment = getPayment(data, service.id, subservice.id, month);
      return {
        subservice,
        payment,
        amount: payment ? payment.amount : getExpectedAmount(data, service, subservice),
      };
    });
    const members = getActiveMembers(service, month).map((member) => {
      const receipt = getReceipt(data, service.id, member.id, month);
      return { member, receipt, amount: receipt ? receipt.amount : member.share };
    });
    const amount = parts.reduce((total, part) => total + part.amount, 0);
    const shares = members.reduce((total, member_row) => total + member_row.amount, 0);
    return {
      service,
      parts,
      amount,
      paidCount: parts.filter((part) => part.payment).length,
      members,
      shares,
      received: members.reduce((total, member_row) => total + (member_row.receipt ? member_row.amount : 0), 0),
      realCost: amount - shares,
    };
  });

  const all_parts = rows.flatMap((row) => row.parts);
  const paid = all_parts.reduce((total, part) => total + (part.payment ? part.payment.amount : 0), 0);
  const expected = all_parts.reduce((total, part) => total + part.amount, 0);
  const shares = rows.reduce((total, row) => total + row.shares, 0);
  const received = rows.reduce((total, row) => total + row.received, 0);
  return { rows, paid, expected, shares, received, realCost: expected - shares };
}

// ---------- "Próximo mês" screen ----------

// What we expect to pay for a subservice: the last amount paid,
// or the usual amount if it was never paid.
export function getExpectedAmount(data, service, subservice) {
  const subservice_payments = getSubservicePayments(data, service.id, subservice.id);
  return subservice_payments.length
    ? subservice_payments[subservice_payments.length - 1].amount
    : subservice.amount;
}

// Expected amounts for next month.
// changed = true when the last payment was different from the one before
// (so the screen can show "price changed").
// shares = what the people of a shared service will give you back.
// Returns {
//   rows: [{ service, parts: [{ subservice, amount, changed }], amount, changed, shares }],
//   total, realTotal
// }
export function getNextMonthEstimate(data) {
  const rows = sortByDueDay(data.services).map((service) => {
    const parts = getSortedSubservices(service).map((subservice) => {
      const subservice_payments = getSubservicePayments(data, service.id, subservice.id);
      const last_payment = subservice_payments[subservice_payments.length - 1];
      const previous_payment = subservice_payments[subservice_payments.length - 2];
      return {
        subservice,
        amount: getExpectedAmount(data, service, subservice),
        changed: Boolean(last_payment && previous_payment && last_payment.amount !== previous_payment.amount),
      };
    });
    return {
      service,
      parts,
      amount: parts.reduce((total, part) => total + part.amount, 0),
      changed: parts.some((part) => part.changed),
      shares: getSharesTotal(service),
    };
  });
  const total = rows.reduce((sum, row) => sum + row.amount, 0);
  const shares_total = rows.reduce((sum, row) => sum + row.shares, 0);
  return { rows, total, realTotal: total - shares_total };
}

// ---------- "Histórico" screen ----------

// Total of every month that has payments, newest first.
// Returns [{ month: "2026-12", total: 698.99 }, ...]
export function getHistory(data) {
  const months = [...new Set(data.payments.map((payment) => payment.month))];
  return months
    .sort()
    .reverse()
    .map((month) => ({ month, total: getMonthTotal(data, month) }));
}

// All payments of one month, with their names, ordered by payment date.
// name: the current service name, or the name saved in the payment
// if the service was deleted ("" if the payment is too old to have one).
// subserviceName: the same for the subservice ("" for a service with one payment).
// Returns [{ name, subserviceName, amount, paidAt }]
export function getMonthPayments(data, month) {
  return data.payments
    .filter((payment) => payment.month === month)
    .sort((first_payment, second_payment) => first_payment.paidAt.localeCompare(second_payment.paidAt))
    .map((payment) => {
      const service = data.services.find((current_service) => current_service.id === payment.serviceId);
      const subservice = service
        ? service.subservices.find((current_subservice) => current_subservice.id === payment.subserviceId)
        : null;
      return {
        name: service ? service.name : payment.serviceName || "",
        subserviceName: subservice ? subservice.name : payment.subserviceName || "",
        amount: payment.amount,
        paidAt: payment.paidAt,
      };
    });
}

// Who paid you back (and who still owes you) in one month.
// Someone owes you when you paid that service in that month
// but they did not give you their share.
// Returns [{ name, memberName, amount, receivedAt }]  (receivedAt is null when they owe it)
export function getMonthReceipts(data, month) {
  const received_rows = data.receipts
    .filter((receipt) => receipt.month === month)
    .map((receipt) => {
      const service = data.services.find((current_service) => current_service.id === receipt.serviceId);
      const member = service
        ? service.members.find((current_member) => current_member.id === receipt.memberId)
        : null;
      return {
        name: service ? service.name : receipt.serviceName || "",
        memberName: member ? member.name : receipt.memberName || "",
        amount: receipt.amount,
        receivedAt: receipt.receivedAt,
      };
    });

  const owed_rows = data.services
    .filter((service) =>
      data.payments.some((payment) => payment.serviceId === service.id && payment.month === month)
    )
    .flatMap((service) =>
      getActiveMembers(service, month)
        .filter((member) => !getReceipt(data, service.id, member.id, month))
        .map((member) => ({ name: service.name, memberName: member.name, amount: member.share, receivedAt: null }))
    );

  return [...received_rows, ...owed_rows];
}

// ---------- Money format ----------

// 698.99 -> "698,99 €" (format from common.locale and common.money)
export function formatMoney(amount) {
  const amount_text = amount.toLocaleString(getText("common.locale"), { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return getText("common.money", amount_text);
}

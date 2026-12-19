// Calculations.js: only does math on the data. It never saves and never draws.
// The screens call these functions with the data from Storage.load().

import { getText } from "./TextProperties.js";

// ---------- Months ----------

// Month of a date as text: new Date(2026, 11, 16) -> "2026-12"
export function getMonthKey(date = new Date()) {
  const month_number = String(date.getMonth() + 1).padStart(2, "0");
  return `${date.getFullYear()}-${month_number}`;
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
  return `${month_name[0].toUpperCase()}${month_name.slice(1)} ${year}`;
}

// ---------- Payments ----------

// The payment of one service in one month, or undefined if not paid.
export function getPayment(data, service_id, month) {
  return data.payments.find((payment) => payment.serviceId === service_id && payment.month === month);
}

// All payments of one service, oldest first.
function getServicePayments(data, service_id) {
  return data.payments
    .filter((payment) => payment.serviceId === service_id)
    .sort((first_payment, second_payment) => first_payment.month.localeCompare(second_payment.month));
}

// Total paid in one month.
export function getMonthTotal(data, month) {
  return data.payments
    .filter((payment) => payment.month === month)
    .reduce((total, payment) => total + payment.amount, 0);
}

// Services ordered by the day they are paid.
function sortByDueDay(services) {
  return [...services].sort((first_service, second_service) => first_service.dueDay - second_service.dueDay);
}

// ---------- "Este mês" screen ----------

// Every service with its payment (if any) this month, ordered by due day.
// Returns { rows: [{service, payment}], paid, expected }
export function getMonthStatus(data, month) {
  const rows = sortByDueDay(data.services).map((service) => ({
    service,
    payment: getPayment(data, service.id, month),
  }));

  const paid = rows.reduce((total, row) => total + (row.payment ? row.payment.amount : 0), 0);
  const expected = rows.reduce(
    (total, row) => total + (row.payment ? row.payment.amount : getExpectedAmount(data, row.service)),
    0
  );
  return { rows, paid, expected };
}

// ---------- "Próximo mês" screen ----------

// What we expect to pay for a service: the last amount paid,
// or the usual amount if it was never paid.
export function getExpectedAmount(data, service) {
  const service_payments = getServicePayments(data, service.id);
  return service_payments.length ? service_payments[service_payments.length - 1].amount : service.amount;
}

// Expected amounts for next month.
// changed = true when the last payment was different from the one before
// (so the screen can show "price changed").
// Returns { rows: [{service, amount, changed}], total }
export function getNextMonthEstimate(data) {
  const rows = sortByDueDay(data.services).map((service) => {
    const service_payments = getServicePayments(data, service.id);
    const last_payment = service_payments[service_payments.length - 1];
    const previous_payment = service_payments[service_payments.length - 2];
    return {
      service,
      amount: getExpectedAmount(data, service),
      changed: Boolean(last_payment && previous_payment && last_payment.amount !== previous_payment.amount),
    };
  });
  const total = rows.reduce((sum, row) => sum + row.amount, 0);
  return { rows, total };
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

// All payments of one month, with their service name, ordered by payment date.
// name: the current service name, or the name saved in the payment
// if the service was deleted ("" if the payment is too old to have one).
// Returns [{ name, amount, paidAt }]
export function getMonthPayments(data, month) {
  return data.payments
    .filter((payment) => payment.month === month)
    .sort((first_payment, second_payment) => first_payment.paidAt.localeCompare(second_payment.paidAt))
    .map((payment) => {
      const service = data.services.find((current_service) => current_service.id === payment.serviceId);
      return {
        name: service ? service.name : payment.serviceName || "",
        amount: payment.amount,
        paidAt: payment.paidAt,
      };
    });
}

// ---------- Money format ----------

// 698.99 -> "698,99 €" (format from common.locale and common.money)
export function formatMoney(amount) {
  const amount_text = amount.toLocaleString(getText("common.locale"), { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return getText("common.money", amount_text);
}

// views/MonthView.js: the "Este mês" screen.
// Shows every service as a checklist for the month: paid or still to pay.
// Tapping a service opens a small form to confirm (or change) the amount.

import { load, markPaid, unmarkPaid } from "../Storage.js";
import {
  getMonthKey,
  addMonths,
  getMonthName,
  getMonthStatus,
  getExpectedAmount,
  formatMoney,
} from "../Calculations.js";
import { setupAmountInput, readAmount } from "../AmountInput.js";
import { getText } from "../TextProperties.js";
import {
  monthScreen,
  monthHeader,
  monthRow,
  emptyMonthMessage,
  paymentForm,
} from "../templates/MonthTemplates.js";

// The month on screen ("2026-12"). Starts on the current month;
// the arrows let you go back to pay or fix a previous month.
let shown_month = getMonthKey();

// The real month when the screen was last drawn, to notice a new month.
let today_month = getMonthKey();

// The service open in the payment form, or null when the form is closed.
let paying_service_id = null;

// Draws the screen inside screen_element (the <main> of index.html).
export function render(screen_element) {
  // A new month started while the app was open: show it
  const current_month = getMonthKey();
  if (current_month !== today_month) {
    today_month = current_month;
    shown_month = current_month;
    paying_service_id = null; // the open form was for the old month
  }

  const data = load();
  const month_status = getMonthStatus(data, shown_month);
  const paid_percent = month_status.expected
    ? Math.round((month_status.paid / month_status.expected) * 100)
    : 0;

  const service_rows = month_status.rows.length
    ? month_status.rows.map((row) => buildRow(data, row)).join("")
    : emptyMonthMessage();

  const header_html = monthHeader(
    getMonthName(shown_month),
    formatMoney(month_status.paid),
    formatMoney(month_status.expected),
    Math.min(paid_percent, 100),
  );
  const form_html = paying_service_id ? buildPaymentForm(data) : "";
  screen_element.innerHTML = monthScreen(header_html, service_rows, form_html);

  // ---- Taps ----

  screen_element
    .querySelector("#previous-month")
    .addEventListener("click", () => changeMonth(screen_element, -1));
  screen_element
    .querySelector("#next-month")
    .addEventListener("click", () => changeMonth(screen_element, 1));

  screen_element.querySelectorAll(".row").forEach((service_row) =>
    service_row.addEventListener("click", () => {
      paying_service_id = service_row.dataset.id;
      render(screen_element);
    }),
  );

  const payment_form = screen_element.querySelector("form");
  if (!payment_form) return;

  // ATM-style amount, filled with what was paid, or with the expected amount
  const paying_service = data.services.find(
    (service) => service.id === paying_service_id,
  );
  const existing_payment = month_status.rows.find(
    (row) => row.service.id === paying_service_id,
  ).payment;
  setupAmountInput(
    payment_form.amount,
    existing_payment
      ? existing_payment.amount
      : getExpectedAmount(data, paying_service),
  );
  payment_form.scrollIntoView({ behavior: "smooth", block: "nearest" });

  payment_form.addEventListener("submit", (submit_event) => {
    submit_event.preventDefault(); // stop the page from reloading
    const amount = readAmount(payment_form.amount);
    if (amount <= 0) {
      alert(getText("month.invalid_amount"));
      return;
    }
    markPaid(paying_service_id, shown_month, amount);
    paying_service_id = null;
    render(screen_element);
  });

  screen_element.querySelector("#cancel").addEventListener("click", () => {
    paying_service_id = null;
    render(screen_element);
  });

  const unmark_button = screen_element.querySelector("#unmark");
  if (unmark_button) {
    unmark_button.addEventListener("click", () => {
      unmarkPaid(paying_service_id, shown_month);
      paying_service_id = null;
      render(screen_element);
    });
  }
}

// Goes to the previous (-1) or next (+1) month.
function changeMonth(screen_element, months_to_add) {
  shown_month = addMonths(shown_month, months_to_add);
  paying_service_id = null;
  render(screen_element);
}

// One line of the checklist.
//   [x] Renda    pago a 01/12      650,00 €
//   [ ] Netflix  vence dia 15       13,99 €
//   [ ] Ginásio  atrasado (dia 5)   35,00 €
function buildRow(data, row) {
  const { service, payment } = row;
  const is_paid = Boolean(payment);
  const amount = is_paid ? payment.amount : getExpectedAmount(data, service);

  let status_text;
  let status_class = "muted";
  if (is_paid) {
    const [, paid_month, paid_day] = payment.paidAt.split("-");
    status_text = getText("month.payment_date", paid_day, paid_month);
  } else if (isOverdue(service)) {
    status_text = getText("month.overdue", service.dueDay);
    status_class = "late";
  } else {
    status_text = getText("month.due", service.dueDay);
  }

  return monthRow(
    service.id,
    service.name,
    is_paid,
    status_text,
    status_class,
    formatMoney(amount),
    service.isDirectDebit,
  );
}

// Not paid and the due day has passed (past months count as late too).
function isOverdue(service) {
  const current_month = getMonthKey();
  if (shown_month < current_month) return true;
  if (shown_month > current_month) return false;
  return new Date().getDate() > service.dueDay;
}

// The form to pay (or edit/undo the payment of) the tapped service.
function buildPaymentForm(data) {
  const service = data.services.find(
    (current_service) => current_service.id === paying_service_id,
  );
  const is_paid = Boolean(
    getMonthStatus(data, shown_month).rows.find(
      (row) => row.service.id === paying_service_id,
    ).payment,
  );

  return paymentForm(service.name, is_paid);
}

// views/MonthView.js: the "Este mês" screen.
// Shows every service as a card: still to pay first, paid at the end.
// Tapping a card (or one of its payments) opens a small form to confirm (or change) the amount.

import {
  load,
  markPaid,
  unmarkPaid,
  markReceived,
  unmarkReceived,
} from "../Storage.js";
import {
  getMonthKey,
  addMonths,
  getMonthName,
  getMonthStatus,
  getDayAndMonth,
  formatMoney,
} from "../Calculations.js";
import { setupAmountInput, readAmount } from "../AmountInput.js";
import { getText } from "../TextProperties.js";
import {
  monthScreen,
  monthHeader,
  smallCard,
  wideCard,
  partButton,
  memberButton,
  membersBlock,
  emptyMonthMessage,
  paymentForm,
} from "../templates/MonthTemplates.js";

// The month on screen ("2026-12"). Starts on the current month;
// the arrows let you go back to pay or fix a previous month.
let shown_month = getMonthKey();

// The real month when the screen was last drawn, to notice a new month.
let today_month = getMonthKey();

// The payment open in the form (service + subservice), or null when the form is closed.
let paying_service_id = null;
let paying_subservice_id = null;

// Draws the screen inside screen_element (the <main> of index.html).
export function render(screen_element) {
  // A new month started while the app was open: show it
  const current_month = getMonthKey();
  if (current_month !== today_month) {
    today_month = current_month;
    shown_month = current_month;
    closePaymentForm(); // the open form was for the old month
  }

  const data = load();
  const month_status = getMonthStatus(data, shown_month);
  // Services still to pay first, fully paid ones at the end (both by due day)
  const to_pay_cards = month_status.rows
    .filter((row) => row.paidCount < row.parts.length)
    .map((row) => buildServiceCard(row))
    .join("");
  const paid_cards = month_status.rows
    .filter((row) => row.paidCount === row.parts.length)
    .map((row) => buildServiceCard(row))
    .join("");

  const missing = Math.max(month_status.expected - month_status.paid, 0);
  const header_html = monthHeader(
    getMonthName(shown_month),
    formatMoney(month_status.paid),
    formatMoney(missing),
    missing > 0,
    month_status.shares
      ? formatMoney(month_status.shares - month_status.received)
      : "",
  );

  // The service and payment open in the form (if any)
  const paying_row = month_status.rows.find(
    (row) => row.service.id === paying_service_id,
  );
  const paying_part = paying_row
    ? paying_row.parts.find(
        (part) => part.subservice.id === paying_subservice_id,
      )
    : null;
  const form_html = paying_part
    ? paymentForm(
        getPaymentName(paying_row.service, paying_part.subservice),
        Boolean(paying_part.payment),
      )
    : "";
  screen_element.innerHTML = monthScreen(
    header_html,
    month_status.rows.length ? to_pay_cards : emptyMonthMessage(),
    paid_cards,
    form_html,
  );

  // ---- Taps ----

  screen_element
    .querySelector("#previous-month")
    .addEventListener("click", () => changeMonth(screen_element, -1));
  screen_element
    .querySelector("#next-month")
    .addEventListener("click", () => changeMonth(screen_element, 1));

  // A card, or one payment inside a card, opens the payment form
  screen_element.querySelectorAll("[data-sub]").forEach((payment_row) =>
    payment_row.addEventListener("click", () => {
      paying_service_id = payment_row.dataset.id;
      paying_subservice_id = payment_row.dataset.sub;
      render(screen_element);
    }),
  );

  // A person of a shared service: one tap marks or unmarks that they paid you back
  screen_element.querySelectorAll("[data-member]").forEach((member_row) =>
    member_row.addEventListener("click", () => {
      const service_id = member_row.dataset.id;
      const member_id = member_row.dataset.member;
      const row = month_status.rows.find(
        (current_row) => current_row.service.id === service_id,
      );
      const member_status = row.members.find(
        (current_member) => current_member.member.id === member_id,
      );
      if (member_status.receipt) {
        unmarkReceived(service_id, member_id, shown_month);
      } else {
        markReceived(service_id, member_id, shown_month, member_status.amount);
      }
      render(screen_element);
    }),
  );

  const payment_form = screen_element.querySelector("form");
  if (!payment_form) return;

  // ATM-style amount, filled with what was paid, or with the expected amount
  setupAmountInput(payment_form.amount, paying_part.amount);
  payment_form.scrollIntoView({ behavior: "smooth", block: "nearest" });

  payment_form.addEventListener("submit", (submit_event) => {
    submit_event.preventDefault(); // stop the page from reloading
    const amount = readAmount(payment_form.amount);
    if (amount <= 0) {
      alert(getText("month.invalid_amount"));
      return;
    }
    markPaid(paying_service_id, paying_subservice_id, shown_month, amount);
    closePaymentForm();
    render(screen_element);
  });

  screen_element.querySelector("#cancel").addEventListener("click", () => {
    closePaymentForm();
    render(screen_element);
  });

  const unmark_button = screen_element.querySelector("#unmark");
  if (unmark_button) {
    unmark_button.addEventListener("click", () => {
      unmarkPaid(paying_service_id, paying_subservice_id, shown_month);
      closePaymentForm();
      render(screen_element);
    });
  }
}

function closePaymentForm() {
  paying_service_id = null;
  paying_subservice_id = null;
}

// Goes to the previous (-1) or next (+1) month.
function changeMonth(screen_element, months_to_add) {
  shown_month = addMonths(shown_month, months_to_add);
  closePaymentForm();
  render(screen_element);
}

// "Renda" for a normal service, "Seguro casa · 1.ª prestação" for a subservice.
function getPaymentName(service, subservice) {
  return service.subservices.length > 1
    ? getText("common.subservice_name", service.name, subservice.name)
    : service.name;
}

// The card of one service.
// A normal service is a small card:
//   [atrasado (dia 10)]  Luz  48,20 €
// A service with subservices, or with people who pay you back, is a wide card
// with one button per payment and one per person:
//   [1 de 2 pagos]  Seguro casa  205,00 €
//   [1.ª prestação ✓ 102,50 €] [2.ª prestação · vence dia 28 · 102,50 €]
//   [✓ Ana · 3,00 €] [Rui · 3,00 €]
//   O teu custo real 11,99 € · falta receber 3,00 €
function buildServiceCard(row) {
  const { service, parts } = row;
  const has_parts = parts.length > 1;

  if (!has_parts && !row.members.length) {
    const status = getPartStatus(parts[0]);
    return smallCard(
      service.id,
      parts[0].subservice.id,
      service.name,
      formatMoney(row.amount),
      status.text,
      status.className,
      service.isDirectDebit,
    );
  }

  const status = has_parts ? getGroupStatus(row) : getPartStatus(parts[0]);
  const pay_attributes = has_parts
    ? ""
    : `data-id="${service.id}" data-sub="${parts[0].subservice.id}"`;
  const parts_html = has_parts
    ? parts.map((part) => buildPartButton(service, part)).join("")
    : "";

  return wideCard(
    service.name,
    formatMoney(row.amount),
    status.text,
    status.className,
    service.isDirectDebit,
    pay_attributes,
    parts_html,
    buildMembers(row),
  );
}

// One payment button inside a service with subservices.
function buildPartButton(service, part) {
  const status = getPartStatus(part);
  return partButton(
    service.id,
    part.subservice.id,
    part.subservice.name,
    status.text,
    formatMoney(part.amount),
    status.className,
  );
}

// The people of a shared service and its real cost ("" for a normal service).
function buildMembers(row) {
  if (!row.members.length) return "";

  const member_buttons = row.members
    .map(({ member, receipt, amount }) =>
      memberButton(
        row.service.id,
        member.id,
        member.name,
        Boolean(receipt),
        formatMoney(amount),
      ),
    )
    .join("");

  const missing = row.shares - row.received;
  const missing_text =
    missing > 0
      ? getText("month.missing", formatMoney(missing))
      : getText("month.all_received");
  return membersBlock(member_buttons, formatMoney(row.realCost), missing_text);
}

// Text and colour of one payment: paid (with date), overdue or still to pay.
// Returns { text, className } with className "paid", "late" or "due".
function getPartStatus(part) {
  const { subservice, payment } = part;
  if (payment) {
    const paid_date = getDayAndMonth(payment.paidAt);
    return {
      text: getText("month.payment_date", paid_date.day, paid_date.month),
      className: "paid",
    };
  }
  if (isOverdue(subservice)) {
    return { text: getText("month.overdue", subservice.dueDay), className: "late" };
  }
  return { text: getText("month.due", subservice.dueDay), className: "due" };
}

// Text and colour of a service with subservices: "1 de 2 pagos",
// red if one of the missing payments is overdue, green when all are paid.
function getGroupStatus(row) {
  const text = getText("month.paid_count", row.paidCount, row.parts.length);
  if (row.paidCount === row.parts.length) return { text, className: "paid" };
  const is_late = row.parts.some(
    (part) => !part.payment && isOverdue(part.subservice),
  );
  return { text, className: is_late ? "late" : "due" };
}

// Not paid and the due day has passed (past months count as late too).
function isOverdue(subservice) {
  const current_month = getMonthKey();
  if (shown_month < current_month) return true;
  if (shown_month > current_month) return false;
  return new Date().getDate() > subservice.dueDay;
}

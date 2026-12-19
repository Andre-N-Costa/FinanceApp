// templates/MonthTemplates.js: the HTML of the "Este mês" screen.
// Each function receives ready-to-show values and returns HTML text.
// No data, no math, no taps here: that is done in views/MonthView.js.
// Texts come from texts/Text_pt.properties through getText().

import { escapeHtml } from "../HtmlHelpers.js";
import { getText } from "../TextProperties.js";

// Whole screen: month header, the checklist and (if open) the payment form.
export function monthScreen(header_html, rows_html, form_html) {
  return `
    ${header_html}
    <div class="card list">${rows_html}</div>
    ${form_html}
  `;
}

// Top card: month name with arrows, total paid and the progress bar.
export function monthHeader(month_name, paid_text, expected_text, paid_percent) {
  return `
    <div class="card">
      <div class="month-nav">
        <button id="previous-month" aria-label="${getText("month.previous")}">&lsaquo;</button>
        <strong>${month_name}</strong>
        <button id="next-month" aria-label="${getText("month.next")}">&rsaquo;</button>
      </div>
      <div class="summary">
        ${getText("month.summary", `<strong>${paid_text}</strong>`, expected_text)}
      </div>
      <div class="progress"><div style="width: ${paid_percent}%"></div></div>
    </div>
  `;
}

// One line of the checklist, in the same 2-line layout as the other lists:
//   (tick)  name ............ amount
//           status .......... badge
//   status_class: "muted" (normal) or "late" (red)
//   is_direct_debit: shows the "Débito direto" badge
export function monthRow(service_id, name, is_paid, status_text, status_class, amount_text, is_direct_debit) {
  return `
    <button class="row ${is_paid ? "paid" : ""}" data-id="${service_id}">
      <span class="check">${is_paid ? "&#10003;" : ""}</span>
      <span class="row_main">
        <span class="row_line">
          <span class="row_title">${escapeHtml(name)}</span>
          <span class="amount">${amount_text}</span>
        </span>
        <span class="row_line row_subtitle">
          <span class="${status_class}">${status_text}</span>
          ${is_direct_debit ? `<span class="badge direct_debit">${getText("common.direct_debit_short")}</span>` : ""}
        </span>
      </span>
    </button>`;
}

// Shown instead of the checklist when there are no services yet.
export function emptyMonthMessage() {
  return `<p class="muted">${getText("month.empty")}</p>`;
}

// The form to pay, or to edit/undo a payment. The amount is filled in by AmountInput.js.
export function paymentForm(service_name, is_paid) {
  const title_key = is_paid ? "month.edit_payment_title" : "month.pay_title";
  return `
    <form class="card">
      <h2>${getText(title_key, escapeHtml(service_name))}</h2>
      <label>${getText("month.amount_label")}
        <input name="amount" class="amount-input">
      </label>
      <button class="primary" type="submit">${getText(is_paid ? "common.save" : "month.confirm")}</button>
      <button class="secondary" type="button" id="cancel">${getText("common.cancel")}</button>
      ${is_paid ? `<button class="danger" type="button" id="unmark">${getText("month.unmark")}</button>` : ""}
    </form>
  `;
}

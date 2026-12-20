// templates/NextMonthTemplates.js: the HTML of the "Próximo mês" screen.
// Each function receives ready-to-show values and returns HTML text.
// No data, no math, no taps here: that is done in views/NextMonthView.js.

import { escapeHtml } from "../HtmlHelpers.js";
import { getText } from "../TextProperties.js";

// Whole screen: header with the total, the list and a short explanation.
// real_total_text: what you really pay after people pay you back ("" when nobody does).
export function nextMonthScreen(month_name, total_text, rows_html, real_total_text) {
  return `
    <div class="card">
      <strong>${getText("next.header", month_name)}</strong>
      <div class="summary">${getText("next.total", `<strong>${total_text}</strong>`)}</div>
      ${real_total_text ? `<div class="summary shared_summary">${getText("next.real_total", `<strong>${real_total_text}</strong>`)}</div>` : ""}
    </div>
    <div class="card list">${rows_html}</div>
    <p class="muted note">${getText("next.explanation")}</p>
  `;
}

// One expected payment. is_changed adds the "preço mudou" badge.
// Same 2-line layout as the other lists: name/amount, then day/badge.
// row_class: "" (normal), "group_row" (title of a service with subservices)
// or "sub_row" (a payment inside it, indented).
export function nextMonthRow(name, day_text, amount_text, is_changed, row_class) {
  return `
    <div class="row ${row_class}">
      <span class="row_main">
        <span class="row_line">
          <span class="row_title">${escapeHtml(name)}</span>
          <span class="amount">${amount_text}</span>
        </span>
        <span class="row_line row_subtitle">
          <span>${day_text}</span>
          ${is_changed ? `<span class="badge">${getText("next.price_changed")}</span>` : ""}
        </span>
      </span>
    </div>`;
}

// Shown instead of the list when there are no services yet.
export function emptyNextMonthMessage() {
  return `<p class="muted">${getText("next.empty")}</p>`;
}

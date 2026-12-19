// templates/NextMonthTemplates.js: the HTML of the "Próximo mês" screen.
// Each function receives ready-to-show values and returns HTML text.
// No data, no math, no taps here: that is done in views/NextMonthView.js.

import { escapeHtml } from "../HtmlHelpers.js";
import { getText } from "../TextProperties.js";

// Whole screen: header with the total, the list and a short explanation.
export function nextMonthScreen(month_name, total_text, rows_html) {
  return `
    <div class="card">
      <strong>${getText("next.header", month_name)}</strong>
      <div class="summary">${getText("next.total", `<strong>${total_text}</strong>`)}</div>
    </div>
    <div class="card list">${rows_html}</div>
    <p class="muted note">${getText("next.explanation")}</p>
  `;
}

// One expected payment. is_changed adds the "preço mudou" badge.
export function nextMonthRow(name, due_day, amount_text, is_changed) {
  return `
    <div class="row">
      <span class="name">
        ${escapeHtml(name)}
        ${is_changed ? `<span class="badge">${getText("next.price_changed")}</span>` : ""}
        <small class="muted">${getText("next.due_day", due_day)}</small>
      </span>
      <span class="amount">${amount_text}</span>
    </div>`;
}

// Shown instead of the list when there are no services yet.
export function emptyNextMonthMessage() {
  return `<p class="muted">${getText("next.empty")}</p>`;
}

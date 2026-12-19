// templates/HistoryTemplates.js: the HTML of the "Histórico" screen.
// Each function receives ready-to-show values and returns HTML text.
// No data, no math, no taps here: that is done in views/HistoryView.js.

import { escapeHtml } from "../HtmlHelpers.js";
import { getText } from "../TextProperties.js";

// Whole screen: one card with every month.
export function historyScreen(rows_html) {
  return `<div class="card list">${rows_html}</div>`;
}

// One month: name, total and a bar (bar_percent = size compared with the biggest month).
// Tapping it shows or hides the payments of that month (detail_html).
export function historyRow(month, month_name, total_text, bar_percent, detail_html) {
  return `
    <button class="row history-row" data-month="${month}">
      <span>${month_name}</span>
      <span class="amount">${total_text}</span>
      <span class="bar-track"><div style="width: ${bar_percent}%"></div></span>
    </button>
    ${detail_html}`;
}

// The payments of the opened month.
export function monthDetail(detail_rows_html) {
  return `<div class="month-detail">${detail_rows_html}</div>`;
}

// One payment inside the opened month.
export function detailRow(service_name, date_text, amount_text) {
  return `
    <div class="detail-row">
      <span>${escapeHtml(service_name)}</span>
      <span class="muted">${date_text}</span>
      <span class="amount">${amount_text}</span>
    </div>`;
}

// Shown when there are no payments yet.
export function emptyHistoryMessage() {
  return `<p class="muted">${getText("history.empty")}</p>`;
}

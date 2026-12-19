// views/HistoryView.js: the "Histórico" screen.
// Shows the total paid in every month, newest first, with a bar to compare.
// Tapping a month shows what was paid in it.

import { load } from "../Storage.js";
import {
  getHistory,
  getMonthName,
  getMonthPayments,
  formatMoney,
} from "../Calculations.js";
import { getText } from "../TextProperties.js";
import {
  historyScreen,
  historyRow,
  monthDetail,
  detailRow,
  emptyHistoryMessage,
} from "../templates/HistoryTemplates.js";

// The month opened to show its payments ("2026-12"), or null.
let opened_month = null;

// Draws the screen inside screen_element (the <main> of index.html).
export function render(screen_element) {
  const data = load();
  const history = getHistory(data);

  if (!history.length) {
    screen_element.innerHTML = historyScreen(emptyHistoryMessage());
    return;
  }

  // The biggest month fills the whole bar; the others are a percentage of it.
  const biggest_total = Math.max(
    ...history.map((month_total) => month_total.total),
  );

  const rows_html = history
    .map((month_total) => {
      const bar_percent = biggest_total
        ? Math.round((month_total.total / biggest_total) * 100)
        : 0;
      const detail_html =
        month_total.month === opened_month
          ? buildDetail(data, month_total.month)
          : "";
      return historyRow(
        month_total.month,
        getMonthName(month_total.month),
        formatMoney(month_total.total),
        bar_percent,
        detail_html,
      );
    })
    .join("");

  screen_element.innerHTML = historyScreen(rows_html);

  // ---- Taps: open or close a month ----
  screen_element.querySelectorAll(".history-row").forEach((month_row) =>
    month_row.addEventListener("click", () => {
      opened_month =
        opened_month === month_row.dataset.month
          ? null
          : month_row.dataset.month;
      render(screen_element);
    }),
  );
}

// The list of payments of one month.
function buildDetail(data, month) {
  const detail_rows_html = getMonthPayments(data, month)
    .map((month_payment) => {
      const service_name =
        month_payment.name || getText("history.deleted_service");
      const [, paid_month, paid_day] = month_payment.paidAt.split("-");
      const date_text = getText("history.payment_date", paid_day, paid_month);
      return detailRow(
        service_name,
        date_text,
        formatMoney(month_payment.amount),
      );
    })
    .join("");
  return monthDetail(detail_rows_html);
}

// views/HistoryView.js: the "Histórico" screen.
// Shows the total paid in every month, newest first, with a bar to compare.
// Tapping a month shows what was paid in it.

import { load } from "../Storage.js";
import {
  getHistory,
  getMonthName,
  getMonthPayments,
  getMonthReceipts,
  getDayAndMonth,
  formatMoney,
} from "../Calculations.js";
import { getText } from "../TextProperties.js";
import {
  historyScreen,
  historyRow,
  monthDetail,
  detailRow,
  receiptRow,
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
      const main_name =
        month_payment.name || getText("history.deleted_service");
      // "Seguro casa · 1.ª prestação" for a payment of a subservice
      const service_name = month_payment.subserviceName
        ? getText(
            "common.subservice_name",
            main_name,
            month_payment.subserviceName,
          )
        : main_name;
      const paid_date = getDayAndMonth(month_payment.paidAt);
      const date_text = getText(
        "history.payment_date",
        paid_date.day,
        paid_date.month,
      );
      return detailRow(
        service_name,
        date_text,
        formatMoney(month_payment.amount),
      );
    })
    .join("");

  // Who paid you back, and who still owes you, for shared services
  const receipt_rows_html = getMonthReceipts(data, month)
    .map((month_receipt) => {
      const service_name =
        month_receipt.name || getText("history.deleted_service");
      const name = getText(
        "common.subservice_name",
        service_name,
        month_receipt.memberName,
      );
      if (!month_receipt.receivedAt) {
        return receiptRow(
          name,
          getText("history.owed"),
          formatMoney(month_receipt.amount),
          true,
        );
      }
      const received_date = getDayAndMonth(month_receipt.receivedAt);
      return receiptRow(
        name,
        getText(
          "history.received_date",
          received_date.day,
          received_date.month,
        ),
        getText("history.received_amount", formatMoney(month_receipt.amount)),
        false,
      );
    })
    .join("");
  return monthDetail(detail_rows_html + receipt_rows_html);
}

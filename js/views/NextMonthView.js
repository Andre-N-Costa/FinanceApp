// views/NextMonthView.js: the "Próximo mês" screen.
// Shows what you are expected to pay next month: for each service,
// the last amount you paid (or its usual amount if never paid).

import { load } from "../Storage.js";
import {
  getMonthKey,
  addMonths,
  getMonthName,
  getNextMonthEstimate,
  formatMoney,
} from "../Calculations.js";
import { getText } from "../TextProperties.js";
import {
  nextMonthScreen,
  nextMonthRow,
  emptyNextMonthMessage,
} from "../templates/NextMonthTemplates.js";

// Draws the screen inside screen_element (the <main> of index.html).
export function render(screen_element) {
  const data = load();
  const next_month = addMonths(getMonthKey(), 1);
  const estimate = getNextMonthEstimate(data);

  const rows_html = estimate.rows.length
    ? estimate.rows.map((row) => buildServiceRows(row)).join("")
    : emptyNextMonthMessage();

  screen_element.innerHTML = nextMonthScreen(
    getMonthName(next_month),
    formatMoney(estimate.total),
    rows_html,
    estimate.realTotal !== estimate.total
      ? formatMoney(estimate.realTotal)
      : "",
  );
}

// A normal service is one line. A service with subservices has a title line
// with its total, and one line per payment below it.
// A shared service also gets a last line with what it really costs you.
function buildServiceRows(row) {
  const real_cost_html = row.shares
    ? nextMonthRow(
        getText("next.real_cost"),
        getText("next.shares", formatMoney(row.shares)),
        formatMoney(row.amount - row.shares),
        false,
        "sub_row real_cost_row",
      )
    : "";
  return buildPaymentRows(row) + real_cost_html;
}

// One line for a normal service, or a title line + one line per subservice.
function buildPaymentRows(row) {
  if (row.parts.length === 1) {
    return nextMonthRow(
      row.service.name,
      getText("next.due_day", row.parts[0].subservice.dueDay),
      formatMoney(row.amount),
      row.changed,
      "",
    );
  }

  const group_html = nextMonthRow(
    row.service.name,
    getText("next.subservices_count", row.parts.length),
    formatMoney(row.amount),
    false,
    "group_row",
  );
  const parts_html = row.parts
    .map((part) =>
      nextMonthRow(
        part.subservice.name,
        getText("next.due_day", part.subservice.dueDay),
        formatMoney(part.amount),
        part.changed,
        "sub_row",
      ),
    )
    .join("");
  return group_html + parts_html;
}

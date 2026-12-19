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
    ? estimate.rows
        .map((row) =>
          nextMonthRow(
            row.service.name,
            row.service.dueDay,
            formatMoney(row.amount),
            row.changed,
          ),
        )
        .join("")
    : emptyNextMonthMessage();

  screen_element.innerHTML = nextMonthScreen(
    getMonthName(next_month),
    formatMoney(estimate.total),
    rows_html,
  );
}

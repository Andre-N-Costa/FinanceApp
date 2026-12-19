// templates/ServicesTemplates.js: the HTML of the "Serviços" screen.
// Each function receives ready-to-show values and returns HTML text.
// No data, no math, no taps here: that is done in views/ServicesView.js.
// Texts come from texts/Text_pt.properties through getText().

import { escapeHtml } from "../HtmlHelpers.js";
import { getText } from "../TextProperties.js";

// Whole screen: the list card, and below it either the form
// or the "add" button plus the backup card.
export function servicesScreen(services_list_html, form_html) {
  return `
    <div class="card list">${services_list_html}</div>
    ${form_html || `<button class="primary" id="add">${getText("services.add")}</button>${backupCard()}${deleteDataCard()}`}
  `;
}

// Export/Import buttons. The hidden file input opens the file picker.
function backupCard() {
  return `
    <div class="card backup">
      <h2>${getText("backup.title")}</h2>
      <p class="muted">${getText("backup.explanation")}</p>
      <button class="secondary" type="button" id="export">${getText("backup.export")}</button>
      <button class="secondary" type="button" id="import">${getText("backup.import")}</button>
      <input type="file" id="import-file" accept=".json,application/json" hidden>
    </div>
  `;
}

// Delete data button.
function backupCard() {
  return `
    <div class="card delete_data">
      <h2>${getText("backup.title")}</h2>
      <p class="muted">${getText("backup.explanation")}</p>
      <button class="secondary" type="button" id="export">${getText("backup.export")}</button>
      <button class="secondary" type="button" id="import">${getText("backup.import")}</button>
      <input type="file" id="import-file" accept=".json,application/json" hidden>
    </div>
  `;
}

// One service in the list. Tapping it opens the form.
export function serviceRow(service_id, name, due_day, amount_text, is_direct_debit) {
  return `
    <button class="row" data-id="${service_id}">
      <span>${escapeHtml(name)}</span>
      <span class="muted">${getText("services.due_day", due_day)}</span>
      <span class="amount">${amount_text}</span>
      ${is_direct_debit ? `<span class="badge direct_debit">${getText("common.direct_debit_short")}</span>` : ""}
    </button>`;
}

// Shown instead of the list when there are no services yet.
export function emptyServicesMessage() {
  return `<p class="muted">${getText("services.empty")}</p>`;
}

// The add/edit form. The amount field is filled in by AmountInput.js.
export function serviceForm(is_new, name, due_day, is_direct_debit) {
  return `
    <form class="card">
      <h2>${getText(is_new ? "services.new_title" : "services.edit_title")}</h2>
      <label>${getText("services.name_label")}
        <input name="name" value="${escapeHtml(name)}" placeholder="${getText("services.name_placeholder")}" required>
      </label>
      <label>${getText("services.amount_label")}
        <input name="amount" class="amount-input">
      </label>
      <label>${getText("services.day_label")}
        <input name="day" type="number" inputmode="numeric" min="1" max="31" value="${due_day}" placeholder="${getText("services.day_placeholder")}" required>
      </label>
      <label class="switch-row">
        <span>${getText("services.direct_debit_label")}</span>
        <input name="direct_debit" type="checkbox" ${is_direct_debit ? "checked" : ""}>
      </label>
      <button class="primary" type="submit">${getText("common.save")}</button>
      <button class="secondary" type="button" id="cancel">${getText("common.cancel")}</button>
      ${is_new ? "" : `<button class="danger" type="button" id="delete">${getText("services.delete")}</button>`}
    </form>
  `;
}

// templates/ServicesTemplates.js: the HTML of the "Serviços" screen.
// Each function receives ready-to-show values and returns HTML text.
// No data, no math, no taps here: that is done in views/ServicesView.js.
// Texts come from texts/Text_pt.properties through getText().

import { escapeHtml } from "../HtmlHelpers.js";
import { getText } from "../TextProperties.js";

// Whole screen: the list card, and below it either the form
// or the "add" button. (Backup and delete data are in the Definições screen.)
export function servicesScreen(services_list_html, form_html) {
  return `
    <div class="card list">${services_list_html}</div>
    ${form_html || `<button class="primary" id="add">${getText("services.add")}</button>`}
  `;
}

// One service in the list. Tapping it opens the form.
// Same 2-line layout as the other lists (see "List rows" in styles.css):
//   name ............ amount
//   days ............ badge
// days_text: "dia 5", or "2 pagamentos (dias 5, 20)" for a service with subservices.
// is_shared: shows the "Partilhado" badge (someone pays you back part of it).
export function serviceRow(
  service_id,
  name,
  days_text,
  amount_text,
  is_direct_debit,
  is_shared,
) {
  return `
    <button class="row" data-id="${service_id}">
      <span class="row_main">
        <span class="row_line">
          <span class="row_title">${escapeHtml(name)}</span>
          <span class="amount">${amount_text}</span>
        </span>
        <span class="row_line row_subtitle">
          <span>${days_text}</span>
          <span class="badges">
            ${is_shared ? `<span class="badge shared">${getText("common.shared_short")}</span>` : ""}
            ${is_direct_debit ? `<span class="badge direct_debit">${getText("common.direct_debit_short")}</span>` : ""}
          </span>
        </span>
      </span>
    </button>`;
}

// Shown instead of the list when there are no services yet.
export function emptyServicesMessage() {
  return `<p class="muted">${getText("services.empty")}</p>`;
}

// The add/edit form. subservices_html = one subserviceFields() per payment,
// members_html = one memberFields() per person who pays you back.
// The amount fields are filled in by AmountInput.js.
export function serviceForm(
  is_new,
  name,
  is_direct_debit,
  subservices_html,
  members_html,
) {
  return `
    <form class="card">
      <h2>${getText(is_new ? "services.new_title" : "services.edit_title")}</h2>
      <label>${getText("services.name_label")}
        <input name="name" value="${escapeHtml(name)}" placeholder="${getText("services.name_placeholder")}" required>
      </label>
      <div class="subservice_list">${subservices_html}</div>
      <button class="secondary" type="button" id="add_subservice">${getText("services.add_subservice")}</button>
      <div class="member_list">${members_html}</div>
      <button class="secondary" type="button" id="add_member">${getText("services.add_member")}</button>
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

// The fields of one payment (subservice) inside the form.
// subservice_id is "" for a new one.
// When the service has only ONE payment, the title, the description and the
// remove button are hidden by styles.css, so the form looks like a normal service.
export function subserviceFields(subservice_id, name, due_day) {
  return `
    <fieldset class="subservice" data-id="${subservice_id}">
      <div class="subservice_extra subservice_header">
        <span class="subservice_title">${getText("services.subservice_title")}</span>
        <button class="remove_subservice" type="button">${getText("services.remove_subservice")}</button>
      </div>
      <label class="subservice_extra">${getText("services.subservice_name_label")}
        <input name="subservice_name" value="${escapeHtml(name)}" placeholder="${getText("services.subservice_name_placeholder")}">
      </label>
      <label>${getText("services.amount_label")}
        <input name="subservice_amount" class="amount-input">
      </label>
      <label>${getText("services.day_label")}
        <input name="subservice_day" type="number" inputmode="numeric" min="1" max="31" value="${due_day}" placeholder="${getText("services.day_placeholder")}" required>
      </label>
    </fieldset>`;
}

// The fields of one person who pays you back part of the service.
// member_id is "" for a new one.
export function memberFields(member_id, name) {
  return `
    <fieldset class="member" data-id="${member_id}">
      <div class="member_header">
        <span class="member_title">${getText("services.member_title")}</span>
        <button class="remove_member" type="button">${getText("services.remove_member")}</button>
      </div>
      <label>${getText("services.member_name_label")}
        <input name="member_name" value="${escapeHtml(name)}" placeholder="${getText("services.member_name_placeholder")}">
      </label>
      <label>${getText("services.member_share_label")}
        <input name="member_share" class="amount-input">
      </label>
    </fieldset>`;
}

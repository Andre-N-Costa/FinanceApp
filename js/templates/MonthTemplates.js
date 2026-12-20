// templates/MonthTemplates.js: the HTML of the "Este mês" screen.
// Each function receives ready-to-show values and returns HTML text.
// No data, no math, no taps here: that is done in views/MonthView.js.
// Texts come from texts/Text_pt.properties through getText().

import { escapeHtml } from "../HtmlHelpers.js";
import { getText } from "../TextProperties.js";

// Whole screen: month summary, the service cards and (if open) the payment form.
export function monthScreen(header_html, cards_html, form_html) {
  return `
    ${header_html}
    <div class="month_cards">${cards_html}</div>
    ${form_html}
  `;
}

// Top card: month name with arrows and the totals side by side.
//   <      Dezembro 2026      >
//   806,48 €   180,60 €   3,00 €
//     pago      falta    por receber
// to_receive_text: "" when there are no shared services (the 3rd total is hidden).
export function monthHeader(month_name, paid_text, missing_text, is_missing, to_receive_text) {
  return `
    <div class="card month_summary">
      <div class="month-nav">
        <button id="previous-month" aria-label="${getText("month.previous")}">&lsaquo;</button>
        <strong>${month_name}</strong>
        <button id="next-month" aria-label="${getText("month.next")}">&rsaquo;</button>
      </div>
      <div class="month_totals">
        ${monthTotal(paid_text, getText("month.paid_label"), "")}
        ${monthTotal(missing_text, getText("month.missing_label"), is_missing ? "late" : "")}
        ${to_receive_text ? monthTotal(to_receive_text, getText("month.to_receive"), "") : ""}
      </div>
    </div>
  `;
}

// One total of the top card: the value with its label below.
function monthTotal(value_text, label_text, value_class) {
  return `
    <div class="month_total">
      <strong class="amount ${value_class}">${value_text}</strong>
      <span class="muted">${label_text}</span>
    </div>`;
}

// The coloured label at the top of a card.
//   status_class: "paid" (green), "late" (red) or "due" (orange)
function statusChip(status_text, status_class) {
  return `<span class="chip ${status_class}">${status_text}</span>`;
}

// "Débito direto" in small letters at the top right of a card ("" when not).
function directDebitLabel(is_direct_debit) {
  return is_direct_debit ? `<span class="direct_debit_label">${getText("common.direct_debit_short")}</span>` : "";
}

// Small card: a service with one payment and nobody paying you back.
// Tapping it opens the payment form.
//   [atrasado (dia 10)]
//   Luz
//   48,20 €
export function smallCard(service_id, subservice_id, name, amount_text, status_text, status_class, is_direct_debit) {
  return `
    <button class="month_card ${status_class}" data-id="${service_id}" data-sub="${subservice_id}">
      <span class="card_top">${statusChip(status_text, status_class)}${directDebitLabel(is_direct_debit)}</span>
      <span class="card_name">${escapeHtml(name)}</span>
      <span class="card_amount amount">${amount_text}</span>
    </button>`;
}

// Wide card: a service with more than one payment, or with people who pay you back.
//   [1 de 2 pagos]                Débito direto
//   Seguro casa                      205,00 €
//   [1.ª ✓ 102,50 €] [2.ª · dia 28 · 102,50 €]
// pay_attributes: 'data-id=".." data-sub=".."' when the service has one payment,
//   so tapping the title opens its form; "" when each payment has its own button.
// parts_html: the payment buttons (partButton), "" for one payment.
// members_html: the people (memberButton + realCostLine), "" for a normal service.
export function wideCard(name, amount_text, status_text, status_class, is_direct_debit, pay_attributes, parts_html, members_html) {
  const title_tag = pay_attributes ? "button" : "div";
  return `
    <div class="month_card wide ${status_class}">
      <${title_tag} class="card_title" ${pay_attributes}>
        <span class="card_top">${statusChip(status_text, status_class)}${directDebitLabel(is_direct_debit)}</span>
        <span class="card_line">
          <span class="card_name">${escapeHtml(name)}</span>
          <span class="card_amount amount">${amount_text}</span>
        </span>
      </${title_tag}>
      ${parts_html ? `<div class="card_parts">${parts_html}</div>` : ""}
      ${members_html}
    </div>`;
}

// One payment of a service with subservices. Tapping it opens the payment form.
//   1.ª prestação ✓ 102,50 €        (paid)
//   2.ª prestação · vence dia 28 · 102,50 €
export function partButton(service_id, subservice_id, name, status_text, amount_text, status_class) {
  return `
    <button class="card_part ${status_class}" data-id="${service_id}" data-sub="${subservice_id}">
      <span class="part_name">${escapeHtml(name)}</span>
      <span class="part_status">${status_text}</span>
      <span class="amount">${amount_text}</span>
    </button>`;
}

// One person who pays you back part of a shared service. Tapping it marks
// (or unmarks) that they gave you their share this month.
//   (✓ Ana  3,00 €)   filled when received
export function memberButton(service_id, member_id, name, is_received, amount_text) {
  return `
    <button class="card_member ${is_received ? "received" : ""}" data-id="${service_id}" data-member="${member_id}">
      ${is_received ? "&#10003; " : ""}${escapeHtml(name)} · <span class="amount">${amount_text}</span>
    </button>`;
}

// The people of a shared service, side by side, and what it really costs you.
//   (✓ Ana 3,00 €) (Rui 3,00 €)
//   O teu custo real 11,99 € · falta receber 3,00 €
export function membersBlock(member_buttons_html, real_cost_text, missing_text) {
  return `
    <div class="card_members">${member_buttons_html}</div>
    <div class="card_real_cost">
      ${getText("month.real_cost")} <strong class="amount">${real_cost_text}</strong> · ${missing_text}
    </div>`;
}

// Shown instead of the cards when there are no services yet.
export function emptyMonthMessage() {
  return `<p class="card muted">${getText("month.empty")}</p>`;
}

// The form to pay, or to edit/undo a payment. The amount is filled in by AmountInput.js.
// payment_name: "Renda", or "Seguro casa · 1.ª prestação" for a subservice.
export function paymentForm(payment_name, is_paid) {
  const title_key = is_paid ? "month.edit_payment_title" : "month.pay_title";
  return `
    <form class="card">
      <h2>${getText(title_key, escapeHtml(payment_name))}</h2>
      <label>${getText("month.amount_label")}
        <input name="amount" class="amount-input">
      </label>
      <button class="primary" type="submit">${getText(is_paid ? "common.save" : "month.confirm")}</button>
      <button class="secondary" type="button" id="cancel">${getText("common.cancel")}</button>
      ${is_paid ? `<button class="danger" type="button" id="unmark">${getText("month.unmark")}</button>` : ""}
    </form>
  `;
}

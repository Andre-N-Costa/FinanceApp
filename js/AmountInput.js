// AmountInput.js: "ATM-style" money field.
// You only type digits. Each new digit enters on the right as cents:
//
//   type 1  ->  0,01
//   type 2  ->  0,12
//   type 5  ->  1,25
//   type 0  -> 12,50
//   delete  ->  1,25
//
// Internally the value is kept in cents (a whole number), which avoids
// rounding errors like 0.1 + 0.2 = 0.30000000000000004.

import { getText } from "./TextProperties.js";

const max_digits = 9; // up to 9 999 999,99 €

// Turns a normal <input> into an ATM-style amount field.
// initial_amount is in euros (e.g. 13.99), or empty for a new value.
export function setupAmountInput(amount_input, initial_amount) {
  amount_input.inputMode = "numeric"; // iPhone shows the digits-only keyboard
  amount_input.autocomplete = "off";

  const initial_cents = initial_amount === "" || initial_amount == null ? 0 : Math.round(Number(initial_amount) * 100);
  showCents(amount_input, initial_cents);

  // The "input" event fires after every key on any keyboard (also on iPhone).
  // We keep only the digits that are in the field and read them as cents.
  amount_input.addEventListener("input", () => {
    const digits = keepOnlyDigits(amount_input.value).slice(-max_digits); // the last 9 digits
    showCents(amount_input, Number(digits || 0));
  });

  // Keep the cursor at the end, so new digits always go on the right.
  const moveCursorToEnd = () => {
    const text_length = amount_input.value.length;
    amount_input.setSelectionRange(text_length, text_length);
  };
  amount_input.addEventListener("focus", () => setTimeout(moveCursorToEnd, 0));
  amount_input.addEventListener("click", moveCursorToEnd);
}

// "12,50 €" -> "1250": throws away everything that is not 0-9.
function keepOnlyDigits(text) {
  const all_characters = text.split("");
  const digit_characters = all_characters.filter((character) => "0123456789".includes(character));
  return digit_characters.join("");
}

// Reads the field and returns the amount in euros (e.g. 12.5).
export function readAmount(amount_input) {
  return Number(amount_input.dataset.cents || 0) / 100;
}

// Saves the cents in the field and shows them as "12,50".
function showCents(amount_input, cents) {
  amount_input.dataset.cents = String(cents);
  amount_input.value = (cents / 100).toLocaleString(getText("common.locale"), {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

// templates/AppTemplates.js: HTML used by App.js.

import { getText } from "../TextProperties.js";

// Shown on tabs that do not have a screen yet.
export function placeholderScreen(tab_title) {
  return `<div class="card">${getText("app.placeholder", tab_title)}</div>`;
}

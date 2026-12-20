// templates/SettingsTemplates.js: the HTML of the "Definições" screen.
// Each function receives ready-to-show values and returns HTML text.
// No data, no taps here: that is done in views/SettingsView.js.

import { getText } from "../TextProperties.js";

// Whole screen: appearance, language, backup and delete data.
export function settingsScreen(
  theme_buttons_html,
  color_buttons_html,
  language_buttons_html,
) {
  return `
    <div class="card settings">
      <h2>${getText("settings.appearance_title")}</h2>
      <p class="muted">${getText("settings.theme_label")}</p>
      <div class="segmented">${theme_buttons_html}</div>
      <p class="muted">${getText("settings.color_label")}</p>
      <div class="color_choices">${color_buttons_html}</div>
    </div>
    <div class="card settings">
      <h2>${getText("settings.language_title")}</h2>
      <div class="segmented">${language_buttons_html}</div>
    </div>
    ${backupCard()}
    ${deleteDataCard()}
    ${versionFooter()}
  `;
}

// One option of a segmented control (theme or language).
export function optionButton(setting_name, setting_value, label, is_active) {
  return `<button type="button" class="${is_active ? "active" : ""}" data-setting="${setting_name}" data-value="${setting_value}">${label}</button>`;
}

// One round colour to choose from. The tick shows the chosen one.
export function colorButton(color_name, color_value, is_active) {
  return `
    <button type="button" class="color_choice ${is_active ? "active" : ""}" data-setting="accentColor" data-value="${color_name}"
      style="background: ${color_value}" aria-label="${getText(`settings.color_${color_name}`)}">${is_active ? "✓" : ""}</button>`;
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

// Small grey line at the bottom with the app version (from js/Version.js).
function versionFooter() {
  return `
    <footer class="app_version">
      <p>${getText("app.name")}</p>
      <p>${getText("settings.version", self.app_version)}</p>
    </footer>
  `;
}

// "Delete all data" button, in red because it cannot be undone.
function deleteDataCard() {
  return `
    <div class="card delete_data">
      <h2>${getText("delete_data.title")}</h2>
      <p class="muted">${getText("delete_data.explanation")}</p>
      <button class="danger" type="button" id="delete_data">${getText("delete_data.button")}</button>
    </div>
  `;
}

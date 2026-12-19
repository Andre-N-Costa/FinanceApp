// views/SettingsView.js: the "Definições" screen.
// Theme, colour and language, plus the backup and delete data cards.
// Settings are changed only through Settings.js, data only through Storage.js.

import { deleteAllData } from "../Storage.js";
import { getText } from "../TextProperties.js";
import { exportBackupFile, importBackupFile } from "../Backup.js";
import {
  loadSettings,
  saveSetting,
  accent_colors,
  themes,
  languages,
} from "../Settings.js";
import {
  settingsScreen,
  optionButton,
  colorButton,
} from "../templates/SettingsTemplates.js";

// Draws the screen inside screen_element (its <section> in index.html).
export function render(screen_element) {
  const settings = loadSettings();

  const theme_buttons_html = themes
    .map((theme) =>
      optionButton(
        "theme",
        theme,
        getText(`settings.theme_${theme}`),
        theme === settings.theme,
      ),
    )
    .join("");

  const color_buttons_html = Object.entries(accent_colors)
    .map(([color_name, color_value]) =>
      colorButton(color_name, color_value, color_name === settings.accentColor),
    )
    .join("");

  // Each language is written in its own language, so you can always find yours
  const language_buttons_html = languages
    .map((language) =>
      optionButton(
        "language",
        language,
        getText(`settings.language_${language}`),
        language === settings.language,
      ),
    )
    .join("");

  screen_element.innerHTML = settingsScreen(
    theme_buttons_html,
    color_buttons_html,
    language_buttons_html,
  );

  // ---- Taps ----

  screen_element.querySelectorAll("[data-setting]").forEach((setting_button) =>
    setting_button.addEventListener("click", () => {
      const { setting, value } = setting_button.dataset;
      saveSetting(setting, value);

      // A new language needs every text again: reloading the page is the simplest way
      if (setting === "language") location.reload();
      else render(screen_element);
    }),
  );

  setupBackupButtons(screen_element);
  setupDeleteDataButton(screen_element);
}

// Export/Import buttons.
function setupBackupButtons(screen_element) {
  screen_element
    .querySelector("#export")
    .addEventListener("click", async () => {
      try {
        await exportBackupFile();
      } catch (export_error) {
        alert(getText("backup.export_error"));
      }
    });

  // "Importar" opens the hidden file picker; choosing a file fires "change".
  const import_file_input = screen_element.querySelector("#import-file");
  screen_element
    .querySelector("#import")
    .addEventListener("click", () => import_file_input.click());

  import_file_input.addEventListener("change", async () => {
    const chosen_file = import_file_input.files[0];
    if (!chosen_file || !confirm(getText("backup.import_confirm"))) return;
    try {
      await importBackupFile(chosen_file);
      alert(getText("backup.import_done"));
    } catch (import_error) {
      alert(getText("backup.invalid_file"));
    }
  });
}

// Delete data button.
function setupDeleteDataButton(screen_element) {
  screen_element.querySelector("#delete_data").addEventListener("click", () => {
    // Stop here if the user cancels
    if (!confirm(getText("delete_data.confirm"))) return;

    try {
      deleteAllData();
      alert(getText("delete_data.done"));
    } catch (delete_error) {
      alert(getText("delete_data.error"));
    }
  });
}

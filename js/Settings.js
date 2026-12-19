// Settings.js: the app settings (theme, colour and language).
// They are kept in localStorage, apart from the services and payments,
// so "Apagar dados" and "Importar dados" never change them.
//
//   { theme: "auto" | "light" | "dark", accentColor: "blue", language: "pt" }

const settings_key = "financeapp-settings";

const default_settings = { theme: "auto", accentColor: "blue", language: "pt" };

// The colours you can choose. The name is also the text key
// (settings.color_<name>) and the value is the colour itself.
export const accent_colors = {
  blue: "#0a84ff",
  green: "#34c759",
  purple: "#5e5ce6",
  orange: "#ff9f0a",
  pink: "#ff2d55",
  teal: "#30b0c7",
};

export const themes = ["auto", "light", "dark"];
export const languages = ["pt", "en"];

// Reads the saved settings. Anything never saved uses its default.
export function loadSettings() {
  const saved_text = localStorage.getItem(settings_key);
  const saved_settings = saved_text ? JSON.parse(saved_text) : {};
  return { ...default_settings, ...saved_settings };
}

// Changes one setting (e.g. saveSetting("theme", "dark")) and applies it.
export function saveSetting(setting_name, setting_value) {
  const settings = loadSettings();
  settings[setting_name] = setting_value;
  localStorage.setItem(settings_key, JSON.stringify(settings));
  applySettings();
}

// Puts the theme and colour on the page:
//   <html data-theme="dark">  -> styles.css picks the dark colours
//   --accent                  -> every blue thing in styles.css uses it
export function applySettings() {
  const settings = loadSettings();
  const page_element = document.documentElement;
  page_element.dataset.theme = settings.theme;
  page_element.style.setProperty(
    "--accent",
    accent_colors[settings.accentColor] || accent_colors.blue,
  );
}

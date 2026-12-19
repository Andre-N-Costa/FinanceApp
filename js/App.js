// App.js: starts the app and switches between the 5 tabs.
// Each tab has a view file in js/views/ that draws its screen.
//
// The 5 screens sit side by side in <main id="screens">:
//   tap a pill      -> slide to that screen
//   swipe a screen  -> the matching pill lights up
// The pill follows the swipe in real time; the screen is redrawn when it stops.

import { loadTextProperties, getText } from "./TextProperties.js";
import * as month_view from "./views/MonthView.js";
import * as next_month_view from "./views/NextMonthView.js";
import * as history_view from "./views/HistoryView.js";
import * as services_view from "./views/ServicesView.js";
import * as settings_view from "./views/SettingsView.js";
import { loadSettings, applySettings } from "./Settings.js";

// title_key = the key of the tab's title in texts/Text_pt.properties
// The order here is the order of the screens from left to right.
const tabs = {
  month: { title_key: "tab.month", view: month_view },
  next: { title_key: "tab.next", view: next_month_view },
  history: { title_key: "tab.history", view: history_view },
  services: { title_key: "tab.services", view: services_view },
  settings: { title_key: "tab.settings", view: settings_view },
};
const tab_names = Object.keys(tabs);

const screens_element = document.getElementById("screens");
const title_element = document.getElementById("title");
const tab_buttons = document.querySelectorAll(".tabs button");

let active_tab_name = null; // the tab whose pill is lit
let drawn_tab_name = null; // the tab whose screen was last redrawn
let scroll_timer = null;
let is_pill_scroll = false; // true while the screens slide after a pill tap

// The <section> where a tab's screen is drawn.
function getScreenElement(tab_name) {
  return screens_element.querySelector(`.screen[data-tab="${tab_name}"]`);
}

// Lights up the pill and changes the title. Cheap, so it runs
// in real time while you swipe or as soon as you tap a pill.
function highlightTab(tab_name) {
  if (tab_name === active_tab_name) return;
  active_tab_name = tab_name;
  title_element.textContent = getText(tabs[tab_name].title_key);

  // Highlight the pill, and scroll the pill row so it is visible
  tab_buttons.forEach((tab_button) => {
    const is_active = tab_button.dataset.tab === tab_name;
    tab_button.classList.toggle("active", is_active);
    if (is_active)
      tab_button.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
        inline: "center",
      });
  });
}

// Redraws the screen of tab_name, so a change made on another screen
// (e.g. a new service) shows up when you arrive. Runs once the swipe stops.
function drawTab(tab_name) {
  if (tab_name === drawn_tab_name) return;
  drawn_tab_name = tab_name;
  refreshTab();
}

// Redraws the current drawn screen
function refreshTab() {
  tabs[drawn_tab_name].view.render(getScreenElement(drawn_tab_name));
}

// The tab whose screen fills most of the view right now.
function getVisibleTabName() {
  const tab_index = Math.round(
    screens_element.scrollLeft / screens_element.clientWidth,
  );
  return tab_names[tab_index];
}

// Tapping a pill lights it up at once and slides the screens to that tab.
function scrollToTab(tab_name) {
  if (tab_name === getVisibleTabName()) return; // already there
  is_pill_scroll = true;
  highlightTab(tab_name);
  const tab_index = tab_names.indexOf(tab_name);
  screens_element.scrollTo({
    left: tab_index * screens_element.clientWidth,
    behavior: "smooth",
  });
}

// While swiping, "scroll" fires many times:
//   every time  -> update the pill and title (real time)
//   when it stops (no scroll for 100 ms) -> redraw the screen in view
function onScreensScroll() {
  // During a pill tap the screens pass over other tabs: don't light those up
  if (!is_pill_scroll) highlightTab(getVisibleTabName());

  clearTimeout(scroll_timer);
  scroll_timer = setTimeout(() => {
    is_pill_scroll = false;
    const visible_tab_name = getVisibleTabName();
    highlightTab(visible_tab_name);
    drawTab(visible_tab_name);
  }, 100);
}

// Fills every element of index.html that has data-text="key" with its text.
function fillPageTexts() {
  document.querySelectorAll("[data-text]").forEach((text_element) => {
    text_element.textContent = getText(text_element.dataset.text);
  });
}

async function startApp() {
  applySettings(); // theme and colour, before anything is drawn
  const settings = loadSettings();
  await loadTextProperties(settings.language); // texts first, then draw
  document.documentElement.lang = getText("common.locale");
  fillPageTexts();

  // Draw every screen once, so the next one is already there while swiping
  tab_names.forEach((tab_name) =>
    tabs[tab_name].view.render(getScreenElement(tab_name)),
  );

  tab_buttons.forEach((tab_button) =>
    tab_button.addEventListener("click", () =>
      scrollToTab(tab_button.dataset.tab),
    ),
  );
  screens_element.addEventListener("scroll", onScreensScroll);

  // First screen when the app opens
  highlightTab("month");
  drawn_tab_name = "month";

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      refreshTab();
    }
  });
}

startApp();

// Lets the app open without internet (see ServiceWorker.js).
// Only works on https (GitHub Pages) or localhost (Live Server).
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("./ServiceWorker.js");
}

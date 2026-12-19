// App.js: starts the app and switches between the 4 tabs.
// Each tab has a view file in js/views/ that draws its screen.
// Tabs without a view yet show a placeholder.

import { loadTextProperties, getText } from "./TextProperties.js";
import * as month_view from "./views/MonthView.js";
import * as next_month_view from "./views/NextMonthView.js";
import * as history_view from "./views/HistoryView.js";
import * as services_view from "./views/ServicesView.js";
import { placeholderScreen } from "./templates/AppTemplates.js";

// title_key = the key of the tab's title in texts/Text_pt.properties
const tabs = {
  month:    { title_key: "tab.month",    view: month_view },
  next:     { title_key: "tab.next",     view: next_month_view },
  history:  { title_key: "tab.history",  view: history_view },
  services: { title_key: "tab.services", view: services_view },
};

const screen_element = document.getElementById("view");
const title_element = document.getElementById("title");
const tab_buttons = document.querySelectorAll(".tabbar button");

function showTab(tab_name) {
  const tab = tabs[tab_name];
  const tab_title = getText(tab.title_key);
  title_element.textContent = tab_title;

  if (tab.view) {
    tab.view.render(screen_element); // the view draws itself inside <main>
  } else {
    screen_element.innerHTML = placeholderScreen(tab_title);
  }

  // Highlight the tapped tab
  tab_buttons.forEach((tab_button) =>
    tab_button.classList.toggle("active", tab_button.dataset.tab === tab_name)
  );
}

// Fills every element of index.html that has data-text="key" with its text.
function fillPageTexts() {
  document.querySelectorAll("[data-text]").forEach((text_element) => {
    text_element.textContent = getText(text_element.dataset.text);
  });
}

async function startApp() {
  await loadTextProperties("pt"); // texts first, then draw
  fillPageTexts();

  // When a tab is tapped, show its screen
  tab_buttons.forEach((tab_button) =>
    tab_button.addEventListener("click", () => showTab(tab_button.dataset.tab))
  );

  // First screen when the app opens
  showTab("month");
}

startApp();

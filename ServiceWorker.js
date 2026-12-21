// ServiceWorker.js: lets the app open without internet.
// It lives next to index.html so it can serve every file of the app.
//
//   with internet    -> get the newest file from GitHub Pages and keep a copy
//   without internet -> use the copy kept in the cache
//
// When you add a NEW file to the app, add it to app_files below.
// When you publish a change, raise app_version in js/Version.js (3 -> 4):
// cache_version changes with it, so old copies are thrown away.

importScripts("./js/Version.js");
const cache_version = `TrevoFinance-v${self.app_version}`;

const app_files = [
  "./",
  "./index.html",
  "./styles.css",
  "./manifest.json",
  "./icons/icon-180.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./texts/Text_pt.properties",
  "./texts/Text_en.properties",
  "./js/App.js",
  "./js/AmountInput.js",
  "./js/Backup.js",
  "./js/Calculations.js",
  "./js/HtmlHelpers.js",
  "./js/Icons.js",
  "./js/Settings.js",
  "./js/Storage.js",
  "./js/TextProperties.js",
  "./js/Version.js",
  "./js/templates/AppTemplates.js",
  "./js/templates/HistoryTemplates.js",
  "./js/templates/MonthTemplates.js",
  "./js/templates/NextMonthTemplates.js",
  "./js/templates/ServicesTemplates.js",
  "./js/templates/SettingsTemplates.js",
  "./js/views/HistoryView.js",
  "./js/views/MonthView.js",
  "./js/views/NextMonthView.js",
  "./js/views/ServicesView.js",
  "./js/views/SettingsView.js",
];

// 1. Install: the first time, save a copy of every file.
self.addEventListener("install", (install_event) => {
  install_event.waitUntil(
    caches.open(cache_version).then((app_cache) => app_cache.addAll(app_files)),
  );
  self.skipWaiting(); // start working right away
});

// 2. Activate: delete copies from older versions of this file.
self.addEventListener("activate", (activate_event) => {
  activate_event.waitUntil(
    caches
      .keys()
      .then((cache_names) =>
        Promise.all(
          cache_names
            .filter((cache_name) => cache_name !== cache_version)
            .map((old_cache_name) => caches.delete(old_cache_name)),
        ),
      ),
  );
  self.clients.claim();
});

// 3. Fetch: every time the app asks for a file.
// Network first (so you always see the newest version when online),
// the saved copy when there is no internet.
self.addEventListener("fetch", (fetch_event) => {
  if (fetch_event.request.method !== "GET") return;

  fetch_event.respondWith(
    fetch(fetch_event.request)
      .then((network_response) => {
        const response_copy = network_response.clone();
        caches
          .open(cache_version)
          .then((app_cache) =>
            app_cache.put(fetch_event.request, response_copy),
          );
        return network_response;
      })
      .catch(() =>
        caches
          .match(fetch_event.request, { ignoreSearch: true })
          .then(
            (cached_response) =>
              cached_response || caches.match("./index.html"),
          ),
      ),
  );
});

// Version.js: the version of the app, written in ONE place only.
//
//   ServiceWorker.js uses it to name its cache  ->  "TrevoFinance-v3"
//   the "Definições" screen shows it at the bottom ->  "Versão 3"
//
// Every time you publish a change, raise this number (3 -> 4):
// the iPhone then throws away the old copies and the new version shows up.
//
// It is a plain script, not a module, so the service worker can load it too.
// "self" is the page (window) in the app and the worker in ServiceWorker.js.

self.app_version = "3";

# TrevoFinance

A small iPhone app to keep track of everything you pay every month:
what is already paid, what is still missing, and how much next month will cost.

**Open the app:** https://andre-n-costa.github.io/TrevoFinance/

It is a PWA (Progressive Web App): plain HTML, CSS and JavaScript, with no framework
and no build step. All data stays on the phone (`localStorage`), nothing is sent to a server.
The interface is in Portuguese (Portugal) by default, with English as an option.

## Features

| Tab | What it does |
| --- | --- |
| **Este mês** (This month) | Summary on top (paid, still to pay, to receive) and one card per service. Tap a payment to mark it as paid and confirm the amount. Browse previous and next months. Overdue payments are highlighted. |
| **Próximo mês** (Next month) | Estimate of next month, using the last amount paid for each service. Shows price changes and your real cost after shares are paid back. |
| **Histórico** (History) | Every payment month by month, including shares received or still owed. |
| **Serviços** (Services) | Add, edit and delete the services you pay every month (name, usual amount, payment day, direct debit). |
| **Definições** (Settings) | Theme (auto, light, dark), accent colour, language (pt / en), backup, delete all data, and the app version at the bottom. |

### Services in more detail

- **Sub-payments:** one service can have several payments, each with its own description, day and amount
  (e.g. a loan paid in two instalments). Each one is marked as paid on its own.
- **Shared services:** add people who pay you back a share every month. Tap a person to mark their
  share as received. The app shows your real cost (what you pay minus what you get back).
- **Direct debit:** services paid automatically are labelled, so you know you don't need to do anything.

### Backup

Data only lives on the phone. In **Definições** you can export everything to a `.json` file
(keep it in Files or iCloud) and import it again later, on the same or another phone.
Old backups are converted automatically to the current data format.

## Install on the iPhone

1. Open https://andre-n-costa.github.io/TrevoFinance/ in **Safari**.
2. Tap **Share** (the square with the arrow).
3. Tap **Add to Home Screen**.

The app opens full screen, like a normal app, and works without internet
(a service worker keeps a copy of every file).

## Publishing an update

1. Change the files.
2. Raise the version in `js/Version.js` (for example `"3"` to `"4"`).
   This is the only place where the version is written:
   - the service worker uses it to name its cache (`TrevoFinance-v4`), so the iPhone
     throws away the old copies and downloads the new files;
   - the **Definições** screen shows it at the bottom (`Versão 4`), so you can check
     which version the phone is running.
3. If you added a **new file**, add it to `app_files` in `ServiceWorker.js`.
4. If you added **new text**, add the same key to both `texts/Text_pt.properties` and `texts/Text_en.properties`.
5. Upload the files to the `main` branch. GitHub Pages publishes them in a minute or two.
6. On the iPhone, close the app and open it again (sometimes twice) to get the new version.

## Running it on a computer

Open the folder in VS Code and start **Live Server** (right click `index.html` > *Open with Live Server*).
The service worker only works on `https` or `localhost`, so opening `index.html` directly from the disk is not enough.

## File structure

```
TrevoFinance/
├── index.html              Page skeleton: top bar, tab pills, one <section> per screen
├── styles.css              All the styles (light/dark theme, cards, tabs, forms)
├── manifest.json           Name, icons and colours for "Add to Home Screen"
├── ServiceWorker.js        Offline copy of every file (network first, cache when offline)
├── icons/                  App icons (180, 192 and 512 px)
├── texts/
│   ├── Text_pt.properties  Every text shown in the app, in Portuguese (default)
│   └── Text_en.properties  The same keys, in English
└── js/
    ├── Version.js          The app version (one number, used by the service worker and Settings)
    ├── App.js              Starts the app, switches tabs (tap a pill or swipe)
    ├── Storage.js          Reads and saves the data in localStorage, converts old data
    ├── Calculations.js     Totals, estimates, overdue payments, real cost of shared services
    ├── Settings.js         Theme, accent colour and language
    ├── Backup.js           Export and import of the .json backup file
    ├── TextProperties.js   Loads the .properties file and gives getText(key, ...values)
    ├── AmountInput.js      ATM-style money input (digits enter as cents)
    ├── HtmlHelpers.js      Small helpers to build safe HTML
    ├── Icons.js            Small drawings (SVG icons), e.g. the direct debit icon
    ├── views/              One file per screen: computes values and handles taps
    │   ├── MonthView.js
    │   ├── NextMonthView.js
    │   ├── HistoryView.js
    │   ├── ServicesView.js
    │   └── SettingsView.js
    └── templates/          The HTML of each screen (no logic, no data)
        ├── AppTemplates.js
        ├── MonthTemplates.js
        ├── NextMonthTemplates.js
        ├── HistoryTemplates.js
        ├── ServicesTemplates.js
        └── SettingsTemplates.js
```

## Code style

- Variables in `snake_case` with descriptive names (`screen_element`, never `el`).
- Functions in `camelCase`.
- `.js` files in `PascalCase` with specific names (`Calculations.js`, not `calc.js`).
- No HTML strings in the views: markup lives in `js/templates/`.
- No text written in the code: every text comes from `texts/Text_*.properties`.
- Code comments in English.

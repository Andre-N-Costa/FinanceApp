# TrevoFinance: technical architecture

This document explains how the app is built on the inside: the role of each
file, how they connect to each other, and what runs, step by step, when you open
the app or tap something.

> Updated: 20/12/2026 · App version: **7** (`js/Version.js`)
> Every time the app changes, this document is updated in the same step.

Texts in quotes such as "Este mês" or "pago a 05/12" are what the app shows on
screen (in Portuguese); they come from `texts/Text_pt.properties`.

---

## 1. Overview in layers

The app is a PWA (a web page you install on the iPhone) made only with HTML, CSS
and JavaScript, with no frameworks. The code is split into layers, and each layer
only talks to the one below it:

```
 ┌──────────────────────────────────────────────────────────────┐
 │ index.html + styles.css      the "frame": top bar, tabs,     │
 │                              empty screens                   │
 └──────────────────────────────┬───────────────────────────────┘
                                │ loads
 ┌──────────────────────────────▼───────────────────────────────┐
 │ App.js                       startup + navigation between tabs│
 └──────────────────────────────┬───────────────────────────────┘
                                │ calls view.render(screen)
 ┌──────────────────────────────▼───────────────────────────────┐
 │ js/views/*View.js            1 file per screen:              │
 │                              reads data, prepares values,    │
 │                              wires the taps (click/submit)   │
 └───────┬──────────────────┬──────────────────┬────────────────┘
         │ data             │ math             │ HTML
 ┌───────▼───────┐  ┌───────▼────────┐  ┌──────▼────────────────┐
 │ Storage.js    │  │ Calculations.js│  │ js/templates/         │
 │ reads/writes  │  │ only math,     │  │ *Templates.js         │
 │ localStorage  │  │ never saves    │  │ take ready-to-show    │
 └───────────────┘  └────────────────┘  │ text, return HTML     │
                                        └───────────────────────┘

 Used by all:   TextProperties.js (texts)  ·  HtmlHelpers.js (escapeHtml)
                AmountInput.js (amount field)  ·  Icons.js (SVG icons)
 Separate:      Settings.js (theme/colour/language)  ·  Backup.js (export/import)
                Version.js + ServiceWorker.js (version and offline mode)
```

**Golden rule:** everything has exactly one place.

| Question | Where it lives |
|---|---|
| Where is data saved? | Only in `Storage.js` |
| Where is the math done (totals, estimates)? | Only in `Calculations.js` |
| Where is the HTML of each screen? | Only in `js/templates/` |
| Where are the visible texts? | Only in `texts/Text_pt.properties` and `Text_en.properties` |
| Where is the version number? | Only in `js/Version.js` |
| Where are the icons? | Only in `js/Icons.js` |

---

## 2. File map

```
FinanceApp/
├── index.html              frame: top bar, 5 tabs, 5 empty <section>s
├── styles.css              look (colours, cards, light/dark theme)
├── manifest.json           name, icons and colours to install on the iPhone
├── ServiceWorker.js        keeps copies of the files to open without internet
├── icons/                  app icons (180, 192, 512 px)
├── docs/ARCHITECTURE.md    this document
├── texts/
│   ├── Text_pt.properties  every text in Portuguese (default language)
│   └── Text_en.properties  the same texts in English (same keys!)
└── js/
    ├── Version.js          self.app_version = "7"
    ├── App.js              startup and tabs
    ├── Storage.js          data (localStorage "financeapp-data")
    ├── Calculations.js     math, dates, money format
    ├── Settings.js         settings (localStorage "financeapp-settings")
    ├── TextProperties.js   reads the .properties file and provides getText()
    ├── Backup.js           backup file
    ├── AmountInput.js      ATM-style amount field
    ├── HtmlHelpers.js      escapeHtml()
    ├── Icons.js            direct_debit_icon (commented SVG)
    ├── views/
    │   ├── MonthView.js        "Este mês" (this month)
    │   ├── NextMonthView.js    "Próximo mês" (next month)
    │   ├── HistoryView.js      "Histórico" (history)
    │   ├── ServicesView.js     "Serviços" (services)
    │   └── SettingsView.js     "Definições" (settings)
    └── templates/
        ├── AppTemplates.js         (placeholderScreen, no longer used)
        ├── MonthTemplates.js
        ├── NextMonthTemplates.js
        ├── HistoryTemplates.js
        ├── ServicesTemplates.js
        └── SettingsTemplates.js
```

### Who imports whom

```
App.js ──► TextProperties, Settings, every view

MonthView ──────► Storage, Calculations, AmountInput, TextProperties, MonthTemplates
NextMonthView ──► Storage, Calculations, TextProperties, NextMonthTemplates
HistoryView ────► Storage, Calculations, TextProperties, HistoryTemplates
ServicesView ───► Storage, Calculations, AmountInput, TextProperties, ServicesTemplates
SettingsView ───► Storage, Settings, Backup, TextProperties, SettingsTemplates

*Templates ─────► TextProperties, HtmlHelpers (MonthTemplates also Icons)
Storage ────────► TextProperties, Calculations (getMonthKey, getTodayText)
Backup ─────────► Storage, Calculations
Calculations ───► TextProperties (for the date and money format)
```

The files use `import`/`export` because `index.html` loads `App.js` with
`type="module"`. The exception is `Version.js`, a plain script so that
`ServiceWorker.js` can read it too.

---

## 3. App startup

What happens from the moment you tap the icon until you see "Este mês":

```
iPhone opens index.html
 │
 ├─ 1. <link styles.css>             base look
 ├─ 2. <script js/Version.js>        self.app_version = "7"
 └─ 3. <script type="module" App.js>
        │
        └─ startApp()
            ├─ applySettings()                 Settings.js
            │    reads "financeapp-settings"
            │    <html data-theme="dark">  and  --accent: #0a84ff
            │
            ├─ loadSettings().language         "pt" or "en"
            ├─ await loadTextProperties("pt")  TextProperties.js
            │    fetch texts/Text_pt.properties
            │    parseProperties() → { "tab.month": "Este mês", ... }
            │
            ├─ <html lang> = getText("common.locale")   "pt-PT"
            ├─ fillPageTexts()
            │    every [data-text="tab.month"] gets its text
            │
            ├─ for EVERY tab: view.render(<section>)    draws all 5 screens
            │    (so the next screen is already there when you swipe)
            │
            ├─ click on the pills       → scrollToTab()
            ├─ scroll on #screens       → onScreensScroll()
            ├─ highlightTab("month")    lit pill + title "Este mês"
            └─ visibilitychange         back to the app → refreshTab()

 In parallel: navigator.serviceWorker.register("./ServiceWorker.js")
```

Texts are loaded **before** drawing, because every template uses `getText()`.

---

## 4. Navigation: pills and swiping

The 5 screens sit side by side inside `<main id="screens">`, which scrolls
horizontally (the CSS makes it "snap" to each screen).

```
 <main id="screens">  (horizontal scroll)
 ┌─────────┬─────────┬─────────┬─────────┬─────────┐
 │  month  │  next   │ history │services │settings │
 └─────────┴─────────┴─────────┴─────────┴─────────┘
   index 0      1         2         3         4
   visible tab = Math.round(scrollLeft / clientWidth)
```

`App.js` keeps two different states:

| Variable | Meaning |
|---|---|
| `active_tab_name` | the tab whose pill is lit |
| `drawn_tab_name` | the tab whose screen was last redrawn |

### Tapping a pill (e.g. "Serviços")

```
click on the pill
 └─ scrollToTab("services")
     ├─ is_pill_scroll = true          (don't light up the tabs it passes over)
     ├─ highlightTab("services")       pill + title right away
     └─ screens_element.scrollTo(3 × width, smooth)
           │
           └─ fires many "scroll" events → onScreensScroll()
                └─ 100 ms without scrolling:
                     is_pill_scroll = false
                     highlightTab(visible tab)
                     drawTab("services") → services_view.render(<section>)
```

### Swiping with your finger

```
every "scroll"  → highlightTab(getVisibleTabName())   in real time
stopped 100 ms  → drawTab(visible tab)                redraw with fresh data
```

`drawTab` only redraws if the tab changed. This is what makes a new service
created in "Serviços" show up in "Este mês" when you get there.

---

## 5. The pattern of every screen

Every view follows the same recipe in its `render(screen_element)` function:

```
render(screen_element)
 1. data = load()                         Storage.js
 2. values = getXxx(data, ...)            Calculations.js
 3. ready-to-show text: formatMoney(), getText()
 4. html = template(ready values)         *Templates.js
 5. screen_element.innerHTML = html
 6. querySelector(...).addEventListener   wires the taps
        └─ each tap: changes state / saves → render(screen_element) again
```

There is no "update just one piece": after any change the whole screen is
redrawn. It is simple and fast enough for this amount of data.

The screen state (which month, which form is open) lives in `let` variables at
the top of each view, so it survives the redraws.

---

## 6. "Este mês" screen (`MonthView.js`)

**State kept in the view**

| Variable | Purpose |
|---|---|
| `shown_month` | month on screen, e.g. `"2026-12"` (the arrows change it) |
| `today_month` | real month at the last draw (to notice a new month) |
| `paying_service_id` / `paying_subservice_id` | payment open in the form, or `null` |

### Drawing

```
render(screen_element)
 ├─ real month changed? → shown_month = current month, close form
 ├─ data = load()
 ├─ month_status = getMonthStatus(data, shown_month)      Calculations.js
 │     rows: 1 per service, ordered by due day
 │       parts:   [{ subservice, payment, amount }]
 │       members: [{ member, receipt, amount }]
 │       amount, paidCount, shares, received, realCost
 │     paid, expected, shares, received
 │
 ├─ "to pay" cards = rows with paidCount < parts.length → buildServiceCard
 ├─ "paid" cards   = rows with paidCount = parts.length → buildServiceCard
 │
 ├─ monthHeader(month name, paid, missing, to receive)    MonthTemplates
 ├─ paymentForm(...) if a payment is open
 └─ innerHTML = monthScreen(header, to pay, paid, form)
```

### Which card is drawn

```
buildServiceCard(row)
 │
 ├─ 1 subservice and 0 people?
 │     └─ smallCard(...)                small card, it is a <button>
 │          [status chip][DD icon]      Luz   48,20 €
 │
 └─ otherwise → wideCard(...)           wide card
         ├─ status: getGroupStatus (several payments) or getPartStatus
         ├─ parts_html   = partButton() per subservice
         └─ members_html = buildMembers(row)
                ├─ memberButton() per person
                └─ membersBlock(buttons, real cost, "falta receber")
```

Status colour (`getPartStatus`):

| Situation | Class | Text (properties) |
|---|---|---|
| has a payment | `paid` (green) | `month.payment_date` "pago a 05/12" |
| not paid and the day has passed | `late` (red) | `month.overdue` "atrasado (dia 10)" |
| not paid, still on time | `due` (orange) | `month.due` "vence dia 28" |

`isOverdue()`: a past month always counts as late, a future month never does.

### Taps

```
‹ / ›  (#previous-month / #next-month)
 └─ changeMonth(±1) → addMonths() → close form → render

card or payment button  [data-sub]
 └─ paying_service_id = data-id, paying_subservice_id = data-sub → render
      └─ now the form shows up:
           setupAmountInput(field, amount paid or expected)   AmountInput.js
           submit  → readAmount() → markPaid(...)    Storage → close → render
           #cancel → close → render
           #unmark → unmarkPaid(...)                 Storage → close → render

person of a shared service  [data-member]
 └─ already has a receipt? → unmarkReceived(...)
    otherwise              → markReceived(..., member.share)      Storage
    → render
```

---

## 7. "Próximo mês" screen (`NextMonthView.js`)

Read only, no taps.

```
render(screen_element)
 ├─ data = load()
 ├─ next_month = addMonths(getMonthKey(), 1)
 ├─ estimate = getNextMonthEstimate(data)          Calculations.js
 │     per subservice: amount  = last amount paid (or the usual amount)
 │                     changed = last ≠ second to last  → "price changed"
 │     total, realTotal (= total − the people's shares)
 │
 ├─ per service: buildServiceRows(row)
 │     ├─ 1 payment   → nextMonthRow(name, "dia 5", amount)
 │     ├─ several     → group row + nextMonthRow per subservice ("sub_row")
 │     └─ shared      → + "real cost" row ("real_cost_row")
 │
 └─ innerHTML = nextMonthScreen(month, total, rows, real total or "")
```

---

## 8. "Histórico" screen (`HistoryView.js`)

**State:** `opened_month` (the open month, or `null`).

```
render(screen_element)
 ├─ history = getHistory(data)      [{ month, total }] newest first
 ├─ empty? → emptyHistoryMessage()
 ├─ biggest_total = largest total → each bar = total / largest × 100 %
 ├─ per month: historyRow(month, name, total, %, detail if open)
 │                └─ buildDetail(data, month)
 │                     ├─ getMonthPayments → detailRow(name, "pago a", amount)
 │                     └─ getMonthReceipts → receiptRow(name, received / owed)
 └─ tap on .history-row → open/close that month → render
```

A payment of a deleted service still shows up because `Storage.js` copies
`serviceName` and `subserviceName` into the payment before deleting (see
section 11). If not even that exists, `history.deleted_service` is shown.

---

## 9. "Serviços" screen (`ServicesView.js`)

**State:** `editing_id` = `null` (closed), `"new"` (new) or the service id.

```
render(screen_element)
 ├─ services = sortByDueDay(data.services)
 ├─ serviceRow(id, name, buildDaysText, total, direct debit?, shared?)
 ├─ form? → buildForm(service)  → serviceForm + subserviceFields + memberFields
 └─ innerHTML = servicesScreen(list, form)

Taps
 .row            → editing_id = id → render
 #add            → editing_id = "new" → render
 #add_subservice → inserts empty subserviceFields() + setupSubserviceFields
 #add_member     → inserts empty memberFields() + setupMemberFields
 .remove_subservice / .remove_member → removes that block from the form
 submit
  ├─ reads name, direct debit, subservices (id, name, amount, day), people
  ├─ validates → alert(getText("services.invalid...")) if something is missing
  ├─ "new" → addService(...)   otherwise → updateService(...)      Storage
  └─ editing_id = null → render
 #cancel → close → render
 #delete → confirm → deleteService(id) → render
```

A block with an empty `data-id` is a new subservice/person: `Storage.js` gives
it an id (`createId("p")` / `createId("m")`).

---

## 10. "Definições" screen (`SettingsView.js`)

```
render(screen_element)
 ├─ settings = loadSettings()
 ├─ optionButton() per theme (auto/light/dark) and per language (pt/en)
 ├─ colorButton() per colour in accent_colors
 └─ innerHTML = settingsScreen(...)   (includes backupCard, deleteDataCard, versionFooter)

Taps
 [data-setting]   → saveSetting(name, value)  → applySettings()
                     language? → location.reload()   (every text again)
                     otherwise → render
 #export          → exportBackupFile()             Backup.js
 #import          → opens #import-file (hidden)
   change         → confirm → importBackupFile(file) → Storage.importData()
 #delete_data     → confirm → deleteAllData()      Storage.js
```

`Settings.js` saves under another key (`financeapp-settings`), so deleting or
importing data never changes the theme, colour or language.

### Backup (`Backup.js`)

```
Export
 exportData()  (Storage: pretty JSON)
  → new File("financeapp-backup-2026-12-20.json")
  → iPhone: navigator.share  → "Guardar em Ficheiros" (Save to Files)
  → computer: temporary <a download> link

Import
 file.text() → importData(text)  (Storage)
   ├─ JSON.parse
   ├─ has services[] and payments[]?  otherwise error backup.invalid_file
   ├─ convertOldData()   (old backups work too)
   └─ save()   replaces EVERYTHING
```

---

## 11. Data model (`Storage.js`)

Everything is in a single JSON object in `localStorage["financeapp-data"]`:

```
{
  services: [
    { id: "s1734…-0", name: "Seguro casa", isDirectDebit: true,
      subservices: [
        { id: "p…-0", name: "1.ª prestação", amount: 102.5, dueDay: 5 },
        { id: "p…-1", name: "2.ª prestação", amount: 102.5, dueDay: 20 }
      ],
      members: [
        { id: "m…-0", name: "Ana", share: 3, sinceMonth: "2026-12" }
      ] }
  ],
  payments: [
    { serviceId, subserviceId, serviceName, subserviceName,
      month: "2026-12", amount: 102.5, paidAt: "2026-12-05" }
  ],
  receipts: [
    { serviceId, memberId, serviceName, memberName,
      month: "2026-12", amount: 3, receivedAt: "2026-12-06" }
  ]
}
```

```
 service 1 ──< N subservices          (a normal service has 1, with name "")
 service 1 ──< N members              (people who pay you back a share)
 subservice 1 ──< payments            (1 per month, linked by serviceId+subserviceId+month)
 member 1 ──< receipts                (1 per month, linked by serviceId+memberId+month)
```

### Public functions

| Function | What it does |
|---|---|
| `load()` | reads the JSON (or empty) and converts old data |
| `addService` / `updateService` / `deleteService` | manage services |
| `markPaid` / `unmarkPaid` | pay/undo a subservice in a month |
| `markReceived` / `unmarkReceived` | a person paid you back/undo |
| `exportData` / `importData` | backup |
| `deleteAllData` | back to `{ services: [], payments: [], receipts: [] }` |

Every function always does: `load()` → change the object → `save()`.

**Important details**

- `markPaid` on a payment that already exists only changes the amount and keeps
  the date.
- `sinceMonth` stops a person added in January from showing as owing December.
- Before deleting a service (or a subservice in the form),
  `keepNamesInPayments()` copies the names into the payments, for History.
- `convertOldData()` converts data from before subservices: the amount and day
  move to a subservice with id `"<service id>-1"`, and it adds `members: []`
  and `receipts: []` when they are missing.

---

## 12. `Calculations.js`: the math

Never saves and never draws. It takes `data` and returns numbers/lists.

| Group | Functions | Used by |
|---|---|---|
| Months and dates | `getMonthKey`, `getTodayText`, `getDayAndMonth`, `addMonths`, `getMonthName` | every view, Storage, Backup |
| Payments | `getPayment`, `getMonthTotal` | internal |
| Services | `getServiceAmount`, `getSortedSubservices`, `sortByDueDay` | ServicesView, internal |
| Shared | `getReceipt`, `getSharesTotal` | internal |
| This month | `getMonthStatus` | MonthView |
| Next month | `getExpectedAmount`, `getNextMonthEstimate` | NextMonthView |
| History | `getHistory`, `getMonthPayments`, `getMonthReceipts` | HistoryView |
| Money | `formatMoney(698.99)` → `"698,99 €"` | every view |

Expected amount of a subservice = **last amount paid**, or the usual amount if
it was never paid. It is the base of "Este mês" (still to pay) and of
"Próximo mês".

---

## 13. Texts and languages (`TextProperties.js`)

```
texts/Text_pt.properties                    code
─────────────────────────                   ─────────────────────────────────
month.payment_date=pago a {0}/{1}    ◄───   getText("month.payment_date", "05", "12")
                                                         → "pago a 05/12"
tab.month=Este mês                   ◄───   <button data-text="tab.month">
common.locale=pt-PT                  ◄───   dates, months and money (toLocaleString)
common.money={0} €                   ◄───   formatMoney()
```

- Missing key → the screen shows the key itself (easy to spot what was forgotten).
- Both files have **the same keys**; every new text goes into both.
- Changing the language in Definições saves `language` and reloads the page.
- Lines starting with `#` or `!` are comments; Windows `\r` characters are removed.

---

## 14. Amount field (`AmountInput.js`)

Used in the "Este mês" and "Serviços" forms.

```
setupAmountInput(field, 13.99)
 ├─ inputMode="numeric"           digits-only keyboard on the iPhone
 ├─ keeps cents in field.dataset.cents  ("1399")
 └─ on every "input": keeps only the digits (last 9) → showCents()

 type 1 → 0,01   2 → 0,12   5 → 1,25   0 → 12,50   delete → 1,25

readAmount(field) → dataset.cents / 100  → 12.5
```

Working in whole cents avoids errors like `0.1 + 0.2 = 0.30000000000000004`.

---

## 15. Look (`styles.css`, `Settings.js`, `Icons.js`)

```
Settings.applySettings()
 ├─ <html data-theme="auto|light|dark">   styles.css picks the theme colours
 └─ --accent: <chosen colour>             everything "accent coloured" uses it
```

- Colours live in named variables (`--red`, `--purple`, …), not scattered around.
- The direct debit icon is `direct_debit_icon` in `Icons.js`, drawn in SVG with
  comments, and used by `directDebitLabel()` on the "Este mês" cards.
- `.month_card` has a commented `border-image` hook for your own frames.

---

## 16. Version and offline mode

```
js/Version.js:  self.app_version = "7"
        │
        ├─► index.html  <script>            → SettingsTemplates.versionFooter()  "Versão 7"
        └─► ServiceWorker.js importScripts  → cache "TrevoFinance-v7"
```

### `ServiceWorker.js`

```
install   → opens "TrevoFinance-v7" and saves every file in app_files
activate  → deletes caches with another name (e.g. "TrevoFinance-v6")
fetch     → network first:
              with internet     → answers with the new file and keeps a copy
              without internet  → copy from the cache (or index.html)
```

**When publishing a change:**

1. Raise `app_version` in `js/Version.js` (7 → 8).
2. If you created a new file, add it to `app_files` in `ServiceWorker.js`.
3. Update this document.

---

## 17. Recipe: adding a screen or feature

```
1. Text       → new key in Text_pt.properties AND Text_en.properties
2. Data       → function in Storage.js (load → change → save)
3. Math       → function in Calculations.js
4. HTML       → function in js/templates/<Screen>Templates.js (values already ready)
5. Screen     → js/views/<Screen>View.js with render(screen_element)
6. New tab?   → <button data-tab> and <section> in index.html + entry in tabs (App.js)
7. Offline    → new file in app_files (ServiceWorker.js)
8. Publish    → raise js/Version.js and update this document
```

Code style: descriptive `snake_case` variables (`screen_element`), `camelCase`
functions, `.js` files in PascalCase with specific names.

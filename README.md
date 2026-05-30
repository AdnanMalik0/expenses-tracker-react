# Masarif — Personal Expense Tracker

A privacy-first, offline-capable expense dashboard that runs entirely in your browser. No account required. Your data never leaves your device.

**[→ Live Demo: masarif.pages.dev](https://masarif.pages.dev)**

![Masarif Dashboard](https://img.shields.io/badge/React-19-61DAFB?logo=react) ![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite) ![PWA](https://img.shields.io/badge/PWA-ready-5BB974?logo=googlechrome) ![Hosted on Cloudflare](https://img.shields.io/badge/Hosted%20on-Cloudflare%20Pages-F38020?logo=cloudflare) ![License](https://img.shields.io/badge/license-MIT-green)

---

## What It Does

Upload your bank statement (CSV or Excel), map the columns once, and get an instant visual breakdown of your finances — spending trends, income vs. expenses, top payees, and more. Works offline after the first load.

---

## Features

### Data Import
- **CSV & Excel** (.csv, .xls, .xlsx) — drag-and-drop or file picker
- **Smart column detection** — auto-maps Date / Amount / Payer / Payee from common bank export formats
- **Datetime-aware** — handles timestamp columns (HH:MM:SS) for precise deduplication
- **Multi-file merge** — load statements from multiple accounts or date ranges; duplicates are detected and flagged for your review
- **Robust deduplication** — same-key auto-drops, near-dupes surfaced for manual review with side-by-side comparison

### Dashboard
- **Monthly Spotlight** — focused view of a single calendar month with 4 KPIs (Income / Spent / Net / Transactions), a Daily Flow line chart, and a Top 10 Expenses bar chart
- **Overall Figures** — global date-range view with 5 KPI cards, Income vs. Spent grouped bar, Spend Trend line, Savings/Loss bar, and Expense Breakdown doughnut
- **Period binning** — switch between Salary Cycle (25th–24th), Calendar Month, Quarter, or Year

### Filtering & Exploration
- **Date range slider** — noUiSlider with drag-to-pan across your full data range
- **Transaction Explorer** — slide-in drawer with multi-pill filters (AND logic), payee chips, field-aware search, type/sort/rows-per-page controls, paginated table, per-row exclude toggle, bulk exclude/include, and CSV export
- **Payee Lookup panel** — slide-in from left; search payees, view per-payee stats (total, count, avg, avg/month), monthly bar chart, open directly in Explorer
- **Chart popups** — click any doughnut slice or bar to see payee stats and bulk-exclude or jump to Explorer
- **Per-transaction exclusion** — exclude individual rows from any view; excluded rows are persisted in-session

### Mobile & PWA
- **Installable** — add to home screen on iOS/Android (manifest + service worker via Workbox)
- **Offline support** — app shell fully cached; loads without a network connection after first visit
- **Responsive** — dedicated mobile layout with bottom navigation bar (≤480px)
- **Swipe-to-close** — right-swipe closes the Transaction Explorer; left-swipe closes Payee Lookup
- **Safe area aware** — notch/home-indicator padding via `env(safe-area-inset-*)`
- **User Guide** — accessible on every screen; on the upload page the `?` button sits inside the upload card (top-right corner)

---

## Tech Stack

| Layer | Library |
|---|---|
| UI | React 19 + Vite 8 |
| Charts | Chart.js 4 + react-chartjs-2 |
| Date axis | chartjs-adapter-date-fns |
| Range slider | noUiSlider 15 |
| File parsing | xlsx 0.18.5 |
| PWA / SW | vite-plugin-pwa (Workbox) |

---

## Getting Started

### Prerequisites
- Node.js 18+
- npm 9+

### Install & Run

```bash
git clone https://github.com/AdnanMalik0/expenses-tracker-react.git
cd expenses-tracker-react
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

### Build for Production

```bash
npm run build      # outputs to dist/
npm run preview    # serve the production build locally
```

---

## How to Use

### 1 — Upload a File
Drag and drop a CSV or Excel bank export onto the upload zone, or click to browse.

> Tip: Most banks let you export transactions as CSV from their online portal. Look for "Download" or "Export" in the transactions section.

### 2 — Pick Your Currency
The app detects your location and pre-selects a currency. You can change it — the symbol is cosmetic only; no conversion is applied.

### 3 — Map Your Columns
The column mapper auto-detects which columns are Date, Amount, Payer, and Payee. Review the 3-row preview and adjust if needed. Payer and Payee each support a fallback column.

### 4 — Review Duplicates
If you've uploaded overlapping statements before, the Exclusion Review shows:
- **Skipped records** — exact duplicates auto-removed (click ⓘ to learn why)
- **Possible duplicates** — near-matches flagged for your decision; all start included

### 5 — Explore Your Dashboard
- **Monthly Spotlight** (top section) — pick a month, inspect daily flow and top expenses
- **Overall Figures** (bottom section) — slide the date range, switch period bins, click charts
- **Transaction Explorer** — tap the Transactions button or use the bottom nav on mobile
- **Payee Lookup** — tap the 📊 button in the Expense Breakdown card

---

## Supported File Formats

The column mapper accepts any CSV or Excel file where you can identify columns for:

| Field | Examples of accepted column names |
|---|---|
| Date | `Date`, `Transaction Date`, `Value Date`, `Posting Date` |
| Amount | `Amount`, `Debit`, `Credit`, `Transaction Amount` |
| Payer | `Description`, `Merchant`, `Sender`, `From` |
| Payee | `Payee`, `Beneficiary`, `Recipient`, `To` |

If your file has separate Debit and Credit columns, map one as Amount and the other as the Fallback — the parser combines them automatically.

---

## Privacy

- **No server, no account** — the app is a static bundle served from a CDN.
- **No analytics** — no tracking pixels, no telemetry.
- **Data stays local** — files are parsed in-memory in your browser tab and discarded when you close the page.
- **One external request** — `ipapi.co/json/` is called once on startup to detect your country for currency pre-selection. No financial data is sent.

---

## Project Structure

```
src/
├── components/
│   ├── dashboard/          # KPIRow, ControlBar, Charts, SpotlightSection
│   ├── modals/             # CurrencyPicker, ColumnMapper, ExclusionReview
│   ├── drawer/             # TransactionDrawer internals
│   ├── ChartPopup/
│   ├── Header/
│   ├── MobileBottomNav/
│   ├── PayeeLookup/
│   ├── TransactionDrawer/
│   ├── UploadZone/
│   └── UserGuide/
├── hooks/                  # useTransactions, useSwipeClose
├── utils/                  # parseFile, normalizeRow, binning, format, date
└── context/                # DashboardContext
```

---

## Deployment

The live demo is hosted on **Cloudflare Pages** at [masarif.pages.dev](https://masarif.pages.dev), deployed via Wrangler from a local build (`dist/`).

---

## License

MIT — do whatever you like with it.

# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**Expenses Tracker React** — a migration of a single-file HTML/JS expenses dashboard (`../Expenses Tracker/Expenses-Tracker-7.1-Mobile_1.html`, ~5000 lines) into a proper React + Vite app. The original file is the source of truth for all features, logic, and styling. When in doubt, read it.

## Commands

Run from inside `expenses-tracker-react/`:

```bash
npm run dev       # Dev server (localhost:5173)
npm run build     # Production build
npm run lint      # ESLint
npm run preview   # Preview production build
npm run icons     # Regenerate PWA icons from favicon.svg (requires sharp)
```

No test runner is configured.

## Deployment

- **Live URL**: [masarif.pages.dev](https://masarif.pages.dev)
- **Platform**: Cloudflare Pages
- **GitHub repo**: `AdnanMalik0/expenses-tracker-react`
- **Deploy method**: Manual via Wrangler CLI — there is NO auto-deploy on git push

To deploy:
```bash
npm run build
wrangler pages deploy dist/ --branch=production
```

**Important:** `--branch=production` is required. Without it, Wrangler deploys to a Preview environment and `masarif.pages.dev` (Production) is NOT updated.

Pushing to GitHub (`git push`) updates the source repo only — it does **not** trigger a Cloudflare deployment. You must run the two commands above to publish a new version live.

## Dependencies

| Package | Purpose |
|---|---|
| `react` + `react-dom` 19 | UI |
| `vite` + `@vitejs/plugin-react` | Build |
| `xlsx` 0.18.5 | CSV + Excel parsing (same version as original) |
| `chart.js` 4.4.0 | All charts (same version as original) |
| `react-chartjs-2` | React wrapper for Chart.js |
| `chartjs-adapter-date-fns` | Date axis adapter for Chart.js |
| `date-fns` | Required by chartjs-adapter-date-fns |
| `nouislider` | Date range slider — wrap manually with `useEffect` (no React wrapper package used) |

## Data Model

Every transaction is normalized to:

```js
{ date: Date, amount: Number, payer: String, payee: String, _key: String }
```

- `_key` = `"YYYY-MM-DD|amount|payer|payee"` — used for deduplication and exclusion tracking
- Positive `amount` = income; negative = expense
- `allData` = all loaded transactions, merged + deduped, sorted by date
- `filteredData` = `allData` filtered by date slider range, with `excludedKeys` removed

## Onboarding Pipeline (file upload flow)

Files go through a 3-step sequential modal pipeline:

1. **Currency Picker** — geolocation via `ipapi.co/json/`, selects display symbol only (no conversion)
2. **Column Mapper** — shown for every file; auto-detects `Date`/`Amount`/`Payer`/`Payee` via exact alias matching; user confirms or remaps; supports primary + fallback columns for Payer/Payee; shows 3-row live preview
3. **Exclusion Review** — user can toggle individual transactions before they hit the dashboard

Back navigation: Review → Mapper → Currency (rolling back state at each step).

## Period Binning

The app groups transactions into periods for charts and KPIs. `currentBin` controls which:

| `currentBin` | Description |
|---|---|
| `salary` | 25th → 24th of each month (default) |
| `month` | Calendar month |
| `quarter` | Q1–Q4 |
| `year` | Annual |

Key function: `getSalaryPeriodKey(date)` → returns `"YYYY-MM-25|YYYY-MM-24"` string.

## Sections (Dashboard Layout)

**Section 1 — Month Spotlight** (isolated, NOT affected by global date filter):
- Salary-cycle period dropdown
- 4 KPIs (Income, Spent, Net, Transactions)
- Daily Flow line chart (3 datasets: Net, Income, Spent — per day)
- Top Expenses horizontal bar chart (top 10 payees, clickable → ChartPopup)
- Transaction list with per-date filter

**Section 2 — Overall Figures** (respects global date filter + exclusions):
- 5 KPI cards: Total Income, Total Spent, Net Balance, Avg Monthly Savings, Transaction count
- Control Bar: noUiSlider date range + bin toggle (Salary/Month/Quarter/Year)
- Chart row 1: Income vs Spent grouped bar + Spend Trend line
- Chart row 2: Savings/Loss bar (green=surplus, red=deficit) + Expense Breakdown doughnut
- Payee Lookup panel (collapsible, inside Breakdown card)

**Transaction Explorer Drawer** — slides in from right (full-screen on mobile ≤480px):
- Payee filter chips (colored, click to toggle)
- Search by field (any/payee/payer/amount/date)
- Type filter (all/income/expenses), sort, rows-per-page
- Paginated table with per-row exclude toggle + bulk exclude/include
- Export filtered CSV

**ChartPopup** — fixed-position popup on chart click (doughnut slices, spotlight bar):
- Shows payee name, transaction count, total spent, included/excluded counts
- Actions: "Exclude All" (adds all txn keys to `excludedKeys`) + "View in Explorer" (opens drawer with filter pre-set)

## Global State (to be managed with React context or Zustand)

```js
allData            // Transaction[]  — full dataset after merge+dedup
filteredData       // Transaction[]  — date-filtered + exclusion-filtered
loadedFiles        // { name, rows }[]
excludedKeys       // Set<string>   — _key values user excluded
activePayees       // Set<string>   — payees shown in breakdown/drawer
_manuallyDeselectedPayees // Set<string> — tracks explicit deselections (don't re-add on filter change)
currentBin         // 'salary'|'month'|'quarter'|'year'
selectedCurrency   // { symbol, code, name, flag }
```

## Key Utilities to Port (src/utils/)

| File | Functions |
|---|---|
| `parseFile.js` | `parseCSVRaw(file)`, `parseExcelRaw(file)` — both return `{ headers, rows }` |
| `normalizeRow.js` | `normalizeRowMapped(obj, mapping)`, `detectMapping(headers)`, `FIELD_ALIASES` |
| `binning.js` | `getSalaryPeriodKey(date)`, `getBinKey(date)`, `getBinLabel(key)`, `getBinnedData(data)` |
| `format.js` | `fmt(n)` (currency), `fmtDate(d)` (YYYY-MM-DD), `fmtShort(str)`, `pad(n)`, `escHtml(s)` |
| `date.js` | `parseDate(val)` — handles Date, Excel serial, YYYY-MM-DD, DD/MM/YYYY; `smartSplit(line)` — CSV quoted-comma splitter |

## Excel Parsing Note

`parseExcelRaw` uses a 3-strategy cascade (base64 → ArrayBuffer → binary) because iOS Safari has an ArrayBuffer decompression bug. Do NOT simplify this to a single strategy.

## CSS Design Tokens

All colors/spacing come from CSS variables on `:root`. These must be preserved exactly:

```css
--bg: #0f1117;        --surface: #1a1d27;     --surface2: #22263a;
--border: #2e3250;    --accent: #4f8ef7;       --accent2: #7c5cbf;
--green: #34d399;     --red: #f87171;           --yellow: #fbbf24;
--text: #e2e8f0;      --muted: #8892a4;
--radius: 14px;       --shadow: 0 4px 24px rgba(0,0,0,0.4);
```

## Mobile Specifics

- Bottom navigation bar shown only on ≤480px when dashboard is active (Spotlight / Summary / Charts / Txns / Reset)
- Drawer is full-screen (100vw/100vh) on ≤480px, `min(520px, 55vw)` on desktop
- Modals slide up from bottom on ≤480px (`border-radius: 20px 20px 0 0`)
- All inputs/selects use `font-size: 16px` on mobile to prevent iOS auto-zoom
- `env(safe-area-inset-*)` padding on header and drawer for notched phones
- Minimum 44px touch targets on all interactive elements

## Migration Progress

- [x] Phase 0 — Analysis & CLAUDE.md complete
- [x] Phase 1 — Vite+React scaffold, dependencies installed, folder structure created
- [x] Phase 2 — Data layer (utils + hooks, no UI)
- [ ] Phase 3 — Components (one per session)
  - [x] UploadZone
  - [x] CurrencyPicker modal
  - [x] ColumnMapper modal
  - [x] ExclusionReview modal
  - [x] App.jsx pipeline wiring (UPLOAD → CURRENCY → COLMAP → REVIEW → DASHBOARD stub)
  - [x] Header
  - [x] KPIRow
  - [x] ControlBar (slider + bin)
  - [x] Charts (all 4)
  - [x] Dashboard.jsx (wraps KPIRow + ControlBar + Charts with DashboardContext)
  - [x] App.jsx pipeline wiring (all stages including DASHBOARD)
  - [x] SpotlightSection (salary-cycle period dropdown, 4 KPIs, daily flow line chart, top-10 expenses bar, txn list with date filter; onBarClick prop stub for ChartPopup)
  - [x] TransactionDrawer (payee chips, field-aware search, type/sort/rows-per-page, paginated table, per-row + bulk exclude, CSV export; prefilter prop for ChartPopup integration)
  - [x] PayeeLookup (collapsible panel in Breakdown card footer; payee search + checkbox list; stats: total/count/avg/avg-per-month; monthly bar chart)
  - [x] ChartPopup (fixed-position popup on chart click; shows payee stats; Exclude All + View in Explorer actions; mobile pins to bottom)
  - [x] MobileBottomNav (fixed bottom bar ≤480px; scroll-to anchors for Spotlight/Summary/Charts; opens drawer; Reset)
- [x] Phase 4 — Polish complete:
  - PWA meta tags (theme-color, apple-mobile-web-app-*, viewport-fit=cover) + public/manifest.json
  - Code splitting: main bundle 856KB → 95KB (chart.js → vendor-charts 246KB, xlsx → vendor-xlsx 331KB, react → vendor-react 181KB)
  - Responsive parity: mobile overflow lock (position:fixed on body.drawer-open), overscroll-behavior:contain, spotlight txn row 2-col grid on mobile, hide-on-mobile/hide-on-desktop utilities
  - Zero lint errors: fixed unused imports, regex escape chars, moved Savings chart color arrays inside useMemo, useTransactions now uses useMemo (no more useEffect+setState)

## Enhancement Plan — Status (as of 2026-04-19)

Items below reflect current implementation state.

| # | Item | Status |
|---|---|---|
| 0 | Monthly Spotlight collapsed by default, toggle button | ✅ Done |
| 7 | No pre-selection on spotlight open | ✅ Done |
| 5 | Doughnut slice click → ChartPopup | ✅ Done |
| 3 | Per-row exclude toggle in spotlight transaction list | ✅ Done |
| 2 | Month picker + pan (calendar months, ◀▶ nav, ±day pan) | ✅ Done (see notes) |
| 4 | Multiple filter pills in TransactionDrawer + ExclusionReview | ✅ Done |
| 6 | Payee Lookup as slide-in panel (currently inside Breakdown card) | ✅ Done |
| 1 | Mobile PWA (service worker, swipe-to-close, lazy load, safe area, landscape) | ✅ Done (see notes) |

### Item 2 — Notes / Known behaviour
- Spotlight period picker uses **calendar months** (not salary cycle) derived from `allData`
- Month nav arrows (◀▶) step through months; dropdown lists all months with data
- On first pan click from a month view: window snaps to **31 days** then shifts ±1 day per click
- `fmtDate` was fixed (2026-04-19) to use **local date** (`getFullYear/getMonth/getDate`) instead of `toISOString()` which caused UTC offset bugs — last day of month was missing from chart

### Item 4 — What to build
Replace single search row in `TransactionDrawer` and `ExclusionReview` with filter pill system:
- Active filters shown as pills: `field: value ✕`
- `＋ Add Filter` opens inline row: field dropdown + value input + Add
- Filters AND-combined; individual ✕ or "Clear All" to remove
- Drawer filters reset on close; Review filters persist within session

### Item 6 — Done (2026-04-19)
- `PayeeLookup` converted to self-contained slide-in panel (left side, `min(480px, 90vw)`, full-screen mobile)
- Trigger button moved to Breakdown card `actions` slot in `Charts.jsx`
- Panel has backdrop overlay; closes on Escape or backdrop click
- State (selected payees, search) resets on close
- Monthly chart height increased to 240px
- "All time" toggle moved into panel header

### Items 8-10 — Planned (2026-04-19)

| # | Item | Status |
|---|---|---|
| 8 | Payee Lookup → "View in Explorer" for selected payees | ❌ Not started |
| 9 | Upload screen cancel button → returns to dashboard when files already loaded | ❌ Not started |
| 10 | Transactions button double-tap/click toggles (closes) the Explorer | ❌ Not started |

**Item 8 — Payee Lookup "View in Explorer"**
- Add `onViewInExplorer(payeeSet)` to DashboardContext (wired in Dashboard.jsx alongside existing ChartPopup handler)
- 1 payee selected → single filter pill `Payee: name`
- 2+ payees selected → multiple pills in OR mode (any of the selected payees)
- Button enabled only when `selected.size > 0`; clicking it closes the panel and opens TransactionDrawer pre-filtered
- TransactionDrawer `prefilter` extended to accept array of `{field, value}` objects + optional `mode` ('or')

**Item 9 — Cancel/back from Upload when dashboard already loaded**
- UploadZone gets an `onCancel` prop (optional)
- When provided, shows a `← Back to Dashboard` button at bottom of upload card
- App.jsx passes `onCancel={() => setStage(STAGE.DASHBOARD)}` only when `allData.length > 0` (i.e. a file is already loaded)
- No cancel shown on first-time upload

**Item 10 — Transactions button toggles Explorer**
- MobileBottomNav reads `drawerOpen` + `onCloseDrawer` from DashboardContext (both already in context via state)
- Button click: `drawerOpen ? onCloseDrawer() : onOpenDrawer()`
- Also applies to the Header's Transactions button if it has one

### Items 8–10 — Done (2026-04-19)
- **Item 8**: `onViewInExplorer(payeeOrSet)` in Dashboard.jsx handles both single payee (string) and multiple (Set). PayeeLookup shows "🔍 View in Explorer" button when any payees selected. TransactionDrawer prefilter creates OR-mode pills for multiple payees.
- **Item 9**: UploadZone `onCancel` prop added. App.jsx passes `onCancel={() => setStage(STAGE.DASHBOARD)}` only when `allData.length > 0`.
- **Item 10**: MobileBottomNav and Header Transactions button both toggle drawer (`drawerOpen ? onCloseDrawer : onOpenDrawer`).

### Item 1 — Done (2026-04-19)
- **A: Service worker** — `vite-plugin-pwa` v1.2.0 added to `vite.config.js` (`registerType: autoUpdate`, workbox precache all assets, NetworkFirst cache for `ipapi.co`). `dist/sw.js` + `dist/workbox-*.js` generated on build.
- **B: PNG icons** — Done. `scripts/generate-icons.mjs` uses `sharp` to render `favicon.svg` → `public/icon-192.png` + `public/icon-512.png`. Run `npm run icons` to regenerate after changing the favicon. Both PNGs are in the manifest and precached by the service worker.
- **C: Swipe-to-close** — `src/hooks/useSwipeClose.js` hook (touchstart/touchend, 70px threshold, ignores vertical swipes). Right-swipe closes TransactionDrawer; left-swipe closes PayeeLookup panel.
- **D: Virtual list** — Skipped. TransactionDrawer already has 25-row pagination which prevents large DOM renders.
- **E: React.lazy** — `Charts` and `SpotlightSection` are now lazy-loaded in `Dashboard.jsx`. Charts shows "Loading charts…" fallback; Spotlight has null fallback (only renders on open). Build confirms separate JS chunks.
- **F: Landscape layout** — `@media (max-height: 500px) and (orientation: landscape)` in `index.css`: shorter header, shorter charts, hidden bottom nav, centered modals.
- **G: touch-action: manipulation** — Added globally to `a, button, input, select, textarea, label, [role="button"]` in `index.css`.
- **Safe area / bezel overflow** — `TransactionDrawer` and `PayeeLookup` panel: `padding-top: env(safe-area-inset-top)` on the container (not just header) so the panel background fills behind the status bar on notched iPhones. Removed redundant safe-area from header `padding-top`.
- **Modal bottom safe area** — `padding-bottom: calc(28px + env(safe-area-inset-bottom))` on `.modal-box` on mobile so footer buttons don't overlap the home indicator.
- **iOS Safari overflow** — `overflow-y: scroll` (not `auto`) on all scroll containers; `overscroll-behavior-y: contain`; `max-height: 92dvh` on mobile modals.

---

## Implementation Plan — Completed (as of 2026-04-20)

### Phase 1 — DateTime-Aware Parsing ✅

| Step | File | Notes |
|---|---|---|
| 1A | `utils/date.js` | `parseDate` already handled datetime strings via TIME regex — was pre-existing |
| 1B | `modals/ColumnMapper.jsx` | `detectMapping` now receives `rawRows` for cell-value inspection; `mapDate` prefers `detected.datetime` over date-only; optional 🕐 Time slot in UI; `handleConfirm` passes `time` field; field label dynamically switches to "Date Time" when selected column contains timestamps |
| 1C | `utils/normalizeRow.js` | `normalizeRowMapped` already merged date+time, stored `_hasTime`, generated time-aware `_key` — was pre-existing |

`fmtDatetime(d)` added to `utils/format.js` — formats `YYYY-MM-DD HH:MM` when time is non-midnight, plain `YYYY-MM-DD` otherwise. Used in ColumnMapper preview and ExclusionReview table.

### Phase 2 — Robust Deduplication ✅

| Step | File | Notes |
|---|---|---|
| 2A | `utils/normalizeRow.js` | `_key` already used `"YYYY-MM-DD HH:MM:SS|..."` when `_hasTime=true` — was pre-existing |
| 2B | `hooks/useTransactions.js` | `dedupAnalysis(newRows, existingRows=[])` exported; see rules below |
| 2C | `modals/ExclusionReview.jsx` | Unified dedup banner; flagged tray; auto-dropped tray |

**`dedupAnalysis` rules:**

| Scenario | Result |
|---|---|
| Same `_key`, all rows have timestamps | `autoDropped` — identical datetime = same transaction, safe to skip |
| Same `_key`, any row lacks timestamp | `flagged` — could be two same-day identical charges, user decides |
| Same base key (`YYYY-MM-DD\|amt\|payer\|payee`), different `_key`, any lacks timestamp | `flagged` — cross-format near-dupe |
| Same base key, all have timestamps, different times | `kept` — genuinely different transactions |

`dedupAnalysis` accepts `existingRows` (already-loaded `allData`) as second argument so cross-file duplicates from subsequent uploads are detected. App.jsx passes `allData` when computing `batchDeduped` before the REVIEW stage.

**ExclusionReview dedup UI:**
- Single unified banner (green = no dupes, yellow = dupes found)
- **Skipped records tray** (auto-dropped): collapsible, shows per-row ↩ Include / ✕ Exclude toggles + bulk Include All / Exclude All; 20-per-page with Show more / Show less
- **Possible duplicates tray** (flagged): collapsible, groups of 10 with Show more / Show less; per-row toggles; existing rows shown in blue with "already loaded" label (no toggle); rows from timeless groups all start included
- **Blank table notice**: when all records were skipped (e.g. same file uploaded twice), a clear warning explains why — not an error
- All flagged rows start included — no pre-exclusions; user decides
- Dates shown with time component via `fmtDatetime`

### Phase 3 — UI Polish ✅

**Step 3 — Transaction Explorer as fixed overlay** ✅ Done 2026-04-20
- Removed `.drawer-open #dashboard { padding-right }` nudge — zero layout shift when drawer opens
- Added `.drawer-backdrop` (fixed, inset:0, z-index:500) rendered when `isOpen`; backdrop click closes drawer
- Drawer z-index: 501 (above backdrop)

**Step 4 — In-app User Guide** ✅ Done 2026-04-20
- `?` circular button in Header (always visible, far right)
- `src/components/UserGuide/UserGuide.jsx` — slide-in panel from right, `min(420px, 90vw)`, z-index:503
- Sections: Getting Started · Dashboard · Monthly Spotlight · Transaction Explorer · Payee Lookup · Data Integrity
- State managed locally in Header; closes on Escape or backdrop click; full-screen on mobile

---

## Session — 2026-04-20 (continued)

### ExclusionReview — Skipped Records Info Button ✅

- Replaced the long inline explanation after "N records skipped" with a compact `ⓘ` button
- Clicking the button toggles a boxed info panel (`.dedup-info-box`) directly beneath the summary line
- Panel lists the three reasons records get skipped:
  1. Same file uploaded more than once
  2. Two files with overlapping date ranges
  3. Single file containing exact duplicate rows (same datetime + fields)
- Includes a note pointing the user to the Skipped records tray to restore if needed
- Styles: `.dedup-info-btn` (circular border, inherits warning colour) + `.dedup-info-box` (dark bg, subtle border, bullet list)

### CurrencyPicker — Middle East Currencies + Scrollable Grid ✅

**Currencies added** (14 total):

| Code | Name | Symbol |
|---|---|---|
| AED | UAE Dirham | د.إ |
| SAR | Saudi Riyal | ر.س |
| KWD | Kuwaiti Dinar | د.ك |
| QAR | Qatari Riyal | ر.ق |
| OMR | Omani Rial | ر.ع. |
| BHD | Bahraini Dinar | BD |
| JOD | Jordanian Dinar | JD |
| ILS | Israeli Shekel | ₪ |
| LBP | Lebanese Pound | ل.ل |
| EGP | Egyptian Pound | E£ |
| IQD | Iraqi Dinar | ع.د |
| IRR | Iranian Rial | ﷼ |
| SYP | Syrian Pound | S.P |
| YER | Yemeni Rial | YR |

- All Middle East currencies placed **at the top** of the list, before the global majors
- `COUNTRY_CURRENCY` map extended with all 14 country codes
- Currency grid wrapped in `.currency-grid-wrap` (max-height: 220px, `overflow-y: auto`, thin scrollbar via `scrollbar-width: thin`)

**Auto-scroll to detected currency:**
- `gridWrapRef` on the scroll container; `itemRefs` map keyed by currency code on each button
- After location detection resolves, `scrollToCode(detected.code)` centres the selected tile in the visible area (50ms delay to ensure DOM is painted)
- Uses `getBoundingClientRect()` delta rather than `scrollIntoView` to avoid scrolling the page

---

## Enhancement Plan — Original Design Rationale

> Preserved from planning conversation. All items are ✅ Done. This section records the "why it was designed this way" context.

### Why Items 2 & 3 Were Revised

Original plan had:
- **Item 2**: Manual salary cycle picker (start day 1–28, stored in localStorage, passed to `getSalaryPeriodKey()`)
- **Item 3**: 30-day scrollable window with ← → arrows, `windowStart` index into `dailyLabels`

These were replaced because they were interdependent and the salary-cycle approach was too rigid. The revised design uses calendar months as default (simpler mental model) with a free-form pan slider instead of fixed arrows.

### Item 2 (Revised) — Month Picker + Adjustable Window + Pan Slider

**Period Dropdown — Calendar Months by Default**
- Dropdown lists calendar months (Jan 2024, Feb 2024…) sorted newest first, derived from `allData`
- No salary-cycle logic by default — purely calendar months
- "Custom range…" option at bottom opens two date inputs (start + end, minimum 30 days enforced)

**Adjustable Window**
- After selecting a month, a window size control appears — ±day nudger lets user expand start/end beyond calendar month boundaries
- Minimum window = 30 days, no maximum
- Example: select "January 2024" → defaults Jan 1–Jan 31 → user can extend to Jan 1–Feb 14

**Pan Slider**
- A noUiSlider bar spans the full range of all available data
- Two handles represent current window start/end
- Dragging the whole range (both handles together, keeping window size fixed) pans through time
- Individual handles can be dragged to resize the window

**All Spotlight Charts Update Together**
- Daily flow line chart, Top Expenses bar, Transaction list, and all 4 KPIs all react to the selected window in real time as the slider moves

### Item 3 (Revised) — Per-Transaction Exclude in Spotlight Transaction List

**Why this location**: The bottom-right transaction list is the right place — it already shows individual transactions in context. A click on a chart point would be too small a target on mobile.

- ✕ / ↩ toggle button on each transaction row (same `excl-toggle-btn` style as TransactionDrawer)
- Calls `toggleExclusion(r._key)` from context
- Excluded rows render greyed out with strikethrough
- Spotlight KPIs and charts immediately recalculate (already filter by `excludedKeys`)
- Small excluded count badge next to transaction list title when any are excluded: `3 excluded`

### Item 4 — Multiple Filters Design Intent

- Replace single search row with an **active filters list** — each filter is a pill with `field: value ✕`
- `＋ Add Filter` button opens inline row: field dropdown + value input + Add button
- Filters are AND-combined (all must match)
- Each pill has a ✕ to remove individually; "Clear All" removes all
- **Filter persistence**: explorer filters reset on close; review filters persist within the session
- For the Exclusion Review modal: add filter pills above the table with field options (date/payee/payer/amount)

### Item 5 — Doughnut Slice → ChartPopup Wiring

- The Breakdown doughnut uses `COLORS` array and has payee labels
- Add `onClick` to the Doughnut dataset options (same pattern as SpotlightSection's bar chart)
- On slice click: call `onBarClick(payee, txns, nativeEvent)` → opens ChartPopup
- ChartPopup already had "✕ Exclude All" and "🔍 View in Explorer" — no changes needed there
- Wired in `Charts.jsx` → Breakdown component → `handleBarClick` passed from Dashboard via context

### Item 6 — Payee Lookup Panel Original Design Spec

- Remove PayeeLookup from inside the chart card
- Replace "📊 Payee Lookup" toggle with a button that opens a slide-in panel (same style as TransactionDrawer but from the left)
- Panel: full-height, `min(480px, 90vw)` wide on desktop, full-screen on mobile
- Header: "📊 Payee Lookup" + close button
- Content: same as current but with more room — monthly chart taller (240px instead of 160px), stats grid 2-col on mobile
- State stays local to the panel (selected payees reset on close)
- "All time" toggle and search remain

---

## Session — 2026-05-30

### Bug Fixes — Overlapping & Alignment ✅

**Root causes fixed:**

| Bug | Fix |
|---|---|
| `overflow: hidden` on `.upload-zone-page` blocked vertical scroll on small phones | Changed to `overflow-x: clip` (clips orbs, allows scroll) |
| `overflow: hidden` + `flex-wrap: nowrap` on `.header-right` clipped buttons silently | Removed `overflow: hidden` |
| `.header-actions { flex-wrap: wrap }` let actions wrap to 2 rows, bloating header height | Changed to `flex-wrap: nowrap` |
| Global `min-height: 44px` on `.btn` at ≤768px made header ~72px while panels assumed 63px | Added `min-height: 36px !important` for `.header-btn` in Header.css |
| `.header-guide-btn` became oval (32×36px) due to `min-height` mismatch | Explicit `width: 36px; height: 36px; min-height: unset` on mobile |
| `?` button not horizontally centred inside circle | Added `display: flex; justify-content: center; line-height: 1` to `.header-guide-btn` |
| Spotlight txn row on mobile: `excl-toggle-btn` spilled to implicit 3rd grid row | Explicitly placed at `grid-column: 2; grid-row: 2` in index.css |
| File-count badge overflowed header on very narrow phones (≤360px) | Hidden at ≤360px |

**CSS variable `--header-height: 63px`** added to `:root` — used by drawer, PayeeLookup panel, UserGuide panel instead of hardcoded `63px`.

**`hide-on-tablet` utility class** added (hides at ≤768px); Transactions header button changed from `hide-on-mobile` to `hide-on-tablet`.

### Design Improvements ✅

**Upload page — full visual redesign:**
- Animated gradient orbs via `::before` / `::after` (blue top-right, purple bottom-left, CSS keyframe animations `upload-orb-a` / `upload-orb-b`)
- Glassmorphic card: `backdrop-filter: blur(28px) saturate(1.6)`, gradient border `rgba(79,142,247,0.18)`, layered `box-shadow`, card lifts 4px on hover
- Format tags restyled as rounded pills with accent-tinted border
- `overflow: hidden` + `height: 100dvh` (with `100vh` fallback) — page is locked to viewport, no scrollbar
- `?` guide button is positioned `absolute` inside the card (top-right corner, 32×32px), not fixed to the screen

**KPI cards:**
- Colour stripe `::before` has matching coloured `box-shadow` glow (green/red/blue/yellow/purple)
- Cards lift 2px on hover (`transform: translateY(-2px)`)

**Chart cards:**
- Subtle accent border (`rgba(79,142,247,0.18)`) + deeper shadow on hover

**Header:**
- Darker gradient (`#1a1d27 → #0f1220`), added `box-shadow` with faint blue glow accent line

**Charts — mobile label density:**
- `maxTicksLimit: 7` + `autoSkip: true` on x-axis (`chartSetup.js`) — prevents label pile-up when many periods loaded
- Doughnut legend: `position: 'bottom'` on screens ≤600px wide (was `'right'`, which overflowed on mobile)
- Breakdown doughnut card uses `h-360`; mobile height raised to 300px for bottom legend room
- Dashboard mobile `padding-bottom` increased from 56px to 72px (+ safe-area) — last chart clears bottom nav

### `?` User Guide on Upload/Entry Page ✅

- `UploadZone` renders the `?` button inside the card (position: absolute, top-right corner of the card) — not floating over the screen
- Button click calls `e.stopPropagation()` so it doesn't trigger the card's file-picker click
- Credit line ("Designed by Adnan Tawheed") moved inside the card at the bottom
- Opens `<UserGuide fullscreen />` — guide panel is fullscreen (`top: 0; height: 100dvh`) since there is no header on the upload stage
- `UserGuide` accepts a `fullscreen` prop; adds `.ug-full` CSS class when true
- Dashboard header `?` is unchanged — opens guide anchored below the header as before

### Item 1 — Mobile PWA Original Planning Table

| Step | What |
|---|---|
| A | Service worker via `vite-plugin-pwa` — caches app shell so it loads offline and is installable |
| B | PWA icons — 192×192 and 512×512 PNG icons (current SVG favicon works but some Android launchers need PNG) |
| C | Swipe-to-close drawer — detect horizontal swipe (touchstart/touchmove/touchend) on the drawer |
| D | Virtual list in TransactionDrawer — large statement files (1000+ rows) freeze on mobile; replace the table body with a windowed renderer |
| E | Lazy-load heavy components — `React.lazy()` + Suspense for Charts and SpotlightSection so the upload screen loads instantly |
| F | Landscape layout — test and fix layout at 667×375 (iPhone landscape) |
| G | Prevent double-tap zoom on buttons (`touch-action: manipulation` everywhere) |

Note: D (Virtual list) was skipped — TransactionDrawer's 25-row pagination already prevents large DOM renders.

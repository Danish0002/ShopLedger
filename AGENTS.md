# ShopLedger

## Stack

- Node.js with CommonJS modules, Express 4, and the `body-parser` JSON middleware.
- `server.js` serves the plain HTML, CSS, and JavaScript in `public/`, mounts the routers under `/api`, and serves the printable invoice.
- `config.js` holds shop details, GST rates, coupon definitions, and inventory defaults. Runtime data is stored in `data/db.json`.

## Module map

- `routes/customers.js` lists Khata customers and recent settlements and records settlement payments.
- `routes/orders.js` lists, retrieves, creates, and cancels orders.
- `routes/products.js` lists products with sellable stock and exposes active coupons.
- `routes/reports.js` serves dashboard and GST reconciliation reports, cart pricing previews, and admin export.
- `lib/coupons.js` normalizes codes, validates coupon eligibility, and calculates discounts.
- `lib/dates.js` formats dates, normalizes date strings, and derives fiscal-year labels.
- `lib/inventory.js` looks up products, checks sellable stock, deducts physical stock, releases holds, and summarizes inventory.
- `lib/invoice.js` calculates invoice figures and renders printable HTML.
- `lib/ledger.js` manages Khata charges, reversals, settlements, and balances.
- `lib/orders.js` creates, retrieves, lists, and cancels order records.
- `lib/pricing.js` computes checkout subtotals, discounts, line GST, and order totals.
- `lib/reports.js` summarizes dashboard metrics and reconciles invoice figures with stored order totals and tax.
- `lib/store.js` reads and writes `data/db.json` synchronously and maintains the audit log.
- `lib/tax.js` resolves GST rates and splits GST into CGST and SGST.

## Commands

- Start the app from the repo root with `node server.js`.
- Run tests from the repo root with `node --test`. The package's `test` script is a placeholder that exits with an error.

## Rules

1. Write characterization tests before changing behaviour.
2. Change only the modules the ticket is about.
3. Tests must use in-memory data and must never read or write `data/db.json`.
4. Add no dependencies.
5. Make the smallest fix that works.

## Current ticket

The invoice total and GST breakdown do not match what the customer was billed. Checkout calculates and stores order totals, and the printable invoice independently recalculates its figures.

Allowed files are `lib/invoice.js` and, only if truly needed, `lib/tax.js`.

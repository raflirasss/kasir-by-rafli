# Development Roadmap — Kasir by Rafli

The platform is built in eight phases. A phase is finished only when its exit
criteria are met and its tests are green; the next major phase does not start
while critical tests of the current one fail.

**Current position: Phases 1 and 2 complete; Phase 3 done except QRIS (2026-12-10). QRIS waits until the owner has registered with a QRIS provider (owner's decision). Phase 4 (offline) complete. Phase 5 (inventory) complete except production batches and ingredient-using modifiers. Phase 6 (restaurant) complete except kitchen stations and per-item status. Phase 7 (advanced SaaS) complete (reports, customers and loyalty); plans and billing dropped by the owner's decision: the app is a free portfolio project. Phase 8 (production readiness) is next.**

## Phase summary

| Phase | Theme                | Depends on                           |
| ----- | -------------------- | ------------------------------------ |
| 1     | Foundation           | —                                    |
| 2     | Core POS             | 1                                    |
| 3     | Payment              | 2                                    |
| 4     | Offline              | 2 (3 for the "no QRIS offline" rule) |
| 5     | Inventory            | 2                                    |
| 6     | Restaurant           | 2, 3                                 |
| 7     | Advanced SaaS        | 2, 5                                 |
| 8     | Production readiness | all                                  |

## Phase 1 — Foundation (complete)

Scope: project setup, database connection, authentication, tenant management,
branch management, RBAC, base design system.

### Implementation checklist

- [x] Environment and scaffold (PHP 8.4, Composer, PostgreSQL 17, Laravel 13 React starter kit, Pest)
- [x] UUID users (users, sessions, passkeys)
- [x] Tenancy tables (`tenants`, `tenant_settings`, `tenant_users`) with Row Level Security
- [x] `TenantContext` and `ResolveTenant` middleware (tenant resolved on the server only)
- [x] `BelongsToTenant` global scope (fail-closed without a tenant)
- [x] Permission catalog, per-tenant roles, `Authorizer` (Gate integration)
- [x] Branches CRUD and per-member branch access
- [x] Onboarding: register a business (tenant + system roles + owner membership + main branch)
- [x] Team members and email invitations
- [x] Audit log (append-only)
- [x] Tenant and branch switcher
- [x] Neo Brutalism design system (tokens, restyled shadcn/ui primitives)
- [x] Dashboard bento (business overview from real Phase 1 data)
- [x] Tenant-isolation test suite (including RLS with the Eloquent scope removed)

### Exit criteria

- Starter-kit auth tests still pass on PostgreSQL.
- Tests cover: onboarding, tenant resolution and switching, branch CRUD and
  branch access, role and permission enforcement, invitations (create, accept,
  expiry, revoke, email mismatch), audit writes.
- Isolation tests prove a member of tenant A cannot read or modify tenant B's
  rows through any Phase 1 route, and that RLS blocks access even when the
  Eloquent scope is bypassed.
- A test asserts every table with a `tenant_id` column has RLS enabled and
  forced.
- `npm run build`, `npm run types:check` and the PHP static checks pass.

### Verification record (2026-12-10)

| Check                                                | Result                                      |
| ---------------------------------------------------- | ------------------------------------------- |
| `php artisan test` (Pest, PostgreSQL 17, RLS on)     | 130 passed, 695 assertions                  |
| `vendor/bin/phpstan analyse` (Larastan level 7)      | 0 errors                                    |
| `vendor/bin/pint --test`                             | passed                                      |
| `npm run types:check`, `npm run check`               | passed                                      |
| `npm run build`                                      | passed                                      |
| `php artisan tenancy:doctor` (development database)  | all 5 checks OK                             |
| Manual browser pass (desktop 1280 px, mobile 375 px) | see DEVELOPMENT_LOG.md for what was covered |

### Not covered in Phase 1 (carried forward)

- No Playwright end-to-end tests yet; the browser pass was manual.
- Dark mode uses the same tokens and renders, but was only spot-checked.
- Starter-kit screens that were not redesigned still have English copy:
  password reset, two-factor challenge, and the account settings pages.
- `lang/id` validation messages are not installed, so framework validation
  errors appear in English; custom messages are Indonesian.
- Never run against Supabase: no credentials were available. The connection
  rules are documented in ARCHITECTURE.md §3.4 and checked by `tenancy:doctor`.
- `docker-compose.yml` was written but not run (no Docker on the dev machine).

## Phase 2 — Core POS (complete)

Scope: product catalog, categories, POS interface, cart, checkout, cash
payment, receipts, cashier shifts (cash sessions), transaction history.

### Built (2026-12-10)

- [x] Catalog module: tax rates (basis points, inclusive/exclusive), categories,
      products with variants (a product without variants has one implicit
      variant), SKU and barcode unique per business, archive instead of delete
- [x] Sales module: cash sessions (shifts) with an append-only cash ledger,
      cash in/out with reasons, closing with expected vs counted and the
      difference recorded
- [x] Checkout in one transaction: server-side prices and taxes, the shown
      total is compared (a stale total is refused), snapshots on every line,
      idempotent `client_uuid`, order numbers per branch and business day
- [x] Order status and payment status as separate columns
- [x] Void while the shift is open: permission `order.void`, reason required,
      negative cash movement, record kept
- [x] Transaction history with filters and totals, branch-limited
- [x] Receipts at 58 mm and 80 mm (browser print), in the branch's time zone
- [x] POS screen: search, category filter, barcode/SKU entry, variants, notes,
      keyboard shortcuts (`/` search, `F2` pay), quick-cash buttons, cart kept
      across reloads with its checkout id
- [x] Permissions `catalog.view`, `catalog.manage`, `pos.use`, `order.view`,
      `order.void`, `shift.view`; upgrade migration grants them to existing
      businesses' built-in roles
- [x] Financial rows cannot be deleted at the database level (no RLS delete
      policy); order lines and cash movements cannot be updated

### Exit criteria status

| Criterion                                               | Status                                                       |
| ------------------------------------------------------- | ------------------------------------------------------------ |
| Checkout in one transaction with server-computed totals | met (tests)                                                  |
| Lines snapshot name, price, tax and cost                | met (tests)                                                  |
| Shift expected vs counted is correct                    | met (tests + browser)                                        |
| Void requires permission                                | met (tests + browser)                                        |
| Receipt at 58 mm and 80 mm                              | met: renders; printing on a real thermal printer not checked |
| Tests for every operation                               | met: 94 new tests (Pest)                                     |
| First Playwright E2E for the cash sale path             | met: `tests/e2e/cash-sale.spec.ts` (Chromium)                |

### Verification record (2026-12-10)

| Check                                            | Result                                  |
| ------------------------------------------------ | --------------------------------------- |
| Pest, full suite on PostgreSQL 17 (RLS enforced) | 188 passed, 1133 assertions             |
| PHPStan level 7 / Pint                           | 0 errors / clean                        |
| TypeScript, lint, production build               | pass                                    |
| `tenancy:doctor` after the Phase 2 migrations    | all new tables have forced RLS          |
| Browser: cashier opens shift, sells, cash-out    | OK (Rp 53.900 sale, change Rp 46.100)   |
| Browser: owner creates product, voids sale       | OK; shift expected cash Rp 185.000      |
| Browser: receipt page (80 mm)                    | OK; lines, tax, cash and change correct |

E2E (added the same day): `npm run test:e2e` runs `tests/e2e/cash-sale.spec.ts`
in Chromium against a server on port 8010 and the `kasir_e2e` database,
which is wiped and re-seeded on every run. It covers: cashier opens a shift,
picks a variant, adds an item by SKU, pays with F2 and gets the right change,
finds the sale in history and on the receipt, cannot void; the owner voids
it and the shift's expected cash returns to the opening float. Passed twice
in a row; a deliberately wrong expected amount made it fail.

Found during verification and fixed: the shift detail page failed with an
ambiguous SQL column (caught by a test); receipts opened the print dialog
automatically, which froze an embedded browser, so auto-print is now only
used by the print buttons (`?print=1`); receipt lines showed after-tax
amounts that did not add up to the subtotal.

### Second part (2026-12-10, same day)

- [x] Hold and resume carts (POS-3): held carts belong to the branch, store
      choices only (no prices), are re-priced when resumed and paid; resuming
      locks and deletes the row so two cashiers cannot take the same cart;
      at most 30 per branch; discarding is audited
- [x] Modifier groups and options (CAT-2): min/max choices per group, price
      deltas added to the unit price, validated on the server (required
      groups, max picks, options of other products, archived options), and
      snapshotted per order line (`order_item_modifiers`, append-only)
- [x] Discounts (CAT-5): predefined percent or fixed order discounts with
      minimum spend and optional schedule; applying one needs the new
      `discount.apply` permission; the amount is allocated to lines (largest
      remainder, adds up exactly) and tax is charged on the discounted amount;
      the order keeps a snapshot of the discount
- [x] Service charge per branch (POS-2): basis points on subtotal after
      discount, not taxed, snapshotted on the order
- [x] Branch prices (CAT-4): a per-branch override of a variant's price,
      used by the cashier screen and checkout of that branch only
- [x] Receipts and order detail show modifiers, discount and service charge
- [x] One pricing service (`CartPricer`) for checkout and held-cart estimates,
      mirrored in TypeScript for display only

Second-part checks: Pest 224 passed (1425 assertions), PHPStan 0 errors,
TypeScript, lint and build pass, `tenancy:doctor` OK on the new tables.
Playwright: 2 tests pass (the cash sale with void, and modifiers + hold/resume

- discount). Browser: catalog settings page, creating a 12,5% discount
  through its dialog, saving a branch price and modifier groups on a product.

### Carried forward

- Product images and units (CAT-1): images need object storage
  (Supabase Storage credentials are not configured); units belong with
  inventory in Phase 5
- Digital receipt (send by WhatsApp or email) and receipt branding settings:
  needs a messaging provider; planned with Phase 3 notifications
- A manager closing another cashier's abandoned shift (today only the
  cashier who opened it can close it)
- Manual (open-amount) discounts and per-item discounts: only predefined
  order discounts exist, by design, until there is an approval flow
- Not exercised in the browser: closing a shift through its dialog and the
  branch service-charge field (both covered by HTTP tests)

## Phase 3 — Payment

Scope: payment gateway abstraction, Midtrans or Xendit integration, dynamic
QRIS, webhook verification, reconciliation, refund workflow.

Exit criteria: payments become `paid` only via verified webhook or server-side
status query; tests for invalid signature, duplicate webhook, wrong amount,
wrong reference, expiry and refund; provider sandbox verified with real
sandbox credentials supplied by the owner (none are invented).

### Built without a provider (2026-12-10)

The owner decided QRIS waits until they have registered with a QRIS
provider. Everything that needs no provider was built:

- [x] Card payments on a standalone EDC terminal: the cashier records the
      approval code from the slip; stored as `method = card`,
      `confirmed_via = edc_slip` (database check constraints), no PAN/CVV
      column exists
- [x] Split payment: part card, rest cash; only the cash part enters the
      drawer ledger; change is computed on the cash part
- [x] Void of a split sale returns only the cash part from the drawer and
      tells the user to void the card part on the terminal
- [x] Refund workflow (`order.refund`): full refund of a sale whose shift is
      closed; cash paid out of the refunder's own open shift (refused if the
      drawer does not hold enough), card part recorded with the terminal's
      refund code; `refunds` table append-only, one per order; order stays
      `completed`, payment status becomes `refunded`; refunded sales leave
      the revenue total and have their own filter
- [x] Shift reconciliation for cards: card total per shift, and the EDC
      settlement total can be entered at closing and is shown next to it
- [x] `shift.manage`: a manager closes a shift a cashier left open; the
      audit entry names whose shift it was

Checks: Pest 236 passed (1567 assertions), PHPStan 0, TypeScript/lint/build
pass, Playwright 3/3 (adds split payment). Browser: cash sale, closing a
shift through its dialog with an EDC settlement value, opening a new shift,
refunding the earlier sale from it.

### Not built (waiting for the provider)

- Payment gateway abstraction, QRIS driver, webhook endpoint, signature
  verification, payment events, expiry, status query, provider refunds.
  Requirements for that work are fixed in SECURITY.md §7 and stay in force.
- Partial refunds (per line or amount) and refunds across branches.

## Phase 4 — Offline

Scope: PWA, IndexedDB, offline cash transactions, synchronisation engine,
conflict handling.

Exit criteria: idempotent sync (replaying an operation creates nothing new);
server re-validates tenant, branch, product and price; conflicts produce
explicit records; QRIS is blocked offline; sync status is visible in the UI;
E2E test with the network disabled.

### Built (2026-12-10) — complete

- [x] Offline sales at the till: when the device has no connection (or the
      payment request fails for lack of network), the sale is kept in
      IndexedDB on the device, per user, with the same `client_uuid`
- [x] Sync engine: `POST /pos/sync`, batches of up to 50; every sale is
      checked again on the server (shift is the cashier's own, tenant scope,
      products, modifiers, discount, prices); idempotent on `client_uuid`
      (replay → `duplicate`); automatic on reconnect and every 30 s while
      sales are waiting
- [x] Conflicts as records (`offline_sale_conflicts`): price changed,
      product archived, discount no longer valid, shift already closed.
      Manager decision with `offline.resolve`: accept (order in the original
      shift, lines at server prices, total as paid, difference in
      `adjustment_total`) or reject with a note. Never deleted.
- [x] Device clock not trusted: sale time is kept inside the shift
- [x] Sync status on the cashier screen (Online/Offline, waiting, rejected);
      warning on the close-shift dialog when this device still holds sales
      of that shift
- [x] PWA: web manifest and service worker; the cashier page and built
      assets are cached so a reload without network still opens the till.
      The cached page is removed on logout.
- [x] Offline orders marked "Offline" in history, detail and receipt (with
      the adjustment line)
- [x] QRIS blocked offline: there is no QRIS method at all yet; offline
      accepts cash and EDC-slip card payments only (the EDC terminal works
      on its own connection and the slip is the confirmation)

Checks: Pest 245 passed (1685 assertions), PHPStan 0, TypeScript/lint/build
pass, Playwright 4/4 — the new test sells with the network disabled, reloads
offline, comes back online and finds the order once. Browser: stale-price
conflict accepted from the review page; order shows the adjustment.

### Known limits

- The offline catalog is the last cashier page loaded on that device; there
  is no separate catalog download.
- No offline shift opening, voids, refunds or held carts.
- No device registration: sync runs in the user's session (`device_id` is
  for tracing only). An expired session means signing in again before the
  queue can be sent; the queue stays on the device for that user.
- Offline reload needs the cashier page to have been opened online once on
  that device, over https or localhost.
- Stock never blocks a sale (Phase 5), so offline sales cause no stock
  conflicts; a balance may go below zero and is flagged on the stock page.

## Phase 5 — Inventory

Scope: stock ledger, stock adjustment, suppliers, purchase orders, receiving,
inventory reports (plus opname, transfers, recipes/BOM for food businesses).

Exit criteria: balances always equal the sum of ledger movements; concurrent
sales do not corrupt balances; sales and refunds post movements; tests for
each movement type.

### Part 1 built (2026-12-10)

- [x] Inventory items per business: ingredients (g, kg, ml, liter, pcs) and
      sellable variants counted per piece; stock per branch
- [x] Append-only `stock_movements` ledger; `stock_balances` kept by a
      database trigger in the same transaction under a row lock; the
      application cannot write balances (policy), movements cannot be
      changed or deleted (RLS + model guard)
- [x] Moving-average valuation in the trigger; cost of goods stored on each
      sold line (`order_items.cost_amount`)
- [x] Recipes (BOM): ingredients per sold unit; a variant is either counted
      per piece or uses a recipe, never both
- [x] Sales deduct stock (never blocked; balances may go below zero and are
      flagged); voids return it at the value it left with; refunds return
      it only when the cashier ticks "Kembalikan barang ke stok"
- [x] Manual adjustments with reason and optional unit cost (opening
      stock), wastage, stock opname with a kept count sheet
- [x] Stock page (value, low stock, negative), movement history with
      filters, recipe editor; permissions `inventory.view`,
      `inventory.manage`; all changes audited
- [x] Demo data: beans, milk, palm sugar with recipes for the coffees,
      croissants per piece, opening stock in both branches

Checks: Pest 255 passed (1790 assertions; new `InventoryTest`, 10 tests),
PHPStan 0, TypeScript/lint/build pass, Playwright 5/5 (adds wastage and a
stock count with "2.500,5"). Browser: ingredient added with opening stock.

Not proven by an automated test: two sales of the same item in parallel.
The trigger locks the balance row (`SELECT … FOR UPDATE`), so they queue;
a single PHP test process cannot run two transactions at once.

### Part 2 built (2026-12-10)

- [x] Suppliers (shared by all branches; archived, never deleted; unique
      name)
- [x] Purchase orders per branch with running numbers `PO-YYMM-0001`;
      line price is the whole line in rupiah (per-gram prices are
      fractions); "received now" for buying at the market
- [x] Goods receiving in parts: each receipt is append-only and posts
      `purchase` movements at its share of the line price; the receipt that
      completes a line takes the rest, so no rupiah is lost to rounding;
      receiving more than ordered is refused under the order lock
- [x] Ending an order: cancelled when nothing arrived, closed when part did
- [x] Transfers `TRF-YYMM-0001`: stock leaves the sender at its average
      (`transfer_out`), is in transit, and arrives with the same value when
      the destination receives it (`transfer_in`); the sender can cancel
      while in transit and the stock returns; sending more than the sender
      has is refused
- [x] Permission `purchasing.manage` (manager template); transfers use
      `inventory.manage`; pages for suppliers, orders, receiving, transfers;
      every step audited
- [x] Demo data: three suppliers

Checks: Pest 263 passed (1877 assertions; new `PurchasingTest`, 8 tests),
PHPStan 0, TypeScript/lint/build pass, Playwright 6/6 (adds a partial
receipt, closing the order, and a transfer received by the other branch).
Browser: supplier added, purchase order received at once, stock value
rose by the purchase.

Not built (moved to later):

- [ ] Production batches (making croissants from flour and butter)
- [ ] Modifiers that use ingredients (e.g. oat milk instead of milk)
- [ ] Receiving at a price different from the order, supplier returns,
      payables to suppliers
- [ ] Receiving a transfer with a different quantity (today: receive all,
      then record the difference as wastage)

## Phase 6 — Restaurant

Scope: table management, QR ordering, Kitchen Display System, queue
management, realtime updates (Laravel Reverb).

Exit criteria: QR tokens are opaque and rotatable; public ordering cannot reach
another table, branch or tenant; realtime channels are authorised per tenant
and branch; queue numbering is configurable per branch and session.

### Part 1 built (2026-12-10)

- [x] Tables per branch (name unique per branch, area, seats, in use or
      not; archived, never deleted)
- [x] Takeaway or dine in on every sale, with optional table and name to
      call; kept on the order (table name snapshotted), shown on the
      receipt and the order page; offline sales carry them too
- [x] Queue numbers per branch, optional, restarting every day or every
      shift (one atomic counter per branch and scope)
- [x] Kitchen display (`/kitchen`): one ticket per order with kitchen
      lines, new → preparing → ready → collected, oldest first, age in
      minutes, refreshed every 5 s (Inertia polling); a stale tap from a
      second screen is refused; a void takes an open ticket off
- [x] Products choose "send to kitchen" (default on); each sold line keeps
      whether it went to the kitchen
- [x] Permissions `restaurant.manage` (tables, kitchen/queue settings;
      manager) and `kitchen.use` (manager, cashier); a custom "Dapur" role
      can hold `kitchen.use` alone
- [x] Demo: Pusat has six tables, kitchen display and queue numbers on;
      croissants skip the kitchen

Checks: Pest 271 passed (1992 assertions; new `RestaurantTest`, 8 tests),
PHPStan 0, TypeScript/lint/build pass, Playwright 7/7 (adds a dine-in sale
with table, name and queue number followed through the kitchen display).
Browser: settings, a table, a dine-in sale (queue 1, table A1), the ticket
on the kitchen display.

### Part 2 built (2026-12-10)

- [x] Open bills: "Simpan sebagai tagihan" at the till sends the order to
      the kitchen now; it is paid later from "Tagihan" into the shift of
      whoever takes the money (it survives the shift that opened it).
      Cancelling an unpaid bill needs `order.void`; stock comes back.
- [x] QR code per table: random 40-character token, stored as a SHA-256
      hash (lookup) and encrypted (to print again); replaceable, which
      kills printed copies; the URL holds nothing else
- [x] Public menu and ordering without an account (`/t/{token}`), mobile
      first; branch switch "Pesan lewat QR meja"; rate limited per address
      and per code; at most 3 unconfirmed orders per table
- [x] QR orders wait for staff ("Terima" / "Tolak") before they get a queue
      number and reach the kitchen; guests follow their order on a status
      page (opaque reference, refreshed every 10 s) and pay at the till
- [x] Order and payment status kept apart: `open/unpaid` →
      `completed/paid`, or `voided`; open bills are not revenue
- [x] Printable QR cards per branch; demo tables at Pusat have codes

Checks: Pest 280 passed (2193 assertions; new `OpenOrderTest`, 9 tests),
PHPStan 0, TypeScript/lint/build pass, Playwright 8/8 (adds a guest on a
phone ordering from table A2, the cashier accepting and taking the money,
the guest seeing "Lunas"). Browser: QR switched on, QR card printed,
guest menu with sizes on a phone, order sent, accepted at the till.

### Part 3 built (2026-12-10)

- [x] Realtime with Laravel Reverb: private channels
      `tenant.{t}.branch.{b}.kitchen` (`kitchen.use`) and `.orders`
      (`pos.use`), authorised against the session's tenant, branch access
      and permission; messages carry no data, screens reload their own
      authorised props
- [x] Kitchen display, bills page, the till's bills badge and the guest's
      order page update at once; they fall back to polling when the relay
      is unreachable (5–30 s) and say which mode they are in
- [x] Sent after commit, once per channel per request; a relay failure is
      logged and never fails a sale (2 s timeout)
- [x] Public queue display (`/queue/{token}`) for a screen facing
      customers: numbers being made and ready to collect, nothing else;
      secret link per branch, hashed and replaceable
- [x] Clients cannot send messages to each other (`accept_client_events_from`
      = none)

Checks: Pest 285 passed (2267 assertions; new `RealtimeTest`, 5 tests),
PHPStan 0, TypeScript/lint/build pass, Playwright 9/9 (adds a sale showing
on the kitchen display and the queue screen in under 3 s, faster than the
fallback poll, with a real Reverb relay). Browser: kitchen display
"Diperbarui langsung.", queue screen connected.

### Later (not in Phase 6)

- [ ] Kitchen stations (bar, kitchen) and per-item status

## Phase 7 — Advanced SaaS

Scope: customer management, loyalty, analytics, subscription plans, feature
entitlements, multi-branch management.

Exit criteria: entitlements enforce branch/employee/terminal limits; reports
reconcile with orders and payments; revenue and profit are reported
separately; subscription billing is isolated from POS payments.

Built in three parts: 1 reports, 2 customers and loyalty, 3 subscription
plans and entitlements.

### Part 1 built (2026-12-10) — reports

- [x] Sales report for a date range and branch (or all branches the member
      may see): sales, discounts, service charge, tax, net sales (without
      tax), refunds on the day they were made, net revenue, cost of goods
      from the stock ledger, gross profit and margin, shown separately
- [x] Reconciliation: payments received for the period's sales against
      their total, with any difference shown
- [x] Voids of paid sales and open bills listed apart, not counted
- [x] Per day (chart and table), per payment method, top products (with a
      mark when cost is incomplete), per branch, per cashier
- [x] CSV exports (daily, products), Excel-friendly, safe against formulas
      in product names; downloads are audited
- [x] Permission `report.view` (owner, admin, manager)
- [x] Home page lists what is built and what is not (it still showed the
      POS, stock, QR ordering and offline as "not available")

Checks: Pest 290 passed (2444 assertions; new `SalesReportTest`, 5 tests),
PHPStan 0, TypeScript/lint/build pass, Playwright 10/10. Chart colour
validated (light and dark) with the dataviz palette checker.

### Part 2 built (2026-12-10) — customers and loyalty

- [x] Points programme per business (off by default): rupiah spent per
      point and rupiah a point pays, set by the owner or a manager
- [x] Customers registered at the till only with their consent (UU PDP),
      one record per phone number (stored as 62…); optional email and
      separate consent for promotions
- [x] Till: find a customer by the full phone number or a few name matches
      (masked numbers, never a list of everyone); points shown on the
      receipt; online only (an offline sale cannot carry a customer)
- [x] Points through an append-only ledger with the balance after each
      entry; the balance can never go below zero (database check)
- [x] Earned on what was spent (without tax, after the part paid with
      points); used as a payment method (`points`), so payments still add up
      to the sale total and the report reconciles
- [x] Void and refund give the points used back and take the points earned
      back (only as far as the balance goes); a refund records the points part
- [x] A bill opened with a customer earns points when it is paid
- [x] Manager pages: customer list and search, ledger and purchases,
      correct data, adjust points with a reason, download the customer's
      data (JSON), erase on request (anonymised; sales stay, points lapse)
- [x] Permission `customer.manage` (owner, admin, manager)

Not built: paying a bill with points from the bills screen (the server
accepts it; the screen does not offer it yet), points expiry, tiers,
promotional messages (consent is recorded, nothing is sent).

Checks: Pest 302 passed (new `LoyaltyTest`, 12 tests), PHPStan 0,
TypeScript/lint/build pass, Playwright 11/11 (register at the till, earn,
pay with points, ledger).

### Part 3 — plans and entitlements: dropped (2026-12-10)

Owner's decision: Kasir by Rafli is a portfolio project, free to use for
everyone, so there are no plans, plan limits or subscription billing. The
exit criteria about entitlements and subscription billing no longer apply;
the ones about reports (reconcile with orders and payments; revenue and
profit separate) are met by part 1. If monetisation is wanted later, the
design notes stay in DATABASE_DESIGN Part B.

## Phase 8 — Production readiness

Scope: security testing, performance testing, backup and recovery, monitoring,
deployment, documentation.

Exit criteria: documented and rehearsed restore; load test of the checkout
path; dependency and security review; deployment images and runbooks.

## Deferred items (known, not forgotten)

| Item                                                            | When                                                | Why deferred                                                                          |
| --------------------------------------------------------------- | --------------------------------------------------- | ------------------------------------------------------------------------------------- |
| Laravel Sanctum install                                         | With the first `/api/v1` endpoint (Phase 2/4)       | Phase 1 is session-based Inertia only; no unused dependency                           |
| Redis (cache/queue) and Laravel Reverb                          | Redis with production deployment; Reverb in Phase 6 | Database drivers are sufficient for Phase 1                                           |
| Docker application image                                        | Phase 8                                             | Docker is not available on the current dev machine, so an image could not be verified |
| i18n extraction to translation files                            | Before a second language is added                   | UI copy is Indonesian and kept out of business logic                                  |
| Subscription plans and entitlements                             | Phase 7                                             | Tenants have no plan column yet                                                       |
| Branch-scoped roles                                             | After Phase 2, on demand                            | Roles are tenant-wide; branch access is a separate list                               |
| Supabase connection                                             | When credentials are provided                       | Local PostgreSQL 17 is used; no credentials are invented                              |
| Indonesian copy for remaining starter-kit screens and `lang/id` | Phase 2, with the i18n decision                     | Not part of the Phase 1 flows                                                         |

# Development Log — Kasir by Rafli

Newest entry first. Each entry records what was done, what was decided and
why, what went wrong, and what was verified. Claims of "works" in this file are
backed by a named check.

---

## 2026-12-10 — Deployment on Vercel and Supabase

### Decisions

1. **Vercel Hobby + Supabase free** for the portfolio site
   `kasir.rafliras.site` (owner's choice; non-commercial use).
2. Laravel runs as one function through the community runtime
   `vercel-php@0.9.0`, region Singapore next to the database.
3. **No Reverb on Vercel**: WebSockets need a long-running server; the
   existing polling fallback takes over (empty `VITE_REVERB_APP_KEY`).
4. Writable paths moved to `/tmp` in `api/index.php`; proxies trusted only
   when the platform sets `VERCEL`.
5. **Wayfinder helpers committed**: the Vercel build image has no PHP to
   generate them; the Vite plugin is skipped there.
6. Supabase project `kasir-by-rafli` (ap-southeast-1) created through the
   Supabase MCP; role `kasir_app` (no superuser, no BYPASSRLS) created
   **without a password**: the owner sets it. Secrets (`APP_KEY`,
   `DB_PASSWORD`, Google secret) are entered by the owner, never by the
   assistant.
7. The session pooler host was found by connecting with a deliberately
   wrong password: the right cluster answers with an authentication error,
   the wrong one with "tenant not found".

### Verified

- Supabase: all migrations ran as `kasir_app`; `tenancy:doctor` passes there
  (no BYPASSRLS, forced RLS, session pooler, Data API roles without table
  privileges). The Supabase security advisor flagged three functions with a
  mutable `search_path`; a migration pins them, advisor now clean.
- A `#` in an unquoted `.env` value starts a comment: passwords with `#`
  must be quoted in `.env.supabase`.
- `VERCEL=1 npm run build` builds without PHP; `api/index.php` served by
  PHP's built-in server renders pages, generates https URLs behind the
  forwarded proto and writes only under `/tmp`.

---

## 2026-12-10 — Google sign-in and Supabase preparation

### Decisions

1. **Google through Laravel Socialite, not Supabase Auth**: Laravel stays
   the authentication and authorization layer (master prompt); two-factor,
   passkeys, invitations and tenant context keep working unchanged.
2. **Supabase as PostgreSQL only**, through the session pooler, as a role
   without BYPASSRLS; Data API roles stripped of table privileges.
3. Accounts made with Google have no password until they set one; they
   confirm sensitive pages with Google.
4. Linking by email only for Google-verified addresses; unverified local
   accounts are cleaned before linking (pre-hijacking).

### Problems found

- A validation closure on an absent field never runs: setting a first
  password skipped the "confirmed recently" check. Moved to the request's
  `after()` hook; the test now proves it is refused without confirmation.
- The Socialite test fake is not a `GoogleProvider`; the controller types
  its provider loosely.
- Security settings and the confirm page were still in English (starter
  kit); translated while adding the password-less mode.

### Verified

- `GoogleLoginTest` (7 tests, Google faked): button/routes only when
  configured; new account; linking a verified account; cleaning an
  unverified one; refusals (unverified Google email, address linked
  elsewhere, cancelled); two-factor still required; confirm with Google and
  set a first password.
- `tenancy:doctor` with the new pooler and Data API checks passes locally.

### Not verified

- A real Google sign-in (needs the owner's OAuth client) and a real
  Supabase project (needs the owner's project); the hardening migration has
  only run where the Supabase roles do not exist.

---

## 2026-12-10 — Phase 7 closed without plans and billing

Owner's decision: the project is a portfolio piece and stays free to use
for everyone. Phase 7 part 3 (subscription plans, plan limits, billing) is
dropped, not deferred. The home page no longer lists "Paket langganan" as
coming. Next: Phase 8 (production readiness).

---

## 2026-12-10 — Phase 7: Advanced SaaS, part 2 (customers and loyalty)

### Decisions

1. **Points as a payment method**, not a discount: the sale keeps its real
   prices and tax, payments still add up to the total, and reports
   reconcile without special cases.
2. **Earn on money actually spent** (without tax, after points), so points
   cannot buy points.
3. **Reversal stops at zero**: if earned points were already spent, the
   rest is not chased (no negative balances).
4. **Erasure anonymises** instead of deleting: orders and reports stay
   correct, the person cannot be identified. Remaining points lapse,
   recorded in the ledger.
5. **No personal data in audit logs**, because those cannot be deleted.
6. **Online only**: balances cannot be checked on an offline device, so an
   offline sale cannot carry a customer; the till says so.
7. **Till lookup is narrow**: the full phone number, or at least three
   letters of a name for a few matches, numbers masked.

### Problems found

- End-to-end test caught a 500 after a successful sale: a new order in
  memory had no value for `points_redeemed` (database default not loaded),
  which broke the receipt. Fixed with model defaults; the Pest helper now
  checks for the redirect, not just "no validation errors".
- A duplicate phone number aborted the surrounding transaction; saves now
  run in a savepoint.
- RLS append-only tables silently ignore updates and deletes (no error); the
  test checks that nothing changed.
- The success messages used a session key the app does not show; switched
  to the app's toast flash.

### Verified

- Pest 302 passed, including `LoyaltyTest` (12 tests: consent and one
  record per number; narrow lookup and no cross-business matches; earn
  without tax; pay with points and reconcile; overspend, over-total, no
  customer, programme off; other business's and erased customers refused;
  void and refund give points back; reversal stops at zero; manager pages,
  export, erasure without traces in the audit trail; ledger immutable;
  programme settings).
- PHPStan 0; TypeScript, lint and build pass; Playwright 11/11.
- Browser (dev database): customers page and till load without errors
  (the programme was left off on the dev database).

### Not verified

- Paying a bill with points from the bills screen (server path tested only
  through checkout; the screen has no points field yet).

---

## 2026-12-10 — Phase 7: Advanced SaaS, part 1 (reports)

### Decisions

1. **Phase 7 in three parts**: reports first (owners need them most and
   they need no new data), then customers and loyalty, then plans and
   entitlements.
2. **Revenue without tax.** Tax is collected for the state; revenue and
   profit exclude it. Gross totals including tax are shown alongside.
3. **Refunds on the day they happen**, so a past day's report does not
   change after the fact; cost comes back only for restocked goods.
4. **Reconciliation is shown, never forced.** If payments and sales ever
   differ, the report says by how much.
5. **SQL aggregates in PostgreSQL** (one query per figure, all bound
   parameters) rather than loading orders into PHP.
6. **Cost honesty**: untracked items have no cost; the report counts them
   and marks the products, because profit is overstated by them.

### Problems found

- The home page still listed POS, stock, QR ordering, offline mode and
  reports as "not available"; updated to what is built.
- Pest helper `sell()` clashed with another test file; renamed.
- Larastan cannot type raw SQL rows; rows are converted to integer arrays.
- A zero shown as "Rp -0" for discounts and cost; fixed.

### Verified

- Pest 290 passed (2444 assertions), including `SalesReportTest` (5 tests:
  a day with sales, a void, an open bill and a restocked refund gives the
  exact summary and reconciles; breakdowns add up to the summary; empty
  and invalid ranges; cashier, other branch and other business refused;
  CSV with a formula product name stays text).
- PHPStan 0; TypeScript, lint and build pass; Playwright 10/10.
- Browser (dev database): report with reconciliation "Cocok", chart,
  breakdown; home page.

### Not verified

- Very large data sets (query plans at tens of thousands of orders) —
  Phase 8 load test.

---

## 2026-12-10 — Phase 6: Restaurant, part 3 (realtime, queue screen)

### Decisions

1. **Signals, not data, over the socket.** A message only says "look
   again"; the page reloads its props through the normal request. One set
   of access checks (the page's) instead of a second one for socket
   payloads, and nothing leaks if a signal goes astray.
2. **Polling stays as the safety net** (5 s kitchen and queue screen, 10 s
   bills and guest page, 30 s the till's badge; 60–120 s while connected,
   in case a message is missed). The relay is optional infrastructure, not
   a dependency of selling.
3. **Model events trigger the signals** (kitchen ticket saved, open order
   saved), so every path (till, offline sync, QR, kitchen, void) is
   covered without each action remembering to send.
4. **Synchronous send after commit with a 2 s timeout** rather than a
   queued job: no queue worker needed for a small shop, and a down relay
   costs at most one failed connection attempt (refused at once locally).
5. **Kitchen stations and per-item status are deferred**; small shops in
   scope work an order at a time.

### Problems found

- Ambiguous `branch_id` in the queue screen query (join with orders);
  columns qualified.
- In tests the broadcaster is `null`, so channel rules registered at boot
  were attached to it; the channel-auth test re-registers them after
  switching to Reverb.
- The new E2E test depended on earlier tests' shift and branch; made
  self-sufficient.
- `composer` is not on PATH in tool shells; the phar is used (see memory).

### Verified

- Pest 285 passed (2267 assertions), including `RealtimeTest` (5 tests:
  the right channels after a sale, a ticket move and a guest order, none
  for a refused sale; a sale succeeds with the relay down and a warning is
  logged; channel authorisation per tenant, branch, permission and sign-in;
  queue screen numbers only, link replacement, switched off, unknown).
- PHPStan 0; TypeScript, lint and build pass; tenancy doctor passes.
- Playwright 9/9 with a real Reverb relay: a sale on a second device shows
  on the kitchen display and the queue screen within 3 s.
- Browser (dev database, relay running): kitchen display "Diperbarui
  langsung.", queue screen connected (green dot) with numbers 1 and 2.

### Not verified

- Reverb behind TLS / a reverse proxy, and with several app servers
  (needs Redis scaling) — Phase 8 deployment.

---

## 2026-12-10 — Phase 6: Restaurant, part 2 (open bills, QR table ordering)

### Decisions

1. **Checkout split in two**: `OrderBuilder` (prices, lines, stock, table,
   queue, kitchen) and `PaymentRecorder` (card part, cash, drawer). A sale
   uses both at once; a bill or a QR order uses the first now and the
   second when paid. All 271 earlier tests passed unchanged after the split.
2. **Open orders have no shift.** The shift is the one that takes the
   money, so a bill may outlive the shift that opened it and the drawer
   count stays right.
3. **QR orders need staff acceptance** before the kitchen sees them or a
   queue number is spent: a code on a table is public, and a prank should
   cost one tap.
4. **Stock leaves when the order is placed** (as at the till) and comes
   back when it is rejected or cancelled, so the ledger shows what was
   reserved.
5. **No payment from the guest page.** QRIS waits for a provider (owner's
   decision); a guest pays at the till.
6. **Polling, not push, for now** (10 s on bills and the guest status
   page); Reverb is part 3.
7. **Token kept encrypted as well as hashed**, so owners can reprint the
   same card instead of replacing every code after each print.

### Problems found

- Larastan does not see a column made nullable with `->change()`; the
  order list checks `cashier_user_id` instead of the nullable relation.
- A test compared a SQL `sum()` (string) with an integer; cast in the test.
- An E2E selector matched both "Tambah jumlah" and "Tambah · Rp …".
- Guest cart prices wrapped on a phone; fixed.

### Verified

- Pest 280 passed (2193 assertions), including `OpenOrderTest` (9 tests:
  bill across shifts paid by another cashier; cancel needs `order.void`;
  guest order ignores sent ids, waits for acceptance, not payable before;
  reject and the 3-waiting cap; price tampering and retries; unknown,
  replaced, switched-off and inactive codes; tenant and branch isolation;
  QR printing for managers only and no clear-text token; open bills not
  counted as revenue).
- PHPStan 0; TypeScript, lint and build pass; Playwright 8/8.
- Browser (dev database): QR ordering on, QR card for A1, guest menu on a
  375 px phone with sizes, order sent ("Menunggu konfirmasi"), accepted at
  "Tagihan" (queue 2, kitchen "Baru").

### Not verified

- Real phone cameras scanning a printed card (the code holds a plain
  URL; the E2E opens that URL).
- Behaviour behind a proxy: per-address limits need the real client
  address (`TrustProxies`) in production — noted for Phase 8.

---

## 2026-12-10 — Phase 6: Restaurant, part 1 (tables, queue, kitchen display)

### Decisions

1. **Phase 6 in three parts.** Part 1 needs no change to how orders are
   paid (pay first). QR ordering needs orders that are placed before they
   are paid, which touches payments and shifts, so it gets its own part.
   Realtime (Reverb) comes last; until then the kitchen page polls every
   5 seconds, which is honest about being near-realtime.
2. **One ticket per order, status per ticket.** Small kitchens work an
   order at a time; per-item status and stations can come later without
   changing the ticket.
3. **Kitchen routing on the product, recorded on the line.** "Send to
   kitchen" is a product switch; the sold line keeps the decision.
4. **Queue numbers are opt-in per branch** and restart per day or per
   shift, from one atomic counter in the sale transaction.
5. **Offline sales are not refused for a removed table**; they keep "dine
   in" without the table.
6. **`kitchen.use` for cashiers by default**, because in small cafés the
   cashier also hands over the order.

### Problems found

- Adding `kitchen.use` to the cashier template changed four existing
  permission expectations; updated deliberately (one is a migration test
  that now notes the later addition).
- A PHP patch script with `${…}` in double-quoted strings failed halfway;
  redone with nowdoc strings (the first three files had been patched
  correctly).
- The kitchen display's age badge wrapped onto two lines; fixed.

### Verified

- Pest 271 passed (1992 assertions), including `RestaurantTest` (8 tests:
  table, name and queue number; queue reset per shift; foreign, inactive
  and unknown tables refused; kitchen lines only and only when enabled;
  step-by-step ticket with stale taps refused; void cancels an open
  ticket; branch and tenant scoping; table rules and permissions; offline
  sale with a removed table).
- PHPStan 0 errors; TypeScript, lint and build pass.
- Playwright 7/7.
- Browser (dev database): kitchen display and queue numbers turned on,
  table A1 added, dine-in sale got queue number 1 and table A1, ticket on
  the kitchen display.

### Not verified

- Two kitchen screens tapping at the same moment (the lock and the `from`
  check cover it; not run in parallel).

---

## 2026-12-10 — Phase 5: Inventory, part 2 (purchasing and transfers)

### Decisions

1. **A purchase order moves no stock.** Only goods receipts do, as
   `purchase` movements with their cost, so the average follows what was
   actually received.
2. **Line price, not unit price.** Suppliers quote "1 kg for Rp 250.000";
   a per-gram price is a fraction. A partial receipt takes its share of
   the line price, and the receipt that completes the line takes the rest,
   so the receipts add up to the order exactly.
3. **One way to end an order.** Nothing received → cancelled; part received
   → closed. What arrived stays in stock.
4. **Transfers have a transit state.** Stock leaves the sender when sent
   and arrives only when the destination confirms, carrying the sender's
   value. Cancelling returns it to the sender. A different quantity on
   arrival is not supported yet (record wastage after receiving).
5. **Document numbers per month** (`PO-2612-0001`) from one atomic upsert,
   inside the transaction.
6. **`purchasing.manage`** is separate from `inventory.manage`, so a
   business can let someone count stock without letting them order goods.

### Problems found

- Two test helpers clashed with an existing global helper name in another
  Pest file; renamed.
- Playwright: the sixth sign-in of the same account within a minute hit the
  login throttle (5/minute). The throttle stays; the E2E spec now signs in
  through the form once per account and reuses the session.
- Purchase order form: a multi-line note field pushed the supplier field
  out of line; it is a single-line input now.

### Verified

- Pest 263 passed (1877 assertions), including `PurchasingTest` (8 tests:
  partial receipts and their costs, receive at once, over-receiving and
  receiving after the end refused, branch scoping, transfer value carried,
  cancel returns stock, supplier rules, permissions and tenant isolation).
- PHPStan 0 errors; TypeScript, lint and build pass.
- Playwright 6/6.
- Browser (dev database): supplier added; purchase order 1.000 g of beans
  for Rp 260.000 "received now"; inventory value went from Rp 250.000 to
  Rp 510.000.

### Not verified

- Two people receiving the same order at the same moment (the row lock
  makes them queue; not exercised by a parallel test).

---

## 2026-12-10 — Phase 5: Inventory, part 1

### Decisions

1. **The database keeps the balance.** A trigger on the ledger updates the
   balance in the same statement, under a row lock, and computes the value
   of outgoing stock. Balances therefore equal the sum of movements no
   matter which code path wrote the movement, and the app cannot write
   balances at all.
2. **Moving average, fractional per unit.** A gram of coffee can cost
   Rp 0,25, so `avg_cost` is numeric; movement values and line costs are
   whole rupiah.
3. **Sales never wait for stock.** A cashier should not turn a customer away
   because the count is off; negative balances are shown in red instead.
   Manual stock-outs, which are deliberate, cannot exceed the balance.
4. **Void returns stock; refund only on request.** A voided sale did not
   happen. A refunded coffee was made and cannot be sold again.
5. **Per branch, no warehouses yet** (see DATABASE_DESIGN Part A5).
6. **Recipe or per-piece, not both**, so nothing is deducted twice by
   mistake.

### Problems found

- `SELECT … FOR UPDATE` under RLS also applies the table's UPDATE policy.
  The first policy hid balance rows from the locked read, so stock looked
  like zero (the adjust and opname tests caught it), and a direct UPDATE was
  silently skipped instead of failing. Fixed: the UPDATE policy's USING
  clause is the tenant check; the writer check is in WITH CHECK, so locking
  works and a direct write raises an error.
- `migrate:fresh` drops tables but not functions: the trigger function is
  created with `CREATE OR REPLACE`.
- PHPStan flagged bcmath arguments as plain strings; `Quantity` now checks
  values are numeric before computing.

### Verification

Pest 255 passed (`InventoryTest`: moving average, wastage, refused
stock-out, balances not writable, movements immutable, recipe + per-piece
deduction with line cost, negative stock flagged, void and refund with and
without restock, opname sheet, recipe/per-piece exclusion, archive,
permissions, other tenants, balances = sum of movements). PHPStan 0,
TS/lint/build pass, Playwright 5/5. Browser: ingredient added with opening
stock and cost; value shown correctly.

---

## 2026-12-10 — Phase 4: Offline (Phase 4 closed)

### Decisions

1. **The device keeps sales, not decisions.** An offline sale is stored as
   what the cashier picked and what the customer paid. The server prices it
   again when it arrives. If the result differs, a conflict record is made;
   nothing is guessed and nothing is silently re-priced.
2. **Accepting a conflict keeps the money truthful.** The customer paid the
   device total and that cash is in the drawer, so the order's total is the
   device total; lines are at server prices and the difference is stored in
   its own column, shown on the order and the receipt.
3. **Closed shift → reject only.** The drawer was already counted; the cash
   shows up as a difference there. The manager writes how it was handled.
4. **Same `client_uuid` as the failed live attempt.** If the payment did reach
   the server before the connection dropped, the sync reports `duplicate`.
5. **Card payments allowed offline.** The EDC terminal has its own line and
   its slip is the confirmation; nothing about it depends on our server.
   QRIS (not built) must not be allowed offline.
6. **Session-based sync, no device tokens yet.** Simpler and uses the existing
   CSRF and permission checks; device registration can come with Phase 7.
7. **Service worker scope kept small:** the cashier page and hashed assets
   only, forgotten on logout.

### Problems found

- The "synced" toast appeared twice in the E2E run: the browser's `online`
  event and the test's own event both started a sync; the second caller got
  the shared result and reported it again. Fixed: a caller that joins a
  running sync gets an empty outcome.
- PHPStan rejected a closure building result arrays (array shape lost);
  replaced with a typed method.

### Verification

Pest 245 passed (new `OfflineSyncTest`, 9 tests: idempotency, clock
clamping, price/archived/shift-closed conflicts, foreign shifts and other
tenants, inconsistent payments, permission, accept and reject, no delete).
PHPStan 0, TS/lint/build pass. Playwright 4/4, including a sale with the
network disabled, an offline reload, and the sync. Browser: conflict accepted
from the review page, order and receipt show the adjustment.

---

## 2026-12-10 — Phase 3 without QRIS

The owner decided QRIS will be added once they have registered with a QRIS
provider. Built now: EDC card payments, split payments, refunds, card
reconciliation per shift, and managers closing abandoned shifts.

### Decisions

1. **EDC is recorded, not integrated.** The terminal is standalone; the
   cashier types the approval code from the slip. The row says so
   (`confirmed_via = edc_slip`) and the database refuses a card payment
   without a reference or with cash-only fields. No column for card numbers.
2. **Only the cash part is drawer money.** Sale, void and refund movements
   carry the cash portion only; card totals are reconciled separately against
   the terminal's settlement.
3. **Void vs refund.** Open shift → void (the sale is undone). Closed shift →
   refund (the sale stays `completed`, payment `refunded`). The cash comes
   out of the refunder's own open drawer so every rupiah stays in some
   shift's ledger; if their drawer doesn't hold enough, the refund is refused.
4. **Full refunds only** for now, one per order (unique constraint).
5. **`shift.manage`** lets a manager close someone else's shift; the audit
   entry records whose shift it was.

### Problems found

- One Phase 2 test asserted that the owner could not close a cashier's
  shift. That rule changed on purpose; the test now checks that another
  cashier still cannot, and that the owner can, with the audit trail.

### Verification

Pest 236 passed, PHPStan 0, TS/lint/build pass, Playwright 3/3. Browser:
sale, closing a shift through the dialog (first time in the browser), new
shift, refund of the earlier sale.

---

## 2026-12-10 — Phase 2: Core POS, second part (Phase 2 closed)

The user asked to continue through every phase without stopping unless
something breaks or a decision is needed, and to push to GitHub after each
phase.

### Decisions

1. **Held carts store choices, not money.** Like checkout, a held cart is
   re-priced from the catalog when it is shown and when it is paid. Resuming
   deletes it under a row lock, so it cannot be resumed twice. A resumed cart
   gets a new checkout id.
2. **One pricing service.** `CartPricer::quote()` is the only place a cart
   becomes money (checkout, held-cart estimate); `resources/js/lib/money.ts`
   mirrors it for display, and the server still refuses a different total.
3. **Discount before tax, allocated per line.** Tax is charged on what the
   customer actually pays for each line. The order discount is split across
   lines by largest remainder so the shares always add up to the rupiah.
4. **Service charge after discount and untaxed.** Whether a service charge is
   itself taxed depends on local rules; untaxed is the conservative default
   and is stated in the UI hint. Revisit if a tenant needs otherwise.
5. **Only predefined discounts.** No free-typed discount at the till: a
   cashier with `discount.apply` picks from the back-office list. Manual
   discounts need an approval flow first.
6. **Modifiers are validated against the product's groups at checkout**, and
   each sold option is snapshotted, so renaming or repricing an option later
   never changes past sales.

### Problems found and fixed

- A generation script wrote JS template strings through a PHP double-quoted
  string and stopped half way; the remaining edits were re-applied with
  literal strings and checked with the type checker.
- One new test assumed alphabetical order of two groups ("Es" before
  "Gula") the wrong way round; the test now looks them up by name.

### Verification

Pest 224 passed, PHPStan 0, TypeScript/lint/build pass, `tenancy:doctor` OK,
Playwright 2/2 (cash sale with void; modifiers + hold/resume + discount).
Browser: catalog settings, discount dialog with "12,5", product form branch
price and modifier groups.

---

## 2026-12-10 — Phase 2: Core POS, first part (cash sales)

### Decisions

1. **Two new modules.** `Catalog` (tax rates, categories, products,
   variants) and `Sales` (shifts, cash ledger, orders, lines, payments,
   receipts). Sales reads the catalog only inside checkout.
2. **Every sale points at a variant.** A product without variants has one
   unnamed variant, so order lines, SKUs and barcodes live in one place.
3. **The client sends choices, never prices.** Checkout recomputes everything
   and compares the total the cashier saw; a mismatch is refused with the
   current total instead of silently charging a different amount.
4. **Idempotent checkout.** The POS generates a `client_uuid` per cart and
   keeps it (with the cart) in session storage, so a retry after a dropped
   connection or a reload returns the same order. This is also the hook for
   offline sync in Phase 4.
5. **Integer tax arithmetic per line**, rounded half up to the rupiah,
   mirrored in TypeScript for display only.
6. **Ledger, not balance.** Shift cash is the opening float plus the sum of
   append-only movements; a void is a negative movement, never an edit.
7. **Financial rows protected in the database.** No RLS delete policy on
   orders, payments or shifts; no update either on lines and cash movements.
   Even system mode cannot delete them.
8. **Cash only, by construction.** `payments.method` and `confirmed_via`
   check constraints allow only `cash`/`cashier`, so no non-cash payment can
   be marked paid until Phase 3 brings provider confirmation.
9. **Void only while the shift is open.** After closing, the cash has been
   counted; refunds against closed shifts belong with the payments phase.
10. **Existing businesses** get the new permissions on their built-in roles
    through a migration; custom roles are left to the owner.

### Problems found and fixed

- The cashier role now has permissions, which correctly tripped Phase 1's
  escalation guard in one test (a supervisor without `pos.use` could no
  longer manage a cashier). The test was updated; the guard is unchanged.
- Shift detail returned 500: an ambiguous `cash_session_id` in a join, caught
  by a feature test. Replaced the join with an eager-loaded relation and
  added assertions on the page's ledger.
- Order history ordered by `completed_at` only; sales in the same second came
  back in arbitrary order. Added the time-ordered UUIDv7 id as tie-breaker.
- Browser: the receipt page called `window.print()` on load, which froze the
  embedded browser and would also surprise anyone just viewing a receipt.
  Auto-print now happens only from the print buttons (`?print=1`).
- Browser: receipt lines showed after-tax amounts that did not add up to the
  subtotal; lines now show the pre-tax amount.
- Browser: product tiles were cramped next to the cart; the grid is now fluid.

### Verification

Pest 188 passed (1133 assertions), PHPStan 0 errors, Pint clean, TypeScript,
lint and build pass, `tenancy:doctor` OK. Browser pass as the demo cashier
(open shift, variant picker, SKU entry, F2 payment, change, history, receipt,
cash-out) and as the owner (create product, void the cashier's sale, shift
reconciliation Rp 185.000, activity log).

Later the same day: Playwright 1.65 and its Chromium build installed (dev
dependency, ~124 MB browser download, with the user's go-ahead); database
`kasir_e2e` created; `tests/e2e/cash-sale.spec.ts` covers the sale-to-void
path and passes. The web server is started by Playwright with
`php artisan serve --no-reload` so the `DB_DATABASE=kasir_e2e` override
reaches the server; the development database was checked afterwards and is
untouched.

Not done: hold/resume, modifiers, discounts, service charge, branch prices;
see the roadmap's Phase 2 "Not built yet".

---

## 2026-12-10 — Phase 1: Foundation

### Starting point

The project folder was empty and the machine had Node and git only. Nothing
else was installed, so the first job was the environment.

| Installed                    | Where                                     | Notes                                                  |
| ---------------------------- | ----------------------------------------- | ------------------------------------------------------ |
| PHP 8.4.28                   | winget package `PHP.PHP.8.4` (user scope) | `php.ini` created with pgsql, intl, gd, zip, sodium, … |
| Composer 2.11                | `%USERPROFILE%\tools\composer`            | installer checksum verified                            |
| PostgreSQL 17.12 (portable)  | `%USERPROFILE%\tools\pgsql17`, port 5433  | not a Windows service; start with `scripts/dev-db.ps1` |
| Laravel 13 React starter kit | project root                              | Inertia 3, Fortify, Wayfinder, Pest                    |

Not available, therefore not used and not claimed: Docker, Redis, WSL, Supabase
credentials.

### Decisions

1. **Shared schema with `tenant_id`, three isolation layers.** Eloquent global
   scope (fail-closed), policies, and PostgreSQL Row Level Security with forced
   policies and composite foreign keys. Rationale and trade-offs: ARCHITECTURE.md §3.
2. **Users are global, membership is per tenant.** Roles and branch access hang
   off the membership (`tenant_users`), so access never leaks between businesses.
3. **Permissions are a code-owned catalog**; only permissions that are actually
   enforced are listed. Roles are per tenant, with four templates.
4. **UUIDv7 primary keys everywhere**, including the starter kit's users.
5. **Modules under `app/Modules`**, each with its own provider and routes;
   migrations stay in `database/migrations` so ordering is global.
6. **No preselected role when inviting.** The first role in the list is the
   most powerful one, so the inviter must choose.
7. **Deferred, on purpose:** Sanctum, Redis, Reverb, Docker image, i18n
   extraction, Playwright. Listed with reasons in DEVELOPMENT_ROADMAP.md.

### Built

Tenancy, Access, Branches, Team, Onboarding and Audit modules; seven
migrations; the Neo Brutalism design system (tokens, restyled shadcn/ui
primitives, app shell with business and branch switchers); pages for landing,
sign-in, registration, email verification, onboarding, dashboard, branches,
team, invitation landing, roles, activity and business profile; a demo seeder;
`tenancy:doctor` and `permissions:sync` commands.

### Problems found and fixed

Two of these were real defects that the automated tests did not catch. Both
were found by running the application in a browser.

1. **RLS session variables were never written outside the test suite.**
   Symptom: the seeded owner was sent to onboarding as if they had no business.
   Cause: `CACHE_STORE=database` makes Fortify's rate limiter open the database
   connection while providers boot, before the tenancy provider had registered
   its `ConnectionEstablished` listener; the connection never got the hook that
   writes `app.tenant_id` / `app.rls_bypass`. Tests use the array cache store,
   so the timing was different there. The failure was fail-closed (rows hidden,
   nothing exposed). Fix: listen from `register()` and also attach the hook to
   every existing connection in `boot()`. Guard: `RlsSessionBootTest` runs
   `tenancy:doctor` in a separate process with the database cache store; it was
   confirmed to fail against the old wiring and pass with the fix.
2. **Timestamps were shifted by the server's UTC offset.** Symptom: activity
   times came back labelled `+07:00`. Cause: Laravel writes naive UTC strings
   and the PostgreSQL session used the machine's zone, so `timestamptz` values
   were stored seven hours off. Fix: `'timezone' => 'UTC'` on the connection.
   Guard: `DatabaseTimeTest` (failed before the fix).
3. **Route names `tenants.switch` / `branches.switch`** broke the generated
   route helpers (`switch` is a reserved word). Renamed to `*.select`; URLs
   unchanged.
4. **Role deletion reached into another module's table.** Replaced with a
   `RoleDeleting` event that the Team module can veto, plus `ON DELETE SET NULL`
   on `invitations.role_id`.
5. **Static analysis:** 16 PHPStan findings fixed at the source (typed request
   payloads instead of `array<string, mixed>`, correct date types, list types).
   Nothing was suppressed or baselined.
6. **Copy that promised unbuilt features** (branch code as "transaction number
   prefix", branches having "their own stock and reports") was rewritten.

### Verification

| Check                                            | Result                                |
| ------------------------------------------------ | ------------------------------------- |
| Pest on PostgreSQL 17 as the non-privileged role | 130 tests, 695 assertions, all passed |
| PHPStan (Larastan level 7)                       | 0 errors                              |
| Pint                                             | passed                                |
| `npm run types:check`, `npm run check`           | passed                                |
| `npm run build`                                  | passed                                |
| `php artisan tenancy:doctor` on the dev database | 5/5 OK                                |

Isolation tests include: the role has no superuser/`BYPASSRLS`; every
`tenant_id` table has forced RLS; other tenants' rows are invisible with the
Eloquent scope removed and through raw queries; cross-tenant insert is rejected
and update affects zero rows; composite foreign keys block cross-tenant
references; `audit_logs` cannot be updated or deleted even in system mode;
foreign ids return 404 on every Phase 1 route; a client-sent `tenant_id` is
ignored; a forged session tenant falls back to a real membership.

**Manual browser pass** (built assets, `php artisan serve`, seeded demo data):

- Covered at 1280 px: landing, sign-in, dashboard, branch list and creation,
  team list, sending an invitation, invitation landing page (signed in with a
  different email), role list and role creation, activity log, business profile
  form, sign-out, cashier account (restricted navigation, `/team` returns 403).
- Covered at 375 px: dashboard and team (no horizontal overflow).
- No console errors, apart from the expected 403 above.
- **Not exercised in the browser** (covered by HTTP-level tests only):
  registration and email verification, the onboarding submit, accepting an
  invitation, editing/archiving a branch, editing/removing a member, editing/
  deleting a role, saving the business profile, the business and branch
  switchers, password reset, 2FA, passkeys.

### Known limitations

See "Not covered in Phase 1" in DEVELOPMENT_ROADMAP.md. In short: no E2E
tests, English copy remains on some starter-kit screens, framework validation
messages are English, dark mode only spot-checked, never run against Supabase,
`docker-compose.yml` unverified.

Operational notes for this machine: the project lives in a OneDrive folder
(sync can lock `vendor/` and `node_modules/`; consider excluding them or moving
the project), and PostgreSQL must be started manually after a reboot.

Nothing has been committed to git yet; the repository is initialised on `main`
with an empty history.

### Next: Phase 2 — Core POS

Catalog (categories, products, variants, modifiers), POS screen, cart,
server-computed checkout in one transaction, cash payment, receipts, cashier
shifts, transaction history. Design work to settle first: order and payment
state machines as separate fields, receipt numbering per branch, and the
permission keys for cashier operations.

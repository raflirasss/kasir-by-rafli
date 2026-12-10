# API Design — Kasir by Rafli

Two kinds of interface exist in the design:

1. **Web routes (Inertia)** — the back office and, later, the POS screen.
   Session-authenticated, CSRF-protected, return Inertia responses or
   redirects. This is all Phase 1 uses.
2. **JSON API `/api/v1`** — **planned** from Phase 2/4 for POS devices and
   offline sync, authenticated with Laravel Sanctum device tokens. Not
   installed yet.

Provider webhooks and public QR ordering are separate, unauthenticated-by-session
entry points with their own verification (planned, see §4).

## 1. Conventions

### Common to both

- **Tenant and branch are never request parameters.** They come from the
  server-side session (web) or the device token (API).
- **IDs** are UUID strings.
- **Money** is an integer in the smallest currency unit (whole rupiah). No
  decimals, no formatted strings.
- **Rates** are basis points (1100 = 11.00%).
- **Timestamps** are UTC ISO-8601 (`2026-12-10T04:15:00Z`). Clients convert to
  the tenant/branch timezone for display.
- **Authorization** is checked on the server for every request; permission lists
  sent to the frontend only control what is shown.
- **Validation** uses Laravel FormRequests.

### Web (Inertia)

- Mutations are `POST` / `PATCH` / `DELETE` followed by a redirect.
- Validation errors come back as Inertia errors (HTTP 422 for XHR).
- A foreign tenant's resource id resolves to **404**, not 403 (route-model
  binding goes through the tenant scope).
- Missing permission → **403**.

### JSON API (planned)

- Base path `/api/v1`; breaking changes get a new version prefix.
- `Authorization: Bearer <device token>`; a token is bound to one tenant, one
  branch and one device.
- **Idempotency:** every mutating request carries an `Idempotency-Key` header
  (a client-generated UUID). Replays return the stored response; the same key
  with a different body is rejected with `409`.
- **Pagination:** cursor-based — `?cursor=…&limit=…`, response
  `{ "data": [...], "meta": { "next_cursor": "…" } }`.
- **Errors:**

```json
{
    "error": {
        "code": "validation_failed",
        "message": "Human-readable summary.",
        "details": { "items.0.quantity": ["Must be at least 1."] }
    }
}
```

| Status | Meaning                                         |
| ------ | ----------------------------------------------- |
| 401    | Missing or invalid token                        |
| 403    | Authenticated but not permitted                 |
| 404    | Not found (including other tenants' resources)  |
| 409    | Conflict (idempotency mismatch, state conflict) |
| 422    | Validation failed                               |
| 429    | Rate limited                                    |

## 2. Authentication routes (built — from the starter kit)

Provided by Laravel Fortify: login, logout, registration, password reset, email
verification, password confirmation, two-factor challenge and passkeys, plus
account settings under `/settings/profile`, `/settings/security` and
`/settings/appearance`. Run `php artisan route:list` for the exact list.

## 3. Phase 1 web routes

**Built. Checked against `php artisan route:list --except-vendor` on 2026-12-10 (30 application routes).** All routes
except the invitation landing page require `auth` and `verified`; all routes
below `/dashboard` in this table also require the `tenant` middleware.

| Method | Path                             | Purpose                                                    | Permission                              |
| ------ | -------------------------------- | ---------------------------------------------------------- | --------------------------------------- |
| GET    | `/onboarding`                    | Business registration form                                 | authenticated, no tenant needed         |
| POST   | `/onboarding`                    | Create tenant, system roles, owner membership, main branch | authenticated                           |
| POST   | `/tenants/switch`                | Switch current tenant (route name `tenants.select`)        | active membership in the target tenant  |
| POST   | `/branches/switch`               | Switch current branch (route name `branches.select`)       | branch access                           |
| GET    | `/dashboard`                     | Business overview                                          | any member                              |
| GET    | `/branches`                      | List branches                                              | `branch.view`                           |
| POST   | `/branches`                      | Create a branch                                            | `branch.manage`                         |
| PATCH  | `/branches/{branch}`             | Update a branch                                            | `branch.manage`                         |
| DELETE | `/branches/{branch}`             | Soft-delete a branch (not the main branch)                 | `branch.manage`                         |
| GET    | `/team`                          | Members and pending invitations                            | `member.view`                           |
| PATCH  | `/team/members/{member}`         | Change roles, branch access, status                        | `member.manage`                         |
| DELETE | `/team/members/{member}`         | Remove a member (not the owner)                            | `member.manage`                         |
| POST   | `/team/invitations`              | Invite by email with role and branch access                | `member.invite`                         |
| DELETE | `/team/invitations/{invitation}` | Revoke a pending invitation                                | `member.invite`                         |
| GET    | `/invitations/{token}`           | Invitation landing page                                    | public (token)                          |
| POST   | `/invitations/{token}/accept`    | Accept an invitation                                       | authenticated; account email must match |
| GET    | `/roles`                         | List roles and the permission catalog                      | `role.view`                             |
| POST   | `/roles`                         | Create a custom role                                       | `role.manage`                           |
| PATCH  | `/roles/{role}`                  | Update a role (system roles are restricted)                | `role.manage`                           |
| DELETE | `/roles/{role}`                  | Delete an unused custom role                               | `role.manage`                           |
| GET    | `/settings/business`             | Business profile                                           | `tenant.update`                         |
| PATCH  | `/settings/business`             | Update business profile                                    | `tenant.update`                         |
| GET    | `/activity`                      | Audit log                                                  | `audit.view`                            |

Phase 1 permission catalog: `tenant.update`, `branch.view`, `branch.manage`,
`member.view`, `member.invite`, `member.manage`, `role.view`, `role.manage`,
`audit.view`. The owner role grants everything.

Invitation tokens are random, sent only by email, stored as a SHA-256 hash, and
expire.

## 3a. Phase 2 web routes

**Built (2026-12-10).** All require `auth`, `verified` and `tenant`.

| Method            | Path                               | Purpose                                           | Permission                                 |
| ----------------- | ---------------------------------- | ------------------------------------------------- | ------------------------------------------ |
| GET               | `/catalog/products`                | Product list with search and category filter      | `catalog.view`                             |
| GET               | `/catalog/products/create`         | New product form                                  | `catalog.manage`                           |
| POST              | `/catalog/products`                | Create product with variants                      | `catalog.manage`                           |
| GET               | `/catalog/products/{product}/edit` | Edit form                                         | `catalog.manage`                           |
| PUT               | `/catalog/products/{product}`      | Update product; removed variants are archived     | `catalog.manage`                           |
| DELETE            | `/catalog/products/{product}`      | Archive product and its variants                  | `catalog.manage`                           |
| GET               | `/catalog/settings`                | Categories, tax rates, modifier groups, discounts | `catalog.view`                             |
| POST/PUT/DELETE   | `/catalog/modifier-groups[/{id}]`  | Modifier groups with their options                | `catalog.manage`                           |
| POST/PUT/DELETE   | `/catalog/discounts[/{id}]`        | Predefined discounts                              | `catalog.manage`                           |
| POST/PATCH/DELETE | `/catalog/categories[/{category}]` | Manage categories                                 | `catalog.manage`                           |
| POST/PATCH/DELETE | `/catalog/tax-rates[/{taxRate}]`   | Manage tax rates (in-use rates cannot be removed) | `catalog.manage`                           |
| GET               | `/pos`                             | Cashier screen for the current branch             | `pos.use`                                  |
| POST              | `/pos/checkout`                    | Cash sale (throttled 60/min)                      | `pos.use` + own open shift in the branch   |
| POST              | `/pos/held`                        | Hold the current cart                             | `pos.use`                                  |
| POST              | `/pos/held/{id}/resume`            | Take a held cart back (once)                      | `pos.use`, same branch                     |
| DELETE            | `/pos/held/{id}`                   | Discard a held cart (audited)                     | `pos.use` + branch access                  |
| GET               | `/shifts`                          | Shifts: own, or all with `shift.view`             | `pos.use` or `shift.view`                  |
| POST              | `/shifts`                          | Open a shift in the current branch                | `pos.use`                                  |
| GET               | `/shifts/{session}`                | Shift detail and cash ledger                      | own shift, or `shift.view` + branch access |
| POST              | `/shifts/{session}/movements`      | Cash in / cash out with reason                    | the shift's cashier, `pos.use`             |
| POST              | `/shifts/{session}/close`          | Close with counted cash                           | the shift's cashier, `pos.use`             |
| GET               | `/orders`                          | History with date/status/branch/number filters    | `order.view` (branch-limited)              |
| GET               | `/orders/{order}`                  | Order detail                                      | `order.view` + branch access               |
| GET               | `/orders/{order}/receipt`          | Printable receipt (`?width=80`, `?print=1`)       | `order.view` + branch access               |
| POST              | `/orders/{order}/void`             | Void with reason while the shift is open          | `order.void` + branch access               |
| POST              | `/orders/{order}/refund`           | Full refund after the shift closed                | `order.refund` + branch access             |

Checkout body: `client_uuid` (generated per cart), `items[]` (`variant_id`,
`quantity`, `note`, `modifier_option_ids[]`), optional `discount_id` (needs
`discount.apply`), `tendered`, `expected_total`. Prices are never accepted
from the client. `expected_total` is compared with the server's total and a
mismatch is refused with the current total. A repeated `client_uuid` returns
the existing order (`sale.replayed = true` in the flash) instead of creating a
second one; reusing another cashier's or branch's id is refused.

## 4. PLANNED interfaces (not implemented)

Sketches to keep earlier phases compatible. Shapes will be finalised in the
phase that builds them.

### 4.1 POS JSON API — PLANNED (Phase 4, offline devices)

The in-browser POS uses the Inertia routes in §3a. A JSON API for device
tokens (Sanctum) follows with offline sync: same checkout body plus modifier
option ids, discount references and customer; hold/resume endpoints arrive
with that feature.

### 4.2 Payments — partly built

Built (Inertia, see §3a): checkout accepts `card_amount` and
`card_reference` next to `tendered` (cash), and `POST /orders/{order}/refund`
(`reason`, `card_reference` for the card part; needs `order.refund`).
`POST /shifts/{session}/close` accepts `card_settlement_amount`.

Planned for QRIS (not built):

- `POST /api/v1/orders/{order}/payments` — body: `method`, `amount`. Cash is
  recorded immediately. QRIS/e-wallet/transfer create a `pending` payment at
  the provider and return the QR string or redirect data plus `expires_at`.
- `GET /api/v1/payments/{payment}` — current status. The client polls or
  listens on a realtime channel; it never sets the status.
- `POST /api/v1/payments/{payment}/refunds` — permission-gated.
- `POST /webhooks/payments/{provider}` — provider callback. No session, no
  CSRF. Steps: verify signature → store the raw event with unique
  `(provider, provider_event_id)` (duplicates acknowledged and ignored) →
  validate order reference and amount → transition the payment → respond 2xx.
- Externally confirmed EDC payments record the confirming employee and the
  terminal reference, and are labelled `external_edc`.

### 4.3 Offline sync — built (Phase 4)

Built as session routes (same auth and CSRF as the rest of the app):

- `POST /pos/sync` (`pos.sync`, `pos.use`, 30/min) — body
  `{ sales: [...] }`, at most 50. Each sale: `client_uuid`, `shift_id`,
  `sold_at` (device clock), `device_id`, `expected_total`, `tendered`,
  `card_amount`, `card_reference`, `discount_id`, `items[]` (as checkout).
  Response `{ results: [{ client_uuid, status, order_id?, number?,
  conflict_id?, reason?, message? }] }` with status `synced`, `duplicate`,
  `conflict` or `rejected`.
- `GET /pos/offline-conflicts` (`offline.resolve`) — review page.
- `POST /pos/offline-conflicts/{conflict}/accept` (`note` optional) and
  `/reject` (`note` required).

Original plan (a device API with bootstrap) kept for reference:

- `GET /api/v1/sync/bootstrap` — catalog and settings snapshot for the device.
- `POST /api/v1/sync/operations` — batch of offline operations, each with
  `client_uuid`, `device_id`, `created_at_local`, `type`, `payload`.
  Idempotent on `(device_id, client_uuid)`. Per-operation result:
  `applied` (with server id), `duplicate` (with the original server id),
  `conflict` (with a conflict id and reason), or `rejected`.
- Offline operations may only contain cash payments.

### 4.3a Inventory — built (Phase 5, part 1)

Session routes, current branch from the branch switcher:

| Method | Path                             | Purpose                                                | Permission         |
| ------ | -------------------------------- | ------------------------------------------------------ | ------------------ |
| GET    | `/inventory`                     | Stock, value, low stock                                | `inventory.view`   |
| GET    | `/inventory/movements`           | Ledger (filters `item`, `type`)                        | `inventory.view`   |
| POST   | `/inventory/items`               | New ingredient or counted variant (+ opening)          | `inventory.manage` |
| PATCH  | `/inventory/items/{item}`        | Name, unit (before any movement), minimum              | `inventory.manage` |
| DELETE | `/inventory/items/{item}`        | Archive                                                | `inventory.manage` |
| POST   | `/inventory/items/{item}/adjust` | `direction`, `type`, `quantity`, `unit_cost`, `reason` | `inventory.manage` |
| GET    | `/inventory/opname`              | Count sheet and recent counts                          | `inventory.manage` |
| POST   | `/inventory/opname`              | `counts[] {inventory_item_id, counted}`, `note`        | `inventory.manage` |
| GET    | `/inventory/recipes`             | Recipes                                                | `inventory.manage` |
| PUT    | `/inventory/recipes/{variant}`   | Replace `lines[] {inventory_item_id, quantity}`        | `inventory.manage` |

Quantities are strings with a dot and up to three decimals. `POST
/orders/{order}/refund` accepts `restock` (boolean).

### 4.3b Purchasing and transfers — built (Phase 5, part 2)

Orders are handled from their own branch and transfers from either of their
branches (current branch from the switcher); anything else is 404.

| Method | Path                                      | Purpose                                                                                   | Permission          |
| ------ | ----------------------------------------- | ----------------------------------------------------------------------------------------- | ------------------- |
| GET    | `/inventory/suppliers`                    | Suppliers                                                                                 | `purchasing.manage` |
| POST   | `/inventory/suppliers`                    | `name`, `contact_name`, `phone`, `email`, `address`, `note`                               | `purchasing.manage` |
| PATCH  | `/inventory/suppliers/{supplier}`         | Same fields                                                                               | `purchasing.manage` |
| DELETE | `/inventory/suppliers/{supplier}`         | Archive (refused with open orders)                                                        | `purchasing.manage` |
| GET    | `/inventory/purchases`                    | Orders of the branch (`status` = `open`, `all` or a status)                               | `purchasing.manage` |
| GET    | `/inventory/purchases/create`             | Order form                                                                                | `purchasing.manage` |
| POST   | `/inventory/purchases`                    | `supplier_id`, `lines[] {inventory_item_id, quantity, total_cost}`, `note`, `receive_now` | `purchasing.manage` |
| GET    | `/inventory/purchases/{order}`            | Order, lines, receipts                                                                    | `purchasing.manage` |
| POST   | `/inventory/purchases/{order}/receive`    | `lines[] {purchase_order_line_id, quantity}`, `note`                                      | `purchasing.manage` |
| POST   | `/inventory/purchases/{order}/end`        | `reason`; cancels (nothing received) or closes                                            | `purchasing.manage` |
| GET    | `/inventory/transfers`                    | Transfers from or to the branch                                                           | `inventory.view`    |
| GET    | `/inventory/transfers/create`             | Send form                                                                                 | `inventory.manage`  |
| POST   | `/inventory/transfers`                    | `to_branch_id`, `lines[] {inventory_item_id, quantity}`, `note`                           | `inventory.manage`  |
| GET    | `/inventory/transfers/{transfer}`         | Transfer                                                                                  | `inventory.view`    |
| POST   | `/inventory/transfers/{transfer}/receive` | Destination branch only                                                                   | `inventory.manage`  |
| POST   | `/inventory/transfers/{transfer}/cancel`  | `reason`; sending branch only, while in transit                                           | `inventory.manage`  |

### 4.3c Restaurant — built (Phase 6, part 1)

Current branch from the switcher; another branch's table or ticket is 404.

| Method | Path                                | Purpose                                                 | Permission          |
| ------ | ----------------------------------- | ------------------------------------------------------- | ------------------- |
| GET    | `/restaurant`                       | Settings and tables of the branch                       | `restaurant.manage` |
| PUT    | `/restaurant/settings`              | `kitchen_enabled`, `queue_enabled`, `queue_reset`       | `restaurant.manage` |
| POST   | `/restaurant/tables`                | `name`, `area`, `seats`, `is_active`                    | `restaurant.manage` |
| PATCH  | `/restaurant/tables/{table}`        | Same fields                                             | `restaurant.manage` |
| DELETE | `/restaurant/tables/{table}`        | Archive                                                 | `restaurant.manage` |
| GET    | `/kitchen`                          | Open tickets and those collected in the last 30 minutes | `kitchen.use`       |
| POST   | `/kitchen/tickets/{ticket}/advance` | `from` (the status shown); moves one step               | `kitchen.use`       |

`POST /pos/checkout` and each sale in `POST /pos/sync` accept
`service_type` (`takeaway`/`dine_in`), `table_id` and `customer_name`.

### 4.3d Open bills — built (Phase 6, part 2)

| Method | Path                                   | Purpose                                               | Permission                                    |
| ------ | -------------------------------------- | ----------------------------------------------------- | --------------------------------------------- |
| POST   | `/pos/bills`                           | Cart as a bill (same body as checkout, without money) | `pos.use`, open shift                         |
| GET    | `/open-orders`                         | Open bills and QR orders of the branch                | `pos.use`                                     |
| POST   | `/open-orders/{order}/confirm`         | Accept a QR order (queue number, kitchen)             | `pos.use`                                     |
| POST   | `/open-orders/{order}/settle`          | `tendered`, `card_amount`, `card_reference`           | `pos.use`, open shift                         |
| POST   | `/open-orders/{order}/cancel`          | `reason`; rejecting a QR order or cancelling a bill   | `pos.use`; a confirmed bill also `order.void` |
| GET    | `/restaurant/qr`                       | Printable codes (`?table=` for one)                   | `restaurant.manage`                           |
| POST   | `/restaurant/tables/{table}/rotate-qr` | New code; old one stops working                       | `restaurant.manage`                           |

### 4.4 Public QR ordering — built (Phase 6, part 2)

No account. The token (40 letters and digits) decides tenant, branch and
table; every failure is the same 404. Limits: 120 page views a minute per
address; 6 orders a minute per address and 10 per code; 3 unconfirmed
orders per table.

- `GET /t/{token}` — menu at the branch's prices (no SKUs or barcodes).
- `POST /t/{token}/orders` — `client_uuid`, `customer_name`, `items[]`
  (`variant_id`, `quantity` ≤ 50, `note`, `modifier_option_ids`),
  `expected_total`. Any ids for table, branch or tenant are ignored.
- `GET /t/{token}/orders/{ref}` — status of an order of that table only.

### 4.5 Realtime channels — built (Phase 6, part 3)

Laravel Reverb (Pusher protocol). `POST /broadcasting/auth` runs with
`web`, `auth` and `tenant` middleware. Every message is empty: it only means
"reload what you show".

| Channel                                       | Kind    | Event             | Who may listen                                                   |
| --------------------------------------------- | ------- | ----------------- | ---------------------------------------------------------------- |
| `tenant.{tenantId}.branch.{branchId}.kitchen` | private | `kitchen.changed` | session tenant = `tenantId`, branch access, `kitchen.use`        |
| `tenant.{tenantId}.branch.{branchId}.orders`  | private | `orders.changed`  | same, with `pos.use`                                             |
| `queue.{key}`                                 | public  | `queue.changed`   | the queue screen; `key` = HMAC of the branch id with the app key |
| `guest-order.{key}`                           | public  | `order.changed`   | the guest's status page; `key` = HMAC of the order's reference   |

Public queue screen: `GET /queue/{token}` (40 letters and digits; 404 when
unknown, replaced, or the branch does not use the kitchen display and queue
numbers). `POST /restaurant/queue-display/rotate` (`restaurant.manage`)
replaces the link.

### 4.6 Reports — built (Phase 7, part 1)

| Method | Path              | Purpose                                                              | Permission    |
| ------ | ----------------- | -------------------------------------------------------------------- | ------------- |
| GET    | `/reports`        | `from`, `to` (Y-m-d, local; at most 366 days), `branch` (optional)   | `report.view` |
| GET    | `/reports/export` | Same, plus `type` = `daily` or `products`; CSV, audited, 20 a minute | `report.view` |

A branch outside the member's access is 403; without `branch`, every
branch the member may see. Definitions:

- **Sale**: an order `completed`, counted on its business date. Open bills
  and voided orders are not sales.
- **Net sales** = grand total − tax (includes service charge and accepted
  offline price differences).
- **Refund**: on the local date it was made; its net part reduces revenue;
  its cost comes back only when the goods were restocked.
- **Cost of goods**: from the stock ledger at the time of sale; untracked
  lines have none and are counted.
- **Net revenue** = net sales − refunds (net); **gross profit** = net
  revenue − cost of goods; **margin** = gross profit ÷ net revenue.
- **Reconciliation**: payments (paid or later refunded) of the period's
  sales − their grand total; should be 0.
- **Products**: lines of sales not refunded; net = line total − line tax
  (after discount, before service charge).

### 4.7 Customers and loyalty — built (Phase 7, part 2)

| Method | Path                     | Purpose                                                                                        | Permission        |
| ------ | ------------------------ | ---------------------------------------------------------------------------------------------- | ----------------- |
| GET    | `/pos/customers?q=`      | JSON: full phone number (exact) or ≥ 3 letters of a name; at most 8, phone masked; 60 a minute | `pos.use`         |
| POST   | `/pos/customers`         | JSON: register; `consent` must be accepted; 20 a minute                                        | `pos.use`         |
| GET    | `/customers`             | list and search; programme settings                                                            | `customer.manage` |
| PUT    | `/customers/program`     | `enabled`, `spend_per_point`, `point_value`                                                    | `customer.manage` |
| GET    | `/customers/{id}`        | profile, ledger (50), purchases (20)                                                           | `customer.manage` |
| PATCH  | `/customers/{id}`        | correct name, phone, email, promotions consent                                                 | `customer.manage` |
| POST   | `/customers/{id}/points` | adjust ± points with a reason                                                                  | `customer.manage` |
| GET    | `/customers/{id}/export` | the customer's data as JSON; audited; 10 a minute                                              | `customer.manage` |
| POST   | `/customers/{id}/erase`  | `confirm=HAPUS`; anonymise, points lapse                                                       | `customer.manage` |

Checkout (`/pos/checkout`) and paying a bill (`/open-orders/{id}/settle`)
accept `customer_id` and `points`; opening a bill accepts `customer_id`.
The server checks the customer belongs to the business and is not erased,
that the balance covers the points and that their value does not exceed the
total. Offline sales carry no customer.

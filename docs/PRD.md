# Product Requirements — Kasir by Rafli

Living document. Phase numbers refer to
[DEVELOPMENT_ROADMAP.md](DEVELOPMENT_ROADMAP.md). A requirement listed here is
a commitment to build, not a statement that it exists; only Phase 1 is in
progress.

Priority uses MoSCoW: **M** must, **S** should, **C** could, **W** won't (for
now).

## 1. Problem

Small and medium businesses in Indonesia run on a mix of cash drawers,
notebooks, spreadsheets and single-purpose apps. They need one system that
sells quickly, records money correctly, keeps stock honest, works through
unreliable internet, and grows from one stall to several branches — without a
different product per business type.

## 2. Personas

| Persona              | Needs                                                                                     | Main surfaces                             |
| -------------------- | ----------------------------------------------------------------------------------------- | ----------------------------------------- |
| **Owner**            | See the whole business, control who can do what, trust the numbers                        | Dashboard, reports, settings, team, roles |
| **Manager**          | Run one or more branches: stock, staff, shift closing, approvals (void, refund, discount) | Back office scoped to their branches      |
| **Cashier**          | Sell fast, few mistakes, clear payment status, work offline                               | POS screen, cash session                  |
| **Kitchen staff**    | See what to cook, in what order, mark it done                                             | Kitchen Display System                    |
| **Dine-in customer** | Scan, browse, order, follow status — no app install                                       | QR ordering in a browser                  |
| **Platform admin**   | Operate the SaaS: tenants, plans, support                                                 | Platform console (Phase 7+)               |

## 3. Goals and non-goals

Goals:

- A cashier completes a typical cash sale in a few taps or keystrokes.
- Financial and stock records are auditable and never silently rewritten.
- One tenant can never read or change another tenant's data.
- Cash sales continue offline and synchronise without losing or duplicating
  records.
- One codebase serves retail and food businesses through optional modules.

Non-goals:

- Replacing a full accounting system (general ledger, tax filing).
- Being a payment processor: payments go through licensed providers.
- Native mobile apps: the product is a responsive web app and PWA.
- Microservices: the system is a modular monolith.

## 4. Functional requirements

### 4.1 Platform and tenant management

| ID    | Requirement                                                                | Phase | Pri |
| ----- | -------------------------------------------------------------------------- | ----- | --- |
| TEN-1 | A user registers and creates a business (tenant) through onboarding        | 1     | M   |
| TEN-2 | Business profile: name, type, contact, timezone, currency, locale          | 1     | M   |
| TEN-3 | A user can belong to several tenants and switch between them               | 1     | M   |
| TEN-4 | Tenant-level key/value settings                                            | 1     | S   |
| TEN-5 | Every tenant-owned record is scoped; tenant is resolved on the server only | 1     | M   |
| TEN-6 | Tenant suspension blocks access                                            | 1     | S   |
| TEN-7 | Custom tenant domains                                                      | 7     | C   |

### 4.2 Authentication and authorization

| ID     | Requirement                                                         | Phase | Pri |
| ------ | ------------------------------------------------------------------- | ----- | --- |
| AUTH-1 | Email + password login, email verification, password reset          | 1     | M   |
| AUTH-2 | Two-factor authentication and passkeys                              | 1     | S   |
| AUTH-3 | Role-based access control with per-tenant, customisable roles       | 1     | M   |
| AUTH-4 | System roles provisioned per tenant: owner, admin, manager, cashier | 1     | M   |
| AUTH-5 | Employee invitations by email with role and branch access           | 1     | M   |
| AUTH-6 | Device (POS terminal) tokens for the JSON API                       | 2–4   | M   |
| AUTH-7 | Cashier quick-switch (PIN) on a shared terminal                     | 2     | S   |
| AUTH-8 | Roles scoped to a single branch                                     | later | C   |

### 4.3 Branch management

| ID   | Requirement                                                 | Phase | Pri |
| ---- | ----------------------------------------------------------- | ----- | --- |
| BR-1 | Create, edit, deactivate branches; exactly one main branch  | 1     | M   |
| BR-2 | Per-member branch access (all branches or an explicit list) | 1     | M   |
| BR-3 | Active-branch switcher                                      | 1     | M   |
| BR-4 | Branch timezone override                                    | 1     | C   |
| BR-5 | Branch comparison reporting                                 | 7     | S   |

### 4.4 Product catalog

| ID    | Requirement                                            | Phase | Pri |
| ----- | ------------------------------------------------------ | ----- | --- |
| CAT-1 | Products, categories, SKU, barcode, units, images      | 2     | M   |
| CAT-2 | Variants and modifiers (with price deltas)             | 2     | M   |
| CAT-3 | Tax rates, inclusive/exclusive pricing                 | 2     | M   |
| CAT-4 | Branch-specific prices                                 | 2     | S   |
| CAT-5 | Discounts (percent/fixed, scheduled, permission-gated) | 2     | S   |
| CAT-6 | Bundles                                                | 5     | C   |

### 4.5 POS and checkout

| ID     | Requirement                                                               | Phase | Pri |
| ------ | ------------------------------------------------------------------------- | ----- | --- |
| POS-1  | Product search, category filter, barcode scan, quick buttons              | 2     | M   |
| POS-2  | Cart: quantities, modifiers, notes, discounts, tax, service charge        | 2     | M   |
| POS-3  | Hold and resume transactions                                              | 2     | M   |
| POS-4  | Cash checkout with change calculation                                     | 2     | M   |
| POS-5  | Split and merge bills                                                     | 3     | S   |
| POS-6  | Mixed and partial payments                                                | 3     | S   |
| POS-7  | Void and refund with permission checks and reasons                        | 2–3   | M   |
| POS-8  | Receipts: 58 mm and 80 mm thermal, printable, digital, branded            | 2     | M   |
| POS-9  | Transaction history                                                       | 2     | M   |
| POS-10 | Cash sessions: open, cash in/out, expected vs counted, discrepancy, close | 2     | M   |
| POS-11 | Keyboard shortcuts and large touch targets                                | 2     | M   |

### 4.6 Payment processing

| ID    | Requirement                                                                                                | Phase | Pri |
| ----- | ---------------------------------------------------------------------------------------------------------- | ----- | --- |
| PAY-1 | Provider-independent gateway interface with adapters                                                       | 3     | M   |
| PAY-2 | One real provider integration (Midtrans or Xendit)                                                         | 3     | M   |
| PAY-3 | Dynamic QRIS; paid only on verified provider confirmation                                                  | 3     | M   |
| PAY-4 | Webhook signature verification, idempotent processing, duplicate protection                                | 3     | M   |
| PAY-5 | Amount and order-reference validation, payment expiry                                                      | 3     | M   |
| PAY-6 | Refund processing and reconciliation                                                                       | 3     | M   |
| PAY-7 | E-wallet, bank transfer, online card via the provider                                                      | 3     | S   |
| PAY-8 | EDC: direct integration where an API exists, otherwise an "externally confirmed" workflow labelled as such | 3     | S   |
| PAY-9 | Never store card PAN or CVV                                                                                | 3     | M   |

### 4.7 Order management

| ID    | Requirement                                                 | Phase | Pri |
| ----- | ----------------------------------------------------------- | ----- | --- |
| ORD-1 | Orders with separate order status and payment status        | 2     | M   |
| ORD-2 | Snapshots of product name, price, tax and cost on each line | 2     | M   |
| ORD-3 | Order numbering per branch and business day                 | 2     | M   |
| ORD-4 | Channels: POS, QR ordering                                  | 2, 6  | M   |

### 4.8 Inventory

| ID    | Requirement                                                        | Phase | Pri |
| ----- | ------------------------------------------------------------------ | ----- | --- |
| INV-1 | Stock per branch, driven by an append-only movement ledger         | 5     | M   |
| INV-2 | Adjustments, stock opname, transfers between branches              | 5     | M   |
| INV-3 | Low-stock notifications                                            | 5     | S   |
| INV-4 | Inventory valuation (average cost)                                 | 5     | S   |
| INV-5 | Ingredients, recipes/BOM, consumption, wastage, production batches | 5     | S   |

### 4.9 Purchasing and suppliers

| ID    | Requirement                         | Phase | Pri |
| ----- | ----------------------------------- | ----- | --- |
| PUR-1 | Suppliers                           | 5     | M   |
| PUR-2 | Purchase orders and goods receiving | 5     | M   |

### 4.10 Restaurant, QR ordering, KDS, queue

| ID    | Requirement                                                             | Phase | Pri |
| ----- | ----------------------------------------------------------------------- | ----- | --- |
| RES-1 | Tables, status, sessions, occupancy                                     | 6     | M   |
| RES-2 | Table QR codes with opaque, rotatable tokens                            | 6     | M   |
| QR-1  | Browser menu, variants, modifiers, notes, cart, submit, status tracking | 6     | M   |
| KDS-1 | Realtime kitchen display: stations, priority, timers, statuses          | 6     | M   |
| QUE-1 | Queue numbers per branch and session; call, recall, skip, complete      | 6     | S   |
| QUE-2 | Public queue display                                                    | 6     | S   |

### 4.11 Customers and loyalty

| ID    | Requirement                                | Phase | Pri |
| ----- | ------------------------------------------ | ----- | --- |
| CUS-1 | Customer profiles, notes, purchase history | 7     | M   |
| CUS-2 | Loyalty points and rewards (ledger-based)  | 7     | S   |
| CUS-3 | Segmentation                               | 7     | C   |

### 4.12 Employees and shifts

| ID    | Requirement                               | Phase | Pri |
| ----- | ----------------------------------------- | ----- | --- |
| EMP-1 | Team members with roles and branch access | 1     | M   |
| EMP-2 | Cashier activity log                      | 2     | M   |
| EMP-3 | Shift scheduling and attendance           | 7     | C   |

### 4.13 Reporting and analytics

| ID    | Requirement                                                                                      | Phase          | Pri |
| ----- | ------------------------------------------------------------------------------------------------ | -------------- | --- |
| REP-1 | Owner dashboard (bento): Phase 1 shows business setup data only; sales cards arrive with Phase 2 | 1–2            | M   |
| REP-2 | Sales: gross, net, discounts, refunds, transactions, average value, payment breakdown            | 7 (basic in 2) | M   |
| REP-3 | Top products, low stock, branch comparison, trends                                               | 7              | S   |
| REP-4 | Profit estimate where cost data exists; revenue and profit are never conflated                   | 7              | S   |
| REP-5 | Filters (date, branch, employee, product); CSV and PDF export                                    | 7              | S   |

### 4.14 Subscription and SaaS billing

| ID    | Requirement                                                               | Phase | Pri |
| ----- | ------------------------------------------------------------------------- | ----- | --- |
| SUB-1 | Plans (Free, Starter, Pro, Business, Enterprise) and feature entitlements | 7     | M   |
| SUB-2 | Branch, employee and terminal limits; usage tracking                      | 7     | M   |
| SUB-3 | Trials, expiry, upgrade/downgrade                                         | 7     | S   |
| SUB-4 | Subscription invoices and payment history, separate from POS payments     | 7     | M   |

### 4.15 Offline synchronisation

| ID    | Requirement                                                         | Phase | Pri |
| ----- | ------------------------------------------------------------------- | ----- | --- |
| OFF-1 | Installable PWA with cached catalog                                 | 4     | M   |
| OFF-2 | Offline cart, cash sales and local history in IndexedDB             | 4     | M   |
| OFF-3 | Idempotent sync with server-side re-validation                      | 4     | M   |
| OFF-4 | Explicit conflict records; no last-write-wins on money or stock     | 4     | M   |
| OFF-5 | QRIS unavailable offline; sync status always visible to the cashier | 4     | M   |

### 4.16 Audit and activity logs

| ID    | Requirement                                     | Phase | Pri |
| ----- | ----------------------------------------------- | ----- | --- |
| AUD-1 | Append-only audit log of state-changing actions | 1     | M   |
| AUD-2 | Activity view for owners/admins                 | 1     | S   |
| AUD-3 | Audit coverage for financial operations         | 2–3   | M   |

## 5. Non-functional requirements

| Area                 | Requirement                                                                                                                                                                       |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Cashier speed        | Adding an item and completing a cash sale needs no page navigation; no blocking animations; full keyboard path. Concrete latency budgets are set in Phase 2 against measurements. |
| Offline tolerance    | Cash sales survive loss of connectivity and browser restarts; nothing is lost or duplicated on sync (Phase 4).                                                                    |
| Tenant isolation     | Enforced in the application, in authorization and in PostgreSQL RLS; covered by automated tests.                                                                                  |
| Auditability         | Financial rows are never edited or hard-deleted; corrections are new rows; who/when/what is recorded.                                                                             |
| Correctness of money | Integer amounts; totals computed on the server; client calculations are never trusted.                                                                                            |
| Security             | See [SECURITY.md](SECURITY.md).                                                                                                                                                   |
| Privacy              | Designed with UU PDP No. 27/2022 in mind: minimal personal data, export/delete paths, retention rules.                                                                            |
| Internationalisation | Indonesian first; currency, locale and timezone are tenant data, not constants.                                                                                                   |
| Responsiveness       | Desktop, tablet and phone; touch targets sized for POS hardware.                                                                                                                  |
| Maintainability      | Modular monolith, thin controllers, meaningful tests for every important business operation.                                                                                      |

## 6. Success metrics

Targets are set when the relevant phase ships; the measures are:

- Time and input count to complete a standard cash sale.
- Zero cross-tenant access findings in the isolation test suite.
- Offline sales synchronised without loss or duplication.
- Share of payment confirmations that came from a verified provider signal
  (must be 100% for QRIS).
- Cash session discrepancy visibility (every closed session has expected vs
  counted).

## 7. Out of scope (for now)

- Full accounting, payroll and tax reporting.
- Marketplace and delivery-platform integrations.
- Native iOS/Android apps.
- E-commerce storefront beyond table QR ordering.
- Hardware beyond receipt printers and barcode scanners (scales, customer
  displays) until a concrete need is validated.

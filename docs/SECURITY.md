# Security — Kasir by Rafli

Status labels used in this document:

- **built** — exists in the codebase now.
- **built (Phase 1)** — implemented and covered by automated tests as of
  2026-12-10 (see the verification record in DEVELOPMENT_ROADMAP.md).
- **planned** — designed for a later phase; no code yet.

## 1. Assets and threat model

| Asset                                          | Main threats                                                |
| ---------------------------------------------- | ----------------------------------------------------------- |
| Tenant business data (sales, stock, customers) | Cross-tenant access, privilege escalation inside a tenant   |
| Money records                                  | Forged "paid" status, tampering, silent edits or deletes    |
| User accounts                                  | Credential stuffing, session theft, invitation token misuse |
| Provider credentials and secrets               | Leakage through the frontend, logs or the repository        |
| Personal data (employees, customers)           | Over-collection, unlawful disclosure, no deletion path      |

Actors considered: an anonymous internet user, an authenticated user of another
tenant, a low-privilege employee of the same tenant, a tampered or stolen POS
device, a forged payment-provider callback, and a mistake in our own code (a
forgotten `WHERE tenant_id`).

## 2. Authentication — built (starter kit, Laravel Fortify)

- Session-based login with hashed passwords (bcrypt), CSRF-protected.
- Email verification required before reaching the application.
- Password reset by emailed token.
- Two-factor authentication (TOTP) with confirmation and recovery codes.
- Passkeys (WebAuthn).
- Rate limits: login 5/min per email+IP, two-factor 5/min, passkeys 10/min,
  password update 6/min.
- Sensitive settings require recent password confirmation.
- In production, passwords need 8+ characters with letters and numbers and
  must not appear in known breaches (owner decision: 12 with symbols was too
  strict for a demo). The register form shows a strength hint (Lemah / Kuat /
  Sangat kuat); the server rule is what counts.
- `EMAIL_VERIFICATION=false` (the portfolio site, which cannot send email)
  treats every account as verified, so an address is not proven to belong to
  whoever signed up. Google sign-in still links only Google-verified emails
  and wipes the password of an unverified local account it links.
- User ids are UUIDs.

Planned: Sanctum device tokens bound to tenant, branch and device (Phase 2/4);
cashier PIN quick-switch on shared terminals (Phase 2).

## 3. Tenant isolation — built (Phase 1)

Design reference: ARCHITECTURE.md §3.

### 3.1 Tenant is resolved on the server

The current tenant comes from the server-side session, validated on every
request against an **active membership** of the authenticated user in an
**active tenant**. Request bodies, query strings and headers are never used as
a source of `tenant_id`. Switching tenant is an explicit, validated action.

### 3.2 Three layers

| Layer         | Mechanism                                                                                                      | Failure mode                                                                            |
| ------------- | -------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Application   | `BelongsToTenant` global scope on every tenant model; `tenant_id` forced on insert                             | No tenant in context → `WHERE 1 = 0`                                                    |
| Authorization | Policies and permission checks; route-model binding passes through the tenant scope, so a foreign id is a 404  | Deny by default                                                                         |
| Database      | PostgreSQL Row Level Security, `FORCE`d (applies to the table owner); composite foreign keys `(tenant_id, id)` | A query with a missing scope returns nothing; a cross-tenant reference cannot be stored |

### 3.3 RLS session contract

The application sets `app.tenant_id` and `app.rls_bypass` on its database
session. Tenant tables use:

```sql
USING      (tenant_id = app_current_tenant_id() OR app_rls_bypass())
WITH CHECK (tenant_id = app_current_tenant_id() OR app_rls_bypass())
```

- HTTP requests start with **no tenant and no bypass**.
- The variables are re-applied at the start of every request and cleared on
  terminate, so a reused connection cannot carry a previous tenant.
- Console processes default to bypass; queue jobs that touch tenant data must
  re-establish the tenant explicitly.

### 3.4 `runAsSystem` rules

`TenantContext::runAsSystem()` is the only way to enable the bypass. It exists
for operations that are legitimately cross-tenant (creating a tenant, listing a
user's own memberships, invitation lookup by token, seeders, scheduled jobs).

1. Keep the closure as small as possible.
2. Always pair it with an explicit filter (`user_id`, token hash, tenant id).
3. Never pass user-controlled identifiers into it without that filter.
4. Every use must be justifiable in review — it is intentionally greppable.

### 3.5 Operational constraints (must hold in every environment)

- The application's database role is **non-superuser and has no `BYPASSRLS`**.
  On Supabase, do not connect the app as `postgres`; create a dedicated role
  that owns the application tables.
- Use a **session-level** connection: Supabase direct connection or session
  pooler (port 5432). The transaction pooler (port 6543) does not preserve
  session variables and must not be used.
- RLS is defence in depth, not the primary control; it does not replace the
  application scope or authorization.

### 3.5 Proving isolation in a given environment

Automated tests prove the design; they do not prove a deployment. Run

```
php artisan tenancy:doctor
```

after every deployment and whenever the database host, pooler or role changes.
It fails (exit code 1) unless: the database role is not a superuser and has no
`BYPASSRLS`; every table with a `tenant_id` has forced RLS; the system context
turns the bypass on; a tenant context reaches the session without bypass; and a
request without a tenant sees nothing.

**Why this exists (2026-12-10).** During Phase 1 verification the RLS session
variables were found not to be written outside the test suite: with
`CACHE_STORE=database`, another service provider opened the database
connection during boot, before the tenancy provider had hooked into it. The
failure was fail-closed (every tenant row was hidden, nothing leaked), but the
application was unusable and the test suite, which uses the array cache store,
did not notice. The hook is now attached to every connection regardless of
when it was created, and `tests/Feature/Tenancy/RlsSessionBootTest.php` boots a
separate process with the database cache store to keep it that way.

## 4. Authorization (RBAC and branch access) — built (Phase 1)

- Permissions are a code-owned catalog; only enforced permissions are listed.
- Roles are per tenant. System roles (`owner`, `admin`, `manager`, `cashier`)
  are provisioned for each tenant; the owner role is locked and grants
  everything. Tenants can add custom roles.
- Roles and branch access belong to the membership, not the user, so access in
  one tenant never carries into another.
- A branch-owned resource requires both the permission and access to that
  branch.
- The frontend's permission list only hides UI; the server re-checks every
  request.
- Guard rails: the owner cannot be removed or demoted by others; a member
  cannot create, edit, assign or revoke a role containing permissions they do
  not hold, and cannot grant wider branch access than their own (enforced in
  `SaveRole`, `InviteMember` and `UpdateMember`; covered by tests).

### 4.1 Sales controls — built (Phase 2)

- Modifier choices, discounts, service charge and branch prices are all
  resolved on the server from the tenant's own rows; option ids of another
  product, another business or archived options are refused. A discount can
  only be one prepared in the back office, needs `discount.apply`, and must
  be active and inside its schedule at checkout time.
- The client sends choices only (variant ids, quantities, notes, cash
  handed over). Prices, taxes and totals are computed on the server from the
  catalog inside the checkout transaction; the total the cashier saw is
  compared and a mismatch is refused.
- Cash is the only payment method in Phase 2 and is confirmed by the cashier
  who holds it (`confirmed_via = cashier`). The schema's check constraints
  accept no other method or confirmation source yet, so non-cash payments
  cannot be recorded as paid by any button until Phase 3 adds provider
  confirmation.
- `orders`, `payments` and `cash_sessions` have no RLS delete policy;
  `order_items` and `cash_movements` have neither update nor delete policies.
  This holds even in system mode. Corrections are new rows (a void is a
  negative cash movement).
- Sales are filtered by branch access; another tenant's orders or shifts
  return 404, another branch's return 403.

## 5. Input validation, CSRF, rate limiting

| Control                                                          | Status                                                          |
| ---------------------------------------------------------------- | --------------------------------------------------------------- |
| Server-side validation with FormRequests                         | built                                                           |
| CSRF protection on all web routes                                | built (framework)                                               |
| Encrypted cookies, HTTP-only session cookie                      | built (framework)                                               |
| Mass-assignment protection (explicit fillable)                   | built                                                           |
| Auth rate limits                                                 | built                                                           |
| Rate limits on onboarding, invitations and invitation acceptance | built (`throttle` middleware on those routes)                   |
| Rate limits on public QR ordering and webhooks                   | planned (Phase 3/6)                                             |
| Output encoding                                                  | React escapes by default; no raw HTML rendering of user content |

## 6. Secrets

- Secrets live in environment variables only; `.env` is git-ignored.
- Nothing secret is exposed through `VITE_*` variables or Inertia props.
- No Supabase keys are shipped to the browser; the browser never connects to
  the database.
- **Planned (Phase 3):** per-tenant payment-provider credentials are stored
  encrypted at rest (Laravel encrypted casts, key from `APP_KEY`), never
  returned to the frontend after saving, and never logged.
- No credentials are invented for integrations; required variables are
  documented when each integration is built.

## 7. Payment security — EDC, split and refunds built; QRIS planned

Built: points 6–10 below (cash and EDC only). QRIS and any other online
method (points 1–5) are not built yet: the owner will register with a
provider first. Until then the database accepts only `cash`/`cashier` and
`card`/`edc_slip` payments.

1. A payment becomes `paid` only from a **verified provider webhook** or a
   **server-side status query** to the provider. A frontend action can never
   mark a QRIS payment as paid.
2. Webhooks are verified by signature before any processing.
3. Webhook handling is idempotent: raw events are stored with a unique
   `(provider, provider_event_id)`; duplicates are acknowledged and ignored.
4. The paid amount and order reference are validated against our own records.
5. Payments expire; expired payments cannot be completed.
6. Order status and payment status are separate state machines.
7. Totals are computed on the server; client-side calculations are never
   trusted.
8. Card PAN and CVV are never stored or logged.
9. EDC without a terminal API is recorded as _externally confirmed_ with the
   confirming employee and reference — never presented as an automated
   integration.
10. Refunds and voids require permission and a reason, and are new records.

## 8. Offline security — built (Phase 4)

How it is built: sales are queued in IndexedDB per user and replayed through
`POST /pos/sync` (session-authenticated, CSRF-protected, `pos.use`,
throttled). The shift must be the caller's own; the tenant comes from the
session as everywhere else. Prices are recomputed; a difference is a
conflict, never applied silently. Conflicts are append-only except for the
one-time decision (RLS no-delete), which needs `offline.resolve` and branch
access and is audited. Device time is clamped to the shift. The service
worker caches only the cashier page and built assets and forgets the page on
logout. Device registration with its own token is not built: the device id
is informational.

- Offline devices may record **cash** sales (and card sales confirmed by an
  EDC slip, which does not depend on our connection); QRIS will be disabled
  offline when it exists.
- Every synced operation is re-validated on the server: device token, tenant,
  branch, products and prices.
- Sync is idempotent on `(device_id, client_uuid)`.
- Conflicts create explicit records for a human to resolve; no last-write-wins
  for financial or stock data.
- Local data on the device is limited to what the cashier needs.

## 8a. Inventory integrity — built (Phase 5)

- Stock changes only by appending to `stock_movements` (RLS append-only;
  model refuses update/delete).
- `stock_balances` can be read and locked within the tenant, but any insert
  or update fails unless it comes from the ledger trigger (`app.stock_writer`
  is set only inside it). A test proves a direct update is rejected.
- Outgoing value is computed by the database, not the client.
- Manual stock-outs cannot exceed the locked current balance; counts read
  the system quantity under the same lock.
- Purchasing and transfers lock their document row before changing it, so
  two people receiving the same order or transfer queue; quantities and
  values are checked on the server against the locked state (no receiving
  more than ordered, no sending more than the sender holds, no receiving a
  transfer twice).
- Supplier, item and branch ids from the form are looked up inside the
  tenant (RLS + scope); another business's id is "not found". An order is
  handled only from its own branch, a transfer only from its two branches;
  receiving is for the destination, cancelling for the sender.

## 8b. Restaurant — built (Phase 6, part 1)

- The table id from the till is looked up in the current branch and must be
  in use; the composite foreign key `(tenant, branch, table)` refuses a
  table of another branch even if that check were bypassed. Offline sales
  whose table was removed keep "dine in" without a table rather than being
  lost.
- Kitchen tickets are changed only by their branch and only one step at a
  time from the status the screen showed (row lock), so two screens cannot
  skip or repeat a step. Tickets are never deleted.
- `kitchen.use` gives a kitchen screen without cash, sales or settings.
- Open bills: an open order holds no money (database check); it is paid
  once (row lock) into the shift of the member who takes the money.
  Cancelling one that may be in the kitchen needs `order.void`.

## 8c. Public QR ordering — built (Phase 6, part 2)

The first routes without an account. Threats and answers:

- **Guessing or enumerating codes**: 40 random letters and digits (about
  238 bits); stored only as a SHA-256 hash for lookup (and encrypted with
  the app key for reprinting); the lookup is rate limited before it runs;
  every failure (unknown, replaced, table not in use, branch switched off,
  business suspended) is the same 404.
- **Reaching another table, branch or tenant**: the token alone decides
  them, on the server; ids in the request are ignored. The lookup lifts
  the tenant filter for that single query, then the request runs inside
  that tenant like any other. An order's status page needs both the
  table's token and the order's random reference.
- **Prank or flood orders**: nothing reaches the kitchen until staff accept
  it; 3 waiting orders per table; per-address and per-code limits.
- **Price tampering**: the server prices everything; a different shown
  total is refused. No discounts from the guest side.
- **Payment**: guests cannot pay or mark anything paid here; they pay at
  the till (QRIS will come with a provider, never by a button).
- **Data exposure**: the menu shows names and prices only; no member,
  branch list or tenant data is shared to the page; guest names are kept
  only on the order (UU PDP: purpose-limited, entered by the guest).

## 8d. Realtime — built (Phase 6, part 3)

- **Nothing sensitive travels over the socket.** Messages are empty
  signals; each screen reloads its data through its normal page request,
  which applies tenant, branch and permission checks. A leaked or misrouted
  signal reveals only that something changed.
- **Private channels** are authorised by Laravel against the session's
  tenant (not the tenant in the channel name), the member's branch access
  and the permission (`kitchen.use` for the kitchen, `pos.use` for bills).
  Tests cover another tenant, another branch, a missing permission and a
  signed-out request.
- **Public channels** (queue screen, guest order page) are named by an
  HMAC with the app key, so they cannot be derived from ids; they also
  carry no data.
- **Clients cannot publish** (`accept_client_events_from = none`).
- **Availability**: signals are sent after commit with a 2 s timeout; a
  relay failure is logged and the sale still completes. Screens fall back
  to polling.
- **Secrets**: `REVERB_APP_SECRET` stays on the server; only the app key
  (public by design in the Pusher protocol), host and port reach the
  browser through `VITE_REVERB_*`.
- **Queue screen link**: random 40-character token, hashed, replaceable;
  shows queue numbers only (no names, items or amounts).

## 8e. Reports — built (Phase 7, part 1)

- `report.view` only; branches limited to the member's access (an
  explicit other branch is 403, never widened); the tenant is filtered in
  every query on top of Row Level Security.
- Raw SQL uses bound parameters only; branch ids become placeholders.
- CSV exports: values starting with `=`, `+`, `-`, `@`, tab or carriage
  return are prefixed with `'` so spreadsheets do not run them (CSV
  injection through product or member names). Exports are audited
  (`report.exported`) and rate limited.
- No customer personal data is in the reports.

## 8f. Customer personal data — built (Phase 7, part 2)

UU PDP No. 27/2022:

- **Consent and purpose**: a customer is stored only after the cashier
  ticks that the customer agreed, for the points programme; the time is
  kept. Consent to promotions is separate and off by default.
- **Minimal data**: name and phone; email optional. No address, birthday
  or identity number.
- **Access**: managers (`customer.manage`) see full records; the till sees
  only a masked number and finds customers by the full number or a few name
  matches, so the customer list cannot be browsed from the till.
- **Rights**: correction (edit), access (JSON download), erasure (the
  record is anonymised, not deleted, so sales and totals stay correct).
- **Audit trail without personal data**: audit logs are permanent, so they
  record the customer id, changed field names and point amounts, never the
  name, phone or email; erasure therefore leaves nothing identifying.
- Isolation: tenant column, composite foreign keys and RLS like other
  tables; the ledger is append-only and customers cannot be deleted at the
  database level.

## 8g. Google sign-in and Supabase — built (2026-12-10)

**Google sign-in** (OAuth 2.0 + OpenID Connect via Laravel Socialite):

- Laravel stays the authentication layer; the OAuth `state` is checked by
  Socialite against the session (CSRF on the callback). Only the Google
  account id is stored; no access or refresh tokens.
- Only addresses Google reports as verified are accepted.
- **Account pre-hijacking**: linking to an existing account whose email
  was never verified first removes its password, two-factor secret,
  passkeys and sessions.
- An address already linked to another Google account is refused, not
  re-linked.
- Two-factor authentication is still required after Google.
- Password-less accounts confirm sensitive pages by signing in at Google
  again (`prompt=login`) with the same Google account; only then can a
  first password be set.
- Client secret only in `.env`; routes return 404 when unconfigured;
  throttled to 10 a minute.

**Supabase** (managed PostgreSQL only):

- The app connects as its own role without BYPASSRLS, never as `postgres`
  or `service_role`; `tenancy:doctor` checks it.
- The Data API roles (`anon`, `authenticated`, `service_role`) have no
  privileges on the application's tables (migration
  `close_supabase_data_api`, checked by `tenancy:doctor`); turning the Data
  API off is recommended as a second lock.
- Session pooler only: the transaction pooler would share PostgreSQL
  sessions, and with them the tenant context, between clients;
  `tenancy:doctor` fails on port 6543.
- TLS to the database: `DB_SSLMODE=require`.

## 9. Audit logging — built (Phase 1)

- State-changing actions write an `audit_logs` row in the same transaction
  (who, tenant, branch, event, subject, changed values, IP, user agent).
- `audit_logs` has only `SELECT` and `INSERT` RLS policies, so the application
  role cannot update or delete rows.
- Secrets and passwords are never written to audit properties.
- Financial operations get audit coverage as they are built (Phase 2–3).

## 10. Backups, logging, monitoring — planned (Phase 8)

- Automated database backups with point-in-time recovery (Supabase) and a
  rehearsed restore procedure.
- Centralised error logging and alerting; queue and failed-job monitoring.
- Dependency vulnerability checks in CI (`composer audit`, `npm audit`).
- Security headers and HTTPS-only cookies in production configuration.

## 11. UU PDP No. 27/2022 considerations

This is an engineering checklist, **not legal advice**. A qualified
professional must review the product before launch.

| Topic                  | Engineering position                                                                                                                                                                                                         | Status               |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------- |
| Roles                  | For tenant data about their employees and customers, the tenant acts as controller and the platform as processor; for platform account data, the platform is the controller. Needs a data processing agreement in the terms. | planned (legal)      |
| Lawful basis           | Account and employee data are processed to perform the service; marketing or loyalty use of customer data needs explicit consent captured and stored.                                                                        | planned (Phase 7)    |
| Data minimisation      | Collect only what a feature needs; customer profiles are optional for a sale.                                                                                                                                                | design rule          |
| Data subject rights    | Export and deletion/anonymisation paths for users and customers. Financial records are retained but detached from personal identifiers where the law allows.                                                                 | planned (Phase 7–8)  |
| Retention              | Defined retention periods for logs, invitations and inactive accounts.                                                                                                                                                       | planned (Phase 8)    |
| Security of processing | Controls in this document.                                                                                                                                                                                                   | per section          |
| Breach notification    | Written notice to affected data subjects and the authority within 3×24 hours of discovery; requires an incident runbook and contact inventory.                                                                               | planned (Phase 8)    |
| Cross-border transfer  | The hosting region of the database must be chosen and disclosed.                                                                                                                                                             | planned (deployment) |

## 12. Security status

| Control                                                               | Status              |
| --------------------------------------------------------------------- | ------------------- |
| Password login, hashing, session handling                             | built               |
| Email verification, password reset                                    | built               |
| Two-factor authentication, passkeys                                   | built               |
| Auth rate limiting                                                    | built               |
| CSRF protection                                                       | built               |
| UUID identifiers                                                      | built               |
| Server-side tenant resolution                                         | built (Phase 1)     |
| Eloquent tenant scope (fail closed)                                   | built (Phase 1)     |
| PostgreSQL RLS + composite tenant foreign keys                        | built (Phase 1)     |
| RBAC with per-tenant roles                                            | built (Phase 1)     |
| Branch-level access                                                   | built (Phase 1)     |
| Hashed, expiring invitation tokens                                    | built (Phase 1)     |
| Append-only audit log                                                 | built (Phase 1)     |
| Tenant-isolation test suite                                           | built (Phase 1)     |
| Server-side pricing, stale-total refusal, idempotent checkout         | built (Phase 2)     |
| Non-deletable financial rows; append-only lines and cash ledger (RLS) | built (Phase 2)     |
| Void with permission, reason and audit entry                          | built (Phase 2)     |
| Sanctum device tokens                                                 | planned (Phase 2/4) |
| EDC recorded from slip, split payments, refunds with permission       | built (Phase 3)     |
| Payment gateway security (webhooks, idempotency, validation)          | planned (QRIS)      |
| Encrypted provider credentials                                        | planned (QRIS)      |
| Offline sync validation and idempotency                               | built (Phase 4)     |
| Opaque QR tokens, public endpoint rate limits                         | planned (Phase 6)   |
| Data export/deletion (UU PDP)                                         | planned (Phase 7–8) |
| Backups, monitoring, incident runbook                                 | planned (Phase 8)   |
| Penetration and load testing                                          | planned (Phase 8)   |

## 13. Reporting a vulnerability

A private disclosure contact will be published before public launch. Until
then, report issues directly to the project owner.

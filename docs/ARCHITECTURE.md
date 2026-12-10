# Architecture — Kasir by Rafli

Status: living document. Sections marked **(built)** describe code that exists
and is tested; sections marked **(planned)** describe the agreed design for a
later phase and must be re-validated when that phase starts.

## 1. Verified stack

Versions below were read from the installed lock files, not assumed.

| Layer         | Choice                                                       | Notes                                                                               |
| ------------- | ------------------------------------------------------------ | ----------------------------------------------------------------------------------- |
| Language      | PHP 8.4                                                      | Local dev: winget `PHP.PHP.8.4`                                                     |
| Framework     | Laravel 13                                                   | Official React starter kit as the base                                              |
| Auth (web)    | Laravel Fortify                                              | Session auth, email verification, 2FA, passkeys (all from the starter kit)          |
| Auth (API)    | Laravel Sanctum                                              | **Planned** — added with the first `/api/v1` endpoint (device tokens, offline sync) |
| Frontend      | React 19 + TypeScript + Inertia 3                            | Wayfinder generates typed route helpers                                             |
| Styling       | Tailwind CSS 4 + shadcn/ui (Radix)                           | Re-themed as the Neo Brutalism design system                                        |
| Icons         | lucide-react                                                 |                                                                                     |
| Build         | Vite (vite-plus toolchain shipped by the starter kit)        | `npm run dev`, `npm run build`, `npm run check`                                     |
| Database      | PostgreSQL 17                                                | Supabase in production; any Postgres 15+ locally                                    |
| Cache / queue | Database drivers in dev, Redis in production                 | Redis is not required to run Phase 1                                                |
| Realtime      | Laravel Reverb                                               | **Planned** — Phase 6 (KDS, queue display)                                          |
| Tests         | Pest 5 (backend), Playwright (E2E, **planned** from Phase 2) | Tests run against real PostgreSQL so RLS is exercised                               |

**Supabase is infrastructure only.** Laravel is the single business-logic and
authorization layer. The browser never talks to Supabase directly; no Supabase
client keys are shipped to the frontend. Eloquent is the data-access mechanism.

## 2. Shape: modular monolith

One deployable Laravel application, split into business modules with explicit
boundaries. No microservices.

```
app/
  Models/User.php              Identity (kept where Fortify and the starter kit expect it)
  Http/, Actions/Fortify/, …   Starter-kit auth + account settings
  Modules/
    Tenancy/                   Tenants, settings, memberships, tenant context, RLS session
    Access/                    Permission catalog, roles, authorization resolver
    Branches/                  Branches and per-member branch access
    Team/                      Member management and invitations
    Onboarding/                Use-case module: "register a business" orchestration
    Audit/                     Append-only audit log
    <Later>/                   Catalog, Pos, Payments, Inventory, Restaurant, …
```

Each module owns:

```
Modules/<Name>/
  <Name>ServiceProvider.php    Registers routes, policies, bindings
  routes.php                   Module routes (web)
  Models/                      Eloquent models
  Actions/                     One class per business operation (the write side)
  Http/Controllers|Requests|Middleware
  Policies/
  Enums/, Support/, Events/    Only when they earn their place
```

Deliberate simplifications:

- **Migrations stay in `database/migrations`** as one ordered timeline. A
  per-module migration path makes cross-module foreign keys order-dependent for
  no benefit in a single database.
- **No repository layer.** Eloquent models plus actions are enough; a repository
  would only wrap Eloquent one-to-one.
- **DTOs only at real boundaries** (payment gateway payloads, sync payloads) —
  not for every form.
- **Frontend is organised by the same module names** under
  `resources/js/pages/<module>/`.

### Module rules

1. Controllers are thin: validate (FormRequest) → authorize (policy / permission)
   → call an action → respond.
2. A module's write operations are exposed as `Actions`. Other modules call
   those actions or listen to events; they do not write to another module's
   tables directly.
3. Eloquent relations may cross module boundaries (e.g. a membership has
   roles). Behaviour may not.
4. Dependency direction (lower depends on nothing above it):

```
Tenancy  ←  Access  ←  Branches  ←  Team
   ↑                                 ↑
 Audit (used by all)         Onboarding (orchestrates Tenancy + Access + Branches)
```

### Module map for the whole product

| #     | Module                                                         | Phase | State   |
| ----- | -------------------------------------------------------------- | ----- | ------- |
| 1     | Tenancy (platform & tenant management)                         | 1     | built   |
| 2     | Auth (Fortify) + Access (RBAC)                                 | 1     | built   |
| 3     | Branches                                                       | 1     | built   |
| —     | Team (members, invitations), Onboarding, Audit                 | 1     | built   |
| 4     | Catalog                                                        | 2     | planned |
| 5     | Pos (cart, checkout, receipts, cash sessions)                  | 2     | planned |
| 6     | Payments (gateway abstraction, webhooks, refunds)              | 3     | planned |
| 7     | Orders                                                         | 2–3   | planned |
| 18    | Sync (offline)                                                 | 4     | planned |
| 8–9   | Inventory, Purchasing                                          | 5     | planned |
| 10–13 | Restaurant, QrOrdering, Kitchen, Queue                         | 6     | planned |
| 14–17 | Customers/Loyalty, Employees/Shifts, Reporting, Billing (SaaS) | 7     | planned |

## 3. Multi-tenancy **(built)**

Single database, shared schema, `tenant_id` on every tenant-owned row.

### 3.1 Concepts

- **User** — a global identity (one login).
- **Tenant** — one business account.
- **Membership** (`tenant_users`) — a user's seat in a tenant. A user may belong
  to several tenants; roles and branch access hang off the membership, never off
  the user.
- **Branch** — an outlet of a tenant.

### 3.2 Resolving the tenant (never from the client)

`ResolveTenant` middleware (alias `tenant`) runs after `auth`:

1. Read the candidate tenant id from the **server-side session**
   (`current_tenant_id`), falling back to the user's `current_tenant_id`
   preference, falling back to their oldest active membership.
2. Load the membership for _(authenticated user, candidate tenant)_. It must be
   `active` and the tenant must be `active`. Otherwise the candidate is
   discarded and the next fallback is tried.
3. No valid membership → redirect to onboarding.
4. Bind the result into `TenantContext` (a scoped container singleton) and push
   it into the PostgreSQL session for RLS.

Request bodies, query strings and headers are **never** consulted for
`tenant_id`. Switching tenant is an explicit `POST /tenants/switch` that is
validated against the user's memberships.

The active branch is resolved the same way (`current_branch_id` in session,
validated against the member's branch access).

### 3.3 Three layers of isolation

| Layer            | Mechanism                                                                                                                                                         | Fails how                                                        |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| 1. Application   | `BelongsToTenant` trait: global scope `tenant_id = ctx` on every query, `tenant_id` forced on insert                                                              | No tenant in context → scope becomes `WHERE 1 = 0` (fail closed) |
| 2. Authorization | Policies + permission checks via `Authorizer`; route-model binding goes through the tenant scope, so a foreign id is a 404                                        | Deny by default                                                  |
| 3. Database      | PostgreSQL Row Level Security, `FORCE`d so it applies to the table owner; composite foreign keys `(tenant_id, id)` so a row cannot reference another tenant's row | Query with a forgotten/bypassed scope still returns nothing      |

### 3.4 RLS session contract

The app sets two session variables on its connection:

- `app.tenant_id` — the current tenant UUID, or empty.
- `app.rls_bypass` — `on` only inside an explicit system context.

Every tenant table has the policy

```sql
USING      (tenant_id = app_current_tenant_id() OR app_rls_bypass())
WITH CHECK (tenant_id = app_current_tenant_id() OR app_rls_bypass())
```

`audit_logs` only has `SELECT` and `INSERT` policies, so rows cannot be updated
or deleted by the application role at all.

**System context.** A few operations are legitimately cross-tenant: creating a
tenant during onboarding, listing _my_ memberships for the tenant switcher,
looking an invitation up by token, seeders, scheduled jobs. They run inside
`TenantContext::runAsSystem(fn)`, which is the only way to turn the bypass on,
is always paired with an explicit `WHERE`, and restores the previous state in a
`finally`.

Defaults: HTTP requests start with **no tenant and no bypass**. Console
processes (artisan, seeders, tests' fixture setup) default to bypass. Queue jobs
that touch tenant data must re-establish the tenant with
`TenantContext::runAs($tenant, fn)` — jobs carry the tenant id in their payload.

**Operational constraints** (also in SECURITY.md):

- The application's database role must be **non-superuser without `BYPASSRLS`**.
  On Supabase, do not connect as `postgres`; create a dedicated role.
- Session variables need session-level pooling. Use Supabase's **session
  pooler / direct connection (port 5432)**, not the transaction pooler (6543).
- The variables are always re-applied at the start of a request and cleared on
  terminate, so a reused connection (Octane) cannot leak a previous tenant.
- The PostgreSQL session time zone is pinned to UTC in `config/database.php`.
  The application writes naive UTC strings, so any other session zone would
  shift every `timestamptz` value (found and fixed during Phase 1
  verification; `tests/Feature/DatabaseTimeTest.php`).

**How the variables are written.** `RlsSession` is synchronised by a
`beforeExecuting` hook on the connection, so the variables are set lazily,
right before the next query, and only when they changed or the PDO handle was
replaced. `TenancyServiceProvider` attaches that hook from a
`ConnectionEstablished` listener registered in `register()`, **and** to every
connection that already exists when it boots. The second part matters: other
providers can open the connection first (Fortify's rate limiter resolves the
database cache store during boot), and a connection without the hook would
stay "no tenant, no bypass" for its whole life.

**Operational check.** `php artisan tenancy:doctor` verifies the role, the
table policies and the three context modes against the configured database.
Run it after each deployment.

## 4. Authorization **(built)**

- **Permission catalog** is code-owned (`Access\Support\PermissionCatalog`),
  synced to the `permissions` table. Only permissions that are actually enforced
  are listed; each phase adds its own.
- **Roles are per tenant** and editable. Every new tenant is provisioned with
  system roles: `owner` (locked, grants everything), `admin`, `manager`,
  `cashier`. Tenants can create custom roles.
- A membership can hold several roles; effective permissions are the union.
- **Branch access** is separate from roles: a membership either has
  `all_branches` or an explicit list. A permission check for a branch-owned
  resource requires _both_ the permission and access to that branch.
- Integration: `Gate::before` maps any ability that is a catalog key
  (`branch.manage`) onto the `Authorizer`; model policies add the
  ownership/branch rules. The frontend receives the effective permission list as
  a shared Inertia prop and uses it only to hide UI — the server always
  re-checks.

Limitation to note: roles are tenant-wide in Phase 1. "Manager at branch A,
cashier at branch B" (a role scoped to one branch) is not modelled yet; the
schema leaves room for a nullable `branch_id` on `tenant_user_roles`.

## 5. Request lifecycle (web)

```
Browser ──Inertia──▶ web middleware (session, CSRF, HandleInertiaRequests)
        ▶ auth ▶ verified ▶ tenant (ResolveTenant → TenantContext + RLS vars)
        ▶ Controller: FormRequest validation ▶ policy/permission
        ▶ Action (DB::transaction, audit) ▶ redirect / Inertia::render
        ▶ terminate: clear TenantContext + RLS vars
```

Shared Inertia props: `auth.user`, `tenancy` (current tenant, membership,
branches the member may use, current branch, other tenants), `auth.permissions`.

## 6. Cross-cutting conventions

- **IDs**: UUIDv7 everywhere (`HasUuids`), including `users`.
- **Money**: integers in the smallest unit (whole rupiah for IDR). No floats.
- **Time**: stored UTC (`timestamptz`); displayed in the tenant (or branch)
  timezone.
- **Deletes**: soft deletes for master data; financial records are never
  deleted, only reversed by a new record.
- **Audit**: every state-changing action in Phase 1 writes an `audit_logs` row
  through `Audit\AuditLogger` inside the same transaction.
- **Language**: UI copy is Indonesian. Strings are kept out of business logic so
  an i18n layer can be added without touching it (not yet extracted to
  translation files — tracked in the roadmap).

## 7. Designs for later phases **(planned)**

These are decisions already made so that Phase 1 does not paint us into a
corner. Details live in DATABASE_DESIGN.md and API_DESIGN.md.

### Payments (Phase 3)

`PaymentGateway` interface with adapters (Midtrans, Xendit, manual/EDC).
`payments` rows move through `pending → paid | failed | expired | refunded`
**only** from (a) a verified provider webhook or (b) a server-side status query
to the provider. A frontend click can never mark QRIS as paid. Webhooks are
verified by signature, deduplicated through `payment_events(provider,
provider_event_id)`, and validated against order reference and amount. Order
status and payment status are separate columns and separate state machines.
EDC without a terminal API is recorded as an _externally confirmed_ payment with
the confirming employee and reference number — and labelled as such.

### Offline sync (Phase 4)

PWA + IndexedDB outbox. Each offline sale carries a client UUID, device id and
local timestamp. `POST /api/v1/sync/operations` is idempotent on
`(device_id, client_uuid)` via `idempotency_keys`; the server re-prices and
re-validates everything, applies it in one transaction, and returns the server
id. Stock is never overwritten: offline sales become ledger movements, and a
negative balance or a changed price becomes a `sync_conflicts` row for a human
to resolve. QRIS is disabled offline.

### Inventory (Phase 5)

`stock_movements` is the source of truth (append-only ledger);
`stock_balances` is a derived, lockable projection updated in the same
transaction.

### Realtime (Phase 6)

Reverb private channels named per tenant and branch
(`tenant.{id}.branch.{id}.kitchen`), authorised through the same `Authorizer`.

## 8. Known technical risks

| Risk                            | Why it matters                              | Mitigation                                                                                                       |
| ------------------------------- | ------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Cross-tenant leak               | Fatal for a SaaS                            | Three isolation layers (§3.3) + dedicated isolation tests that also exercise RLS with the Eloquent scope removed |
| RLS vs connection pooling       | Transaction pooling drops session variables | Session pooler only; documented; variables re-applied per request                                                |
| RLS bypass misuse               | `runAsSystem` is a sharp tool               | Single entry point, greppable, always paired with explicit filters; reviewed in SECURITY.md                      |
| Offline stock conflicts         | Two devices can sell the same last item     | Ledger + explicit conflict records, never last-write-wins                                                        |
| Offline price drift             | Device sells at a stale price               | Server re-validates; differences surface as conflicts, sale is still recorded as cash actually taken             |
| Payment spoofing                | Fake "paid" state                           | Paid only from verified webhook / server-side status query; amount and reference validation; idempotent events   |
| EDC integration                 | Depends on acquirer APIs we may not get     | Honest "externally confirmed" workflow                                                                           |
| Thermal printing from a browser | No universal API                            | ESC/POS via WebUSB/Web Serial where available, print-CSS fallback; decided in Phase 2                            |
| Dev folder inside OneDrive      | Sync can lock `vendor/` and `node_modules/` | Works today; moving the repo outside OneDrive is recommended                                                     |

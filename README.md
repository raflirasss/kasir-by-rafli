# Kasir by Rafli

**Semua Bisnis, Satu Platform.** A multi-tenant POS and business management
platform for Indonesian small and medium businesses, built as a Laravel modular
monolith with an Inertia + React front end.

> **Status (2026-12-10): Phases 1 (Foundation) and 2 (Core POS) are
> complete; Phase 3 is done except QRIS, which waits for a QRIS provider
> account. Phase 4 (offline sales) is complete; Phase 5 (inventory) is built
> except production batches; Phase 6 (restaurant) is built except kitchen
> stations; Phase 7 (reports, customers and loyalty) is complete.** The
> app is free to use (a portfolio project; no subscription plans). QRIS is
> not built yet. See
> [docs/DEVELOPMENT_ROADMAP.md](docs/DEVELOPMENT_ROADMAP.md).

## What works today

- Sign-up, sign-in, email verification, password reset, 2FA and passkeys
  (Laravel Fortify starter kit, UUID users)
- Business onboarding: one form creates the business, its roles, the owner
  membership and the main branch
- Multi-tenancy: one user can belong to several businesses and switch between
  them; data is isolated by an Eloquent scope **and** PostgreSQL Row Level
  Security
- Branches, per-member branch access and a branch switcher
- Team invitations by email (hashed, expiring tokens) and member management
- Roles and permissions with privilege-escalation guards
- Append-only activity log
- Product catalog: categories, tax rates (inclusive or exclusive), products
  with variants, SKU and barcode
- Cashier screen: search, barcode/SKU entry, cart, cash payment with change,
  receipts at 58 mm and 80 mm
- Shifts: opening float, cash in/out, closing with expected vs counted cash
- Transaction history and voids (with permission and reason)
- Card payments on a standalone EDC terminal (approval code from the slip),
  split cash + card, refunds after a shift is closed, manager closing an
  abandoned shift
- Offline sales: the till keeps selling without a connection, syncs when it
  is back, and sends anything it cannot apply to a manager for a decision;
  installable as a PWA
- Stock: ingredients with recipes and items counted per piece, a ledger
  that cannot be edited, moving-average value, wastage, stock opname, low
  stock
- Purchasing: suppliers, purchase orders, receiving goods in parts;
  transfers between branches with stock in transit
- Restaurant: tables, takeaway or dine in, queue numbers, and a kitchen
  display that follows each order from new to collected
- Sign in with email and password, passkey, or "Lanjutkan dengan Google"
  (set up in [docs/GOOGLE_LOGIN.md](docs/GOOGLE_LOGIN.md))
- Customers and loyalty points (with consent; download and erase on
  request), points as a payment method, given back on void or refund
- Reports: sales, refunds, payment methods, products, branches, cashiers,
  net revenue and gross profit, reconciled with payments; CSV export
- Live updates (Laravel Reverb) for the kitchen display, bills and the
  guest's order page, and a queue screen for customers; polling when the
  realtime relay is down
- Bills paid later, and ordering from a QR code on the table (guests order
  on their phone, staff accept, payment at the till)
- Hold and resume carts, modifiers (e.g. sugar level, extra shot),
  predefined discounts, per-branch service charge and per-branch prices
- Neo Brutalism design system on Tailwind 4 + shadcn/ui, Indonesian UI

## Stack

| Layer    | Version                                                          |
| -------- | ---------------------------------------------------------------- |
| PHP      | 8.4                                                              |
| Laravel  | 13 (Fortify, Wayfinder, Inertia 3)                               |
| Frontend | React 19, TypeScript, Tailwind CSS 4, shadcn/ui, Lucide          |
| Database | PostgreSQL 17 (Supabase-compatible; local server in development) |
| Tests    | Pest 5, Playwright (Chromium), Larastan level 7, Pint            |

Queue, cache and sessions use the database driver for now. Redis, Reverb,
Sanctum and the Docker image are planned and listed as deferred in the roadmap.

## Set-up

Requirements: PHP 8.4 with `pdo_pgsql`, Composer, Node 24 (the version used; older versions are untested), PostgreSQL 15 or newer.

1. **Database.** The app needs a role that is **not a superuser and has no
   `BYPASSRLS`**, otherwise Row Level Security is skipped.

    ```sql
    CREATE ROLE kasir_app LOGIN NOSUPERUSER NOBYPASSRLS PASSWORD '<choose one>';
    CREATE DATABASE kasir OWNER kasir_app;
    CREATE DATABASE kasir_test OWNER kasir_app;
    CREATE DATABASE kasir_e2e OWNER kasir_app;  -- end-to-end tests
    ```

    On the original development machine PostgreSQL is a portable install that
    does not start with Windows:

    ```powershell
    ./scripts/dev-db.ps1 start
    ```

    `docker-compose.yml` offers PostgreSQL + Redis as an alternative. It has
    **not been run yet** (no Docker on the dev machine).

2. **Application.**

    ```powershell
    composer install
    npm install
    Copy-Item .env.example .env   # then set DB_PASSWORD
    php artisan key:generate
    php artisan migrate --seed
    php artisan tenancy:doctor
    ```

3. **Run.**

    ```powershell
    composer dev
    ```

    This starts the app server, queue listener, log viewer and Vite. Open
    <http://localhost:8000>.

### Demo accounts

`php artisan migrate --seed` creates a demo business in the `local`
environment only (`database/seeders/DemoSeeder.php`):

| Account            | Role                                   |
| ------------------ | -------------------------------------- |
| `demo@kasir.test`  | Owner of "Kopi Senja (Demo)"           |
| `kasir@kasir.test` | Cashier, limited to branch Cabang Dago |

The password for both is the value of `DEMO_PASSWORD` in `.env`. The demo
business also gets a small coffee-shop menu (10 products, PB1 10%) so the
cashier screen has something to sell.

Mail uses the `log` driver locally: verification and invitation links are in
`storage/logs/laravel.log`.

### Supabase

Not connected yet (no credentials were provided). When connecting:

- use the **session pooler or a direct connection (port 5432)**, not the
  transaction pooler (6543): tenant isolation relies on session settings;
- connect as a dedicated role without `BYPASSRLS`, not as `postgres`;
- run `php artisan tenancy:doctor` and do not serve traffic unless it passes.

## Daily commands

| Command                        | Purpose                                                                                                                          |
| ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| `php artisan test`             | Pest suite (needs the `kasir_test` database)                                                                                     |
| `composer test`                | Pint check + PHPStan + Pest                                                                                                      |
| `npm run test:e2e`             | Playwright end-to-end tests (wipes and seeds `kasir_e2e`; run `npm run build` first; one-time `npx playwright install chromium`) |
| `vendor/bin/pint`              | Format PHP                                                                                                                       |
| `vendor/bin/phpstan analyse`   | Static analysis                                                                                                                  |
| `npm run check`                | Lint and format check for the front end                                                                                          |
| `npm run types:check`          | TypeScript                                                                                                                       |
| `npm run build`                | Production build                                                                                                                 |
| `php artisan tenancy:doctor`   | Verify Row Level Security against the configured database                                                                        |
| `php artisan permissions:sync` | Mirror the permission catalog into the database                                                                                  |
| `php artisan reverb:start`     | Realtime relay on port 8080 (needs `REVERB_*` in `.env`; screens fall back to polling without it)                                |

## Layout

```
app/Modules/
  Tenancy/     tenant context, RLS session, memberships, business profile
  Access/      permission catalog, roles, authorizer
  Branches/    branches, branch access and current branch
  Team/        invitations and member management
  Onboarding/  business registration
  Audit/       append-only activity log
resources/js/  Inertia pages, layouts and the design system
docs/          PRD, architecture, database design, API, security, roadmap, log
```

Each module has its own service provider, routes, models, actions, policies and
requests. Rules for adding a module are in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Documentation

| Document                                              | Contents                                               |
| ----------------------------------------------------- | ------------------------------------------------------ |
| [PROJECT_OVERVIEW.md](docs/PROJECT_OVERVIEW.md)       | What the product is and where it stands                |
| [PRD.md](docs/PRD.md)                                 | Requirements by module and phase                       |
| [ARCHITECTURE.md](docs/ARCHITECTURE.md)               | Modular monolith, tenancy, authorization, risks        |
| [DATABASE_DESIGN.md](docs/DATABASE_DESIGN.md)         | Schema, ERD, constraints, later-phase design           |
| [API_DESIGN.md](docs/API_DESIGN.md)                   | Routes and API conventions                             |
| [SECURITY.md](docs/SECURITY.md)                       | Threat model, controls and their status, UU PDP        |
| [DEVELOPMENT_ROADMAP.md](docs/DEVELOPMENT_ROADMAP.md) | Phases, exit criteria, verification record             |
| [DEVELOPMENT_LOG.md](docs/DEVELOPMENT_LOG.md)         | Dated log of decisions, problems and fixes             |
| [DEPLOY_VERCEL.md](docs/DEPLOY_VERCEL.md)             | Deploy ke Vercel + Supabase (panduan bahasa Indonesia) |
| [SUPABASE.md](docs/SUPABASE.md)                       | Supabase (free) as the database, step by step          |
| [GOOGLE_LOGIN.md](docs/GOOGLE_LOGIN.md)               | Google OAuth client for "Lanjutkan dengan Google"      |

# Project Overview — Kasir by Rafli

**Tagline:** Semua Bisnis, Satu Platform.

Kasir by Rafli is a multi-tenant Point of Sale and business management SaaS.
One platform serves many independent businesses (tenants); each tenant can run
several branches, employees and POS terminals.

- **Category:** Universal POS & Business Management SaaS
- **Market:** Indonesia first, architecture ready for other countries
- **Currency:** IDR (whole rupiah, stored as integers)
- **Language:** Indonesian UI; i18n extraction is planned, not done
- **Design direction:** Neo Brutalism

## Current status

**Phase 1 (Foundation) is implemented and verified (2026-12-10).** Working
today: authentication (starter kit, UUID users), business onboarding,
multi-tenancy with PostgreSQL Row Level Security, branches, team invitations,
roles and permissions, an append-only activity log, and the Neo Brutalism
design system. **Nothing from Phase 2 onward exists yet**: no product catalog,
POS, payments, QRIS, offline mode, inventory, restaurant features or billing.
See [DEVELOPMENT_ROADMAP.md](DEVELOPMENT_ROADMAP.md) for the verification
record and what Phase 1 did not cover.

## Supported business types

Coffee shops, restaurants, cafes, bakeries, retail stores, minimarkets, grocery
stores, fashion stores, beauty businesses, food stalls, and other small and
medium businesses. Business-specific workflows (tables, kitchen, queue,
recipes) are modules inside one application, not separate products.

## Product pillars

1. **Fast cashier flow** — touch- and keyboard-friendly, minimal dialogs.
2. **Trustworthy money** — integer amounts, snapshots, no hard deletes, payments
   confirmed only by the provider.
3. **Strict tenant isolation** — application scope, authorization, and
   PostgreSQL Row Level Security.
4. **Works when the internet does not** — offline cash sales with explicit
   synchronisation and conflict handling (Phase 4).
5. **One platform, many business types** — modular monolith.
6. **Recognisable interface** — Neo Brutalism, never at the cost of cashier
   speed.

## Verified stack

Versions were read from the installed lock files.

| Layer         | Choice                                          | Notes                                                 |
| ------------- | ----------------------------------------------- | ----------------------------------------------------- |
| Language      | PHP 8.4                                         |                                                       |
| Framework     | Laravel 13                                      | Official React starter kit as the base                |
| Auth (web)    | Laravel Fortify                                 | Sessions, email verification, 2FA, passkeys           |
| Auth (API)    | Laravel Sanctum                                 | Planned — installed with the first `/api/v1` endpoint |
| Frontend      | React 19 + TypeScript + Inertia 3               | Wayfinder generates typed route helpers               |
| Styling       | Tailwind CSS 4 + shadcn/ui (Radix)              | Re-themed as the Neo Brutalism design system          |
| Icons         | lucide-react                                    |                                                       |
| Build         | Vite (vite-plus toolchain from the starter kit) |                                                       |
| Database      | PostgreSQL 17                                   | Supabase in production; local Postgres in dev         |
| Cache / queue | Database drivers in dev; Redis in production    | Redis not required for Phase 1                        |
| Realtime      | Laravel Reverb                                  | Planned — Phase 6                                     |
| Tests         | Pest 5; Playwright E2E (cash sale)              | Tests run against real PostgreSQL                     |

Supabase is used as managed PostgreSQL and storage only. Laravel is the single
business-logic and authorization layer; the browser never talks to Supabase.

## Repository layout

```
app/
  Models/User.php          Identity
  Actions/Fortify/, Http/  Starter-kit auth and account settings
  Modules/                 Business modules (Tenancy, Access, Branches, Team,
                           Onboarding, Audit; later Catalog, Pos, Payments, …)
database/migrations/       One ordered migration timeline
resources/js/              React + TypeScript (pages, components, layouts)
resources/css/app.css      Design tokens
routes/                    Starter-kit routes; module routes live in each module
tests/                     Pest tests
docs/                      This documentation
```

## Running locally

Requirements: PHP 8.4 (extensions `pdo_pgsql`, `pgsql`, `mbstring`, `openssl`,
`curl`, `fileinfo`, `intl`, `zip`, `sodium`), Composer 2, Node.js 24, and
PostgreSQL 17.

The local `.env` expects PostgreSQL on `127.0.0.1:5433` with:

- role `kasir_app` — **non-superuser, no `BYPASSRLS`** (required for Row Level
  Security to be effective)
- databases `kasir` (development), `kasir_test` (Pest) and `kasir_e2e`
  (Playwright, wiped on every run), all owned by `kasir_app`

```
./scripts/dev-db.ps1 start  # portable PostgreSQL on port 5433 (after each reboot)
composer install
npm install
cp .env.example .env        # set DB_PASSWORD, then: php artisan key:generate
php artisan migrate --seed  # demo business and accounts (local environment only)
php artisan tenancy:doctor  # proves Row Level Security is in force
composer dev                # app server, queue listener, logs, Vite
php artisan test
```

The root [README](../README.md) has the full set-up, the demo accounts and the
day-to-day commands.

`php` must be on `PATH` while Vite runs, because Wayfinder generates the typed
route helpers by calling artisan. Mail uses the `log` driver locally, so email
verification and invitation links appear in `storage/logs/laravel.log`.

## Documentation index

| Document                                         | Contents                                                                |
| ------------------------------------------------ | ----------------------------------------------------------------------- |
| [PRD.md](PRD.md)                                 | Personas, requirements by module and phase, non-functional requirements |
| [ARCHITECTURE.md](ARCHITECTURE.md)               | Modular monolith, multi-tenancy, authorization, planned designs, risks  |
| [DATABASE_DESIGN.md](DATABASE_DESIGN.md)         | Phase 1 schema and ERD, conceptual design for later phases              |
| [DEVELOPMENT_ROADMAP.md](DEVELOPMENT_ROADMAP.md) | Phases, exit criteria, Phase 1 checklist, deferred items                |
| [API_DESIGN.md](API_DESIGN.md)                   | Route and API conventions, Phase 1 routes, planned APIs                 |
| [SECURITY.md](SECURITY.md)                       | Threat model, controls, status, UU PDP checklist                        |

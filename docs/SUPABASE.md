# Supabase (free plan) as the database

Supabase is used only as **managed PostgreSQL**. Laravel stays the only way
to the data: sign-in, permissions, tenant isolation and business rules run
in Laravel, and the database enforces Row Level Security under it. The
Supabase Data API (the project URL with the anon key) is closed to the
application's tables.

Free plan limits to know: 500 MB database, the project is **paused after a
week without activity** (resume it from the dashboard), daily backups are
not included.

## 1. Create the project

1. <https://supabase.com/dashboard> → **New project**.
2. Region: **Southeast Asia (Singapore)**, closest to Indonesia.
3. Choose a strong database password for `postgres` and keep it in your
   password manager. The application does **not** use this account.

## 2. Create the application's role

The application must connect as a role that is not a superuser and cannot
bypass Row Level Security. In **SQL Editor**, run (choose your own long
random password; do not reuse the `postgres` one):

```sql
create role kasir_app with login password 'GANTI-DENGAN-KATA-SANDI-ACAK'
  nosuperuser nocreatedb nocreaterole nobypassrls;
grant usage, create on schema public to kasir_app;
```

The tables will be created by, and owned by, `kasir_app`; Row Level
Security is forced on the owner too.

## 3. Close the Data API (recommended)

**Project Settings → Data API**: turn the Data API off, or remove `public`
from the exposed schemas. The migration `close_supabase_data_api` already
removes every privilege of `anon`, `authenticated` and `service_role` on the
application's tables; this is a second lock.

## 4. Point Laravel at Supabase

Dashboard → **Connect** → **Session pooler** (not "Transaction pooler").
Copy the host; the project reference is the part after `postgres.` in the
user name shown there. In `.env`:

```dotenv
DB_CONNECTION=pgsql
DB_HOST=aws-0-ap-southeast-1.pooler.supabase.com   # from the dashboard
DB_PORT=5432                                       # session pooler
DB_DATABASE=postgres
DB_USERNAME=kasir_app.<project-ref>
DB_PASSWORD=<the kasir_app password from step 2>
DB_SSLMODE=require
```

Why the session pooler: the tenant of each request is kept in PostgreSQL
session variables. The transaction pooler (port 6543) lends one session to
many clients, which could mix tenants; `tenancy:doctor` refuses it. The
direct connection (`db.<ref>.supabase.co`) also works but is IPv6-only on
the free plan.

## 5. Create the tables and check isolation

```bash
php artisan config:clear
php artisan migrate --force
php artisan db:seed --class=DemoSeeder --force   # optional demo data
php artisan tenancy:doctor
```

`tenancy:doctor` must end with **"Tenant isolation is in force"**. It checks
the role, forced RLS on every tenant table, the pooler mode, and that the
Data API roles cannot touch the tables.

## Development and tests

Automated tests (`php artisan test`, Playwright) keep using a local
PostgreSQL (`kasir_test`, `kasir_e2e`): they wipe their database, which
must never be the Supabase one. Keep the Supabase settings in the `.env`
of the deployed app, and the local ones in development.

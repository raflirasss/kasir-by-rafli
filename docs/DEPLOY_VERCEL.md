# Deploying to Vercel (kasir.rafliras.site)

A free portfolio deployment: Vercel (Hobby, non-commercial) runs Laravel
as one serverless PHP function; Supabase (free) is the database.

## How it is put together

| Piece          | Where                                                                                                                                                                                                         |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| PHP            | `api/index.php` with the community runtime `vercel-php@0.9.0` (PHP 8.4/8.5, `pdo_pgsql`). Composer installs `vendor/` on Vercel                                                                               |
| Static files   | `npm run build` → `public/` (Vite assets, service worker, icons) served by Vercel's CDN                                                                                                                       |
| Routing        | `vercel.json`: real files first, everything else to `api/index.php`                                                                                                                                           |
| Region         | `sin1` (Singapore), next to Supabase `ap-southeast-1`                                                                                                                                                         |
| Writable files | only `/tmp` (compiled views, package manifests); sessions and cache in the database; logs to stderr                                                                                                           |
| Proxy          | `VERCEL` set → all proxies trusted, so URLs are https and rate limits see the client's address                                                                                                                |
| Route helpers  | Wayfinder output (`resources/js/actions`, `routes`, `wayfinder`) is committed: the Vercel build has no PHP. Regenerate with `php artisan wayfinder:generate --with-form` (any local build does it) and commit |

**Not on Vercel**: Reverb (WebSockets need a long-running server). The
screens fall back to polling every few seconds; nothing else changes. Queues
run synchronously (`QUEUE_CONNECTION=sync`). There are no scheduled tasks.

## Environment variables (Vercel → Project → Settings → Environment Variables)

Plain settings, already set on the project:

```dotenv
APP_NAME="Kasir by Rafli"
APP_ENV=production
APP_DEBUG=false
APP_URL=https://kasir.rafliras.site
APP_LOCALE=id
APP_FALLBACK_LOCALE=en
APP_FAKER_LOCALE=id_ID
BCRYPT_ROUNDS=12
LOG_CHANNEL=stderr
LOG_LEVEL=warning
DB_CONNECTION=pgsql
DB_HOST=aws-0-ap-southeast-1.pooler.supabase.com
DB_PORT=5432
DB_DATABASE=postgres
DB_USERNAME=kasir_app.rljgbccohmdmgjzqlgek
DB_SSLMODE=require
SESSION_DRIVER=database
SESSION_LIFETIME=120
SESSION_ENCRYPT=true
SESSION_SECURE_COOKIE=true
CACHE_STORE=database
QUEUE_CONNECTION=sync
BROADCAST_CONNECTION=null
FILESYSTEM_DISK=local
MAIL_MAILER=log
COMPOSER_NO_DEV=1
```

Secrets, **entered by the owner** (type "Sensitive"):

| Name                                       | Value                                                                            |
| ------------------------------------------ | -------------------------------------------------------------------------------- |
| `APP_KEY`                                  | output of `php artisan key:generate --show` (a new key, not the development one) |
| `DB_PASSWORD`                              | the password given to `kasir_app` in Supabase                                    |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | optional, see [GOOGLE_LOGIN.md](GOOGLE_LOGIN.md)                                 |

## Database

Migrations run from a computer, not on Vercel:

```bash
# .env.supabase (not committed): fill DB_PASSWORD (and DEMO_PASSWORD to seed)
php artisan migrate --env=supabase --force
php artisan db:seed --class=DemoSeeder --env=supabase --force   # optional
php artisan tenancy:doctor --env=supabase
```

## Domain

Vercel → Project → Domains → `kasir.rafliras.site`. At the DNS provider of
`rafliras.site`, add the record Vercel shows (a CNAME `kasir` pointing to
Vercel). The certificate is issued automatically.

## Known limits

- Email is logged, not sent (`MAIL_MAILER=log`): sign-up with email cannot
  be verified; Google sign-in and the demo accounts work. A free mail
  service (e.g. Resend) can be added later.
- Free Supabase pauses after a week without activity.
- Each warm function instance keeps one database connection (session
  pooler); fine for a portfolio, not for heavy traffic.

import { defineConfig, devices } from '@playwright/test';

/**
 * End-to-end tests run against a real Laravel server and a separate
 * PostgreSQL database (`kasir_e2e`, wiped and re-seeded on every run), using
 * the built front-end assets. Run `npm run build` first after front-end
 * changes; see docs/DEVELOPMENT_ROADMAP.md.
 */
const port = Number(process.env.E2E_PORT ?? 8010);
const baseURL = `http://127.0.0.1:${port}`;

export default defineConfig({
    testDir: './tests/e2e',
    fullyParallel: false,
    workers: 1,
    retries: 0,
    reporter: [['list']],
    timeout: 60_000,
    use: {
        baseURL,
        locale: 'id-ID',
        timezoneId: 'Asia/Jakarta',
        trace: 'retain-on-failure',
        screenshot: 'only-on-failure',
    },
    projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
    webServer: [
        {
            // --no-reload passes the environment below through to the server.
            command: `php artisan migrate:fresh --seed --force --no-interaction && php artisan serve --host=127.0.0.1 --port=${port} --no-reload`,
            url: `${baseURL}/login`,
            reuseExistingServer: false,
            timeout: 180_000,
            env: {
                APP_ENV: 'local',
                APP_URL: baseURL,
                DB_DATABASE: process.env.E2E_DB_DATABASE ?? 'kasir_e2e',
                MAIL_MAILER: 'array',
            },
        },
        {
            // Realtime relay (Laravel Reverb) on the port the built pages
            // use (VITE_REVERB_PORT); a dev relay already running is reused.
            command: 'php artisan reverb:start --no-interaction',
            port: Number(process.env.REVERB_PORT ?? 8080),
            reuseExistingServer: true,
            timeout: 60_000,
        },
    ],
});

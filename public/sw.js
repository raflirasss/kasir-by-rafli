/*
 * Kasir by Rafli — service worker.
 *
 * Keeps the cashier screen usable when the connection drops:
 *  - built assets (/build/*, hashed file names) are cached on first use;
 *  - the last successfully loaded cashier page (/pos) is kept and shown
 *    when a reload happens while offline.
 *
 * Nothing else is cached: no API responses, no other pages. The cached page
 * is removed on logout (see resources/js/lib/pwa.ts). Sales made offline are
 * not handled here; they live in IndexedDB and are sent by the page itself.
 */
const ASSETS = 'kasir-assets-v1';
const PAGES = 'kasir-pages-v1';
const POS_PATH = '/pos';

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (event) => {
    event.waitUntil(
        (async () => {
            for (const key of await caches.keys()) {
                if (key !== ASSETS && key !== PAGES) {
                    await caches.delete(key);
                }
            }

            await self.clients.claim();
        })(),
    );
});

// The page tells us which built files it loaded, so they are available
// offline even if they were fetched before this worker took control.
self.addEventListener('message', (event) => {
    const data = event.data;

    if (data?.type === 'cache-assets' && Array.isArray(data.urls)) {
        event.waitUntil(
            (async () => {
                const cache = await caches.open(ASSETS);

                for (const url of data.urls) {
                    const parsed = new URL(url, self.location.origin);

                    if (
                        parsed.origin === self.location.origin &&
                        parsed.pathname.startsWith('/build/') &&
                        !(await cache.match(parsed.href))
                    ) {
                        try {
                            await cache.add(parsed.href);
                        } catch {
                            // Ignore: fetched again next time.
                        }
                    }
                }
            })(),
        );
    }

    // The cashier screen is usually reached by in-app navigation, which never
    // loads the full page; fetch it once so a later offline reload works.
    if (data?.type === 'cache-pos') {
        event.waitUntil(
            (async () => {
                try {
                    const response = await fetch(POS_PATH, {
                        credentials: 'same-origin',
                        redirect: 'manual',
                    });

                    if (response.ok && response.type === 'basic') {
                        await (
                            await caches.open(PAGES)
                        ).put(POS_PATH, response);
                    }
                } catch {
                    // Offline right now; try again on the next visit.
                }
            })(),
        );
    }

    if (data?.type === 'forget-pages') {
        event.waitUntil(caches.delete(PAGES));
    }
});

self.addEventListener('fetch', (event) => {
    const request = event.request;

    if (request.method !== 'GET') {
        return;
    }

    const url = new URL(request.url);

    if (url.origin !== self.location.origin) {
        return;
    }

    if (url.pathname.startsWith('/build/')) {
        event.respondWith(
            (async () => {
                const cache = await caches.open(ASSETS);
                const cached = await cache.match(request);

                if (cached) {
                    return cached;
                }

                const response = await fetch(request);

                if (response.ok) {
                    await cache.put(request, response.clone());
                }

                return response;
            })(),
        );

        return;
    }

    if (request.mode === 'navigate' && url.pathname === POS_PATH) {
        event.respondWith(
            (async () => {
                try {
                    const response = await fetch(request);

                    if (
                        response.ok &&
                        !response.redirected &&
                        response.type === 'basic'
                    ) {
                        const cache = await caches.open(PAGES);
                        await cache.put(POS_PATH, response.clone());
                    }

                    return response;
                } catch (error) {
                    const cached = await (
                        await caches.open(PAGES)
                    ).match(POS_PATH);

                    if (cached) {
                        return cached;
                    }

                    throw error;
                }
            })(),
        );
    }
});

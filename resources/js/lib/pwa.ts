/**
 * Service worker registration (public/sw.js). Only on secure origins
 * (https or localhost), where browsers allow it.
 */
export function registerServiceWorker(): void {
    if (!('serviceWorker' in navigator) || !window.isSecureContext) {
        return;
    }

    window.addEventListener('load', () => {
        navigator.serviceWorker
            .register('/sw.js')
            .then(() => navigator.serviceWorker.ready)
            .then((registration) => {
                const urls = performance
                    .getEntriesByType('resource')
                    .map((entry) => entry.name)
                    .filter((name) =>
                        new URL(name).pathname.startsWith('/build/'),
                    );

                registration.active?.postMessage({
                    type: 'cache-assets',
                    urls,
                });
            })
            .catch(() => {
                // Offline reloads are a convenience; the app works without them.
            });
    });
}

/** Keep a fresh copy of the cashier page for offline reloads. */
export function cacheCashierPage(): void {
    navigator.serviceWorker?.ready
        .then((registration) =>
            registration.active?.postMessage({ type: 'cache-pos' }),
        )
        .catch(() => undefined);
}

/** Forget the cached cashier page (on logout). */
export function forgetOfflinePages(): void {
    navigator.serviceWorker?.controller?.postMessage({ type: 'forget-pages' });
}

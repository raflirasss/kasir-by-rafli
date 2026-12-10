import { router } from '@inertiajs/react';
import Echo from 'laravel-echo';
import Pusher from 'pusher-js';
import type { AuthorizerCallback } from 'pusher-js';
import { useEffect, useRef, useState } from 'react';

/**
 * Realtime "look again" signals from Laravel Reverb.
 *
 * Messages carry no data: on a signal the page reloads the props it shows
 * through its normal, authorised request. When the realtime server cannot
 * be reached (not configured, down, blocked network) pages fall back to
 * polling, so nothing depends on it.
 */

let echo: Echo<'reverb'> | null | undefined;

function xsrfToken(): string {
    const match = document.cookie.match(/(?:^|; )XSRF-TOKEN=([^;]*)/);

    return match ? decodeURIComponent(match[1]) : '';
}

function connection(): Echo<'reverb'> | null {
    if (echo !== undefined) {
        return echo;
    }

    const key = import.meta.env.VITE_REVERB_APP_KEY as string | undefined;

    if (!key || typeof window === 'undefined') {
        echo = null;

        return echo;
    }

    const scheme =
        (import.meta.env.VITE_REVERB_SCHEME as string | undefined) ?? 'https';
    const port = Number(import.meta.env.VITE_REVERB_PORT ?? 443);

    try {
        echo = new Echo({
            broadcaster: 'reverb',
            key,
            Pusher,
            wsHost:
                (import.meta.env.VITE_REVERB_HOST as string | undefined) ??
                window.location.hostname,
            wsPort: port,
            wssPort: port,
            forceTLS: scheme === 'https',
            enabledTransports: ['ws', 'wss'],
            // Private channels are authorised by the app on every
            // subscription, with the session cookie and CSRF token.
            authorizer: (channel: { name: string }) => ({
                authorize: (socketId: string, callback: AuthorizerCallback) => {
                    fetch('/broadcasting/auth', {
                        method: 'POST',
                        credentials: 'same-origin',
                        headers: {
                            'Content-Type': 'application/json',
                            Accept: 'application/json',
                            'X-XSRF-TOKEN': xsrfToken(),
                        },
                        body: JSON.stringify({
                            socket_id: socketId,
                            channel_name: channel.name,
                        }),
                    })
                        .then((response) =>
                            response.ok
                                ? response.json()
                                : Promise.reject(
                                      new Error(`auth ${response.status}`),
                                  ),
                        )
                        .then((data) => callback(null, data))
                        .catch((error: Error) => callback(error, null));
                },
            }),
        });
    } catch {
        echo = null;
    }

    return echo;
}

/**
 * Reload `only` these props when `event` arrives on `channel`, and poll
 * every `fallbackMs` while the realtime connection is not up (every
 * `safetyMs` while it is, in case a message is missed).
 *
 * @returns whether live updates are working.
 */
export function useLiveReload({
    channel,
    event,
    only,
    privateChannel = false,
    fallbackMs = 10_000,
    safetyMs = 60_000,
}: {
    channel: string | null;
    event: string;
    only: string[];
    privateChannel?: boolean;
    fallbackMs?: number;
    safetyMs?: number;
}): boolean {
    const [live, setLive] = useState(false);
    const onlyKey = only.join(',');
    const pending = useRef<number | null>(null);

    useEffect(() => {
        const reload = () => {
            if (pending.current !== null) {
                return;
            }

            // Several changes in a burst (a sale, its ticket, its queue
            // number) become one reload.
            pending.current = window.setTimeout(() => {
                pending.current = null;
                router.reload({ only: onlyKey.split(',') });
            }, 250);
        };

        const client = channel ? connection() : null;

        if (!client || !channel) {
            setLive(false);

            return;
        }

        const subscription = privateChannel
            ? client.private(channel)
            : client.channel(channel);
        subscription.listen(`.${event}`, reload);
        subscription.error(() => setLive(false));

        const socket = client.connector.pusher.connection;
        const update = () => setLive(socket.state === 'connected');
        update();
        socket.bind('state_change', update);

        return () => {
            socket.unbind('state_change', update);
            subscription.stopListening(`.${event}`);
            client.leave(channel);
        };
    }, [channel, event, onlyKey, privateChannel]);

    useEffect(() => {
        const timer = window.setInterval(
            () =>
                navigator.onLine && router.reload({ only: onlyKey.split(',') }),
            live ? safetyMs : fallbackMs,
        );

        return () => window.clearInterval(timer);
    }, [live, onlyKey, fallbackMs, safetyMs]);

    return live;
}

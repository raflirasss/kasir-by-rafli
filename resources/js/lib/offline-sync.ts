import { list, remove, enqueue } from '@/lib/offline-queue';
import type { QueuedSale } from '@/lib/offline-queue';
import { sync as syncRoute } from '@/routes/pos';

type Result = {
    client_uuid: string;
    status: 'synced' | 'duplicate' | 'conflict' | 'rejected';
    number?: string;
    reason?: string;
    message?: string;
};

export type SyncOutcome = {
    synced: number;
    conflicts: number;
    rejected: number;
    /** Network down, signed out, or a server error: nothing was lost. */
    failed: 'offline' | 'auth' | 'server' | null;
};

function xsrfToken(): string {
    const match = document.cookie.match(/(?:^|;\s*)XSRF-TOKEN=([^;]+)/);

    return match ? decodeURIComponent(match[1]) : '';
}

let running: Promise<SyncOutcome> | null = null;

/**
 * Send this user's queued sales to the server. Synced, duplicate and
 * conflict results leave the device (the server now holds them); rejected
 * sales stay, marked, for the cashier to see. One run at a time: a caller
 * that arrives during a run waits for it and gets an empty outcome, so the
 * result is reported once.
 */
export function syncPending(userId: string): Promise<SyncOutcome> {
    if (running) {
        return running.then(
            () => empty(),
            () => empty(),
        );
    }

    running = send(userId).finally(() => {
        running = null;
    });

    return running;
}

function empty(): SyncOutcome {
    return { synced: 0, conflicts: 0, rejected: 0, failed: null };
}

async function send(userId: string): Promise<SyncOutcome> {
    const outcome: SyncOutcome = {
        synced: 0,
        conflicts: 0,
        rejected: 0,
        failed: null,
    };
    const pending = (await list(userId)).filter((sale) => !sale.rejected);

    for (let start = 0; start < pending.length; start += 50) {
        const batch = pending.slice(start, start + 50);
        let response: Response;

        try {
            response = await fetch(syncRoute.url(), {
                method: 'POST',
                credentials: 'same-origin',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-Requested-With': 'XMLHttpRequest',
                    'X-XSRF-TOKEN': xsrfToken(),
                },
                body: JSON.stringify({
                    sales: batch.map((sale) => {
                        const payload: Partial<QueuedSale> = { ...sale };
                        delete payload.user_id;
                        delete payload.rejected;

                        return payload;
                    }),
                }),
            });
        } catch {
            return { ...outcome, failed: 'offline' };
        }

        if (response.status === 401 || response.status === 419) {
            return { ...outcome, failed: 'auth' };
        }

        if (!response.ok) {
            return { ...outcome, failed: 'server' };
        }

        const { results } = (await response.json()) as { results: Result[] };

        for (const result of results) {
            if (result.status === 'rejected') {
                const sale = batch.find(
                    (item) => item.client_uuid === result.client_uuid,
                );

                if (sale) {
                    await enqueue({
                        ...sale,
                        rejected: result.message ?? 'Ditolak server.',
                    });
                }

                outcome.rejected += 1;
                continue;
            }

            await remove(result.client_uuid);

            if (result.status === 'conflict') {
                outcome.conflicts += 1;
            } else {
                outcome.synced += 1;
            }
        }
    }

    return outcome;
}

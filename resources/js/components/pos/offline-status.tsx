import { router } from '@inertiajs/react';
import { CloudOff, CloudUpload, RefreshCw, Trash2, Wifi } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { formatRupiah } from '@/lib/money';
import { list, remove } from '@/lib/offline-queue';
import type { QueuedSale } from '@/lib/offline-queue';
import { syncPending } from '@/lib/offline-sync';

const RETRY_MS = 30_000;

/**
 * Sales waiting on this device, and whether the server can be reached.
 * `reachable` turns false when a request fails for lack of network (more
 * reliable than `navigator.onLine` alone) and true again after a sync.
 */
export function useOfflineSales(userId: string) {
    const [queued, setQueued] = useState<QueuedSale[]>([]);
    const [reachable, setReachable] = useState(() => navigator.onLine);
    const [syncing, setSyncing] = useState(false);
    const mounted = useRef(true);

    const refresh = useCallback(async () => {
        try {
            const sales = await list(userId);

            if (mounted.current) {
                setQueued(sales);
            }
        } catch {
            // IndexedDB unavailable (private mode): nothing queued.
        }
    }, [userId]);

    const sync = useCallback(
        async (announce = false) => {
            if (!navigator.onLine) {
                setReachable(false);

                return;
            }

            setSyncing(true);

            try {
                const outcome = await syncPending(userId);

                if (outcome.failed === 'offline') {
                    setReachable(false);
                } else {
                    setReachable(true);
                }

                if (outcome.failed === 'auth') {
                    toast.error(
                        'Sesi berakhir. Masuk lagi untuk mengirim transaksi offline.',
                    );
                }

                if (outcome.synced > 0) {
                    toast.success(
                        `${outcome.synced} transaksi offline tersinkron.`,
                    );
                }

                if (outcome.conflicts > 0) {
                    toast.warning(
                        `${outcome.conflicts} transaksi offline perlu keputusan manajer.`,
                    );
                }

                if (outcome.rejected > 0) {
                    toast.error(
                        `${outcome.rejected} transaksi offline ditolak server.`,
                    );
                }

                if (outcome.synced + outcome.conflicts > 0) {
                    router.reload({ only: ['shift'] });
                } else if (announce && outcome.failed === null) {
                    toast.success('Tidak ada transaksi yang menunggu.');
                }
            } finally {
                if (mounted.current) {
                    setSyncing(false);
                }

                await refresh();
            }
        },
        [refresh, userId],
    );

    useEffect(() => {
        mounted.current = true;
        void refresh().then(() => sync());

        const online = () => void sync();
        const offline = () => setReachable(false);
        window.addEventListener('online', online);
        window.addEventListener('offline', offline);

        return () => {
            mounted.current = false;
            window.removeEventListener('online', online);
            window.removeEventListener('offline', offline);
        };
    }, [refresh, sync]);

    const waiting = queued.filter((sale) => !sale.rejected);
    const rejected = queued.filter((sale) => sale.rejected);

    useEffect(() => {
        if (waiting.length === 0) {
            return;
        }

        const timer = window.setInterval(() => void sync(), RETRY_MS);

        return () => window.clearInterval(timer);
    }, [waiting.length, sync]);

    const discard = useCallback(
        async (clientUuid: string) => {
            await remove(clientUuid);
            await refresh();
        },
        [refresh],
    );

    return {
        reachable,
        markUnreachable: () => setReachable(false),
        waiting,
        rejected,
        syncing,
        sync,
        refresh,
        discard,
    };
}

export type OfflineSales = ReturnType<typeof useOfflineSales>;

/**
 * Connection and sync state on the cashier screen.
 */
export function OfflineStatus({ offline }: { offline: OfflineSales }) {
    const [showRejected, setShowRejected] = useState(false);
    const { reachable, waiting, rejected, syncing } = offline;

    return (
        <div
            className="flex flex-wrap items-center gap-2"
            data-test="offline-status"
        >
            {reachable ? (
                <Badge variant="secondary">
                    <Wifi />
                    Online
                </Badge>
            ) : (
                <Badge variant="destructive">
                    <CloudOff />
                    Offline · hanya tunai & EDC
                </Badge>
            )}
            {waiting.length > 0 && (
                <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => void offline.sync(true)}
                    disabled={syncing}
                >
                    {syncing ? (
                        <RefreshCw className="animate-spin" />
                    ) : (
                        <CloudUpload />
                    )}
                    {waiting.length} menunggu sinkron
                </Button>
            )}
            {rejected.length > 0 && (
                <Button
                    type="button"
                    size="sm"
                    variant="destructive"
                    onClick={() => setShowRejected(true)}
                >
                    {rejected.length} ditolak
                </Button>
            )}

            <Dialog open={showRejected} onOpenChange={setShowRejected}>
                <DialogContent className="sm:max-w-lg">
                    <DialogHeader>
                        <DialogTitle>Transaksi offline ditolak</DialogTitle>
                        <DialogDescription>
                            Server tidak menerima transaksi ini, jadi tidak
                            tercatat. Selesaikan uangnya secara manual dengan
                            manajer, lalu hapus dari perangkat ini.
                        </DialogDescription>
                    </DialogHeader>
                    <ul className="grid gap-2">
                        {rejected.map((sale) => (
                            <li
                                key={sale.client_uuid}
                                className="flex items-start justify-between gap-3 rounded-md border-2 border-foreground p-3 text-sm"
                            >
                                <div>
                                    <p className="num font-semibold">
                                        {formatRupiah(sale.expected_total)} ·{' '}
                                        {new Date(sale.sold_at).toLocaleString(
                                            'id-ID',
                                        )}
                                    </p>
                                    <p className="text-muted-foreground">
                                        {sale.rejected}
                                    </p>
                                </div>
                                <Button
                                    type="button"
                                    size="icon"
                                    variant="outline"
                                    aria-label="Hapus dari perangkat"
                                    onClick={() =>
                                        void offline.discard(sale.client_uuid)
                                    }
                                >
                                    <Trash2 />
                                </Button>
                            </li>
                        ))}
                    </ul>
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setShowRejected(false)}
                        >
                            Tutup
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}

import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    Banknote,
    Check,
    CircleCheck,
    Printer,
    QrCode,
    ReceiptText,
    X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { EmptyState } from '@/components/empty-state';
import { ReasonDialog } from '@/components/inventory/reason-dialog';
import { PageHeader } from '@/components/page-header';
import { PayDialog } from '@/components/pos/pay-dialog';
import type { Tender } from '@/components/pos/pay-dialog';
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
import { firstError } from '@/lib/errors';
import { formatRupiah } from '@/lib/money';
import { useLiveReload } from '@/lib/realtime';
import { cn } from '@/lib/utils';
import { pos } from '@/routes';
import { receipt } from '@/routes/orders';
import { cancel, confirm, index, settle } from '@/routes/open-orders';

type OpenOrder = {
    id: string;
    number: string;
    channel: 'pos' | 'qr';
    confirmed: boolean;
    service_label: string;
    table_name: string | null;
    customer_name: string | null;
    queue_number: number | null;
    placed_by: string | null;
    placed_at: string;
    created_at: string;
    grand_total: number;
    kitchen: string | null;
    items: {
        id: string;
        name: string;
        quantity: number;
        line_total: number;
        note: string | null;
        modifiers: string[];
    }[];
};

type Props = {
    branch: { id: string; name: string };
    has_shift: boolean;
    can: { cancel: boolean };
    orders: OpenOrder[];
    now: string;
};

type Paid = {
    id: string;
    number: string;
    grand_total: number;
    change: number;
    card: number;
    tendered: number;
};

/**
 * Orders placed now and paid later: bills from the till and orders guests
 * placed from a table's QR code. Refreshes every 10 seconds so new QR
 * orders show up without a reload.
 */
export default function OpenOrders({
    branch,
    has_shift,
    can,
    orders,
    now,
}: Props) {
    const tenantId = usePage().props.tenancy.tenant?.id;
    const live = useLiveReload({
        channel: tenantId
            ? `tenant.${tenantId}.branch.${branch.id}.orders`
            : null,
        event: 'orders.changed',
        only: ['orders', 'now'],
        privateChannel: true,
    });

    const [paying, setPaying] = useState<OpenOrder | null>(null);
    const [cancelling, setCancelling] = useState<OpenOrder | null>(null);
    const [processing, setProcessing] = useState(false);
    const [error, setError] = useState<string>();
    const [paid, setPaid] = useState<Paid | null>(null);
    useEffect(
        () =>
            router.on('flash', (event) => {
                const sale = (event as CustomEvent).detail?.flash?.sale as
                    | Paid
                    | undefined;

                if (sale) {
                    setPaid(sale);
                }
            }),
        [],
    );

    const waiting = orders.filter((order) => !order.confirmed);
    const bills = orders.filter((order) => order.confirmed);

    const accept = (order: OpenOrder) => {
        router.post(confirm.url(order.id), {}, { preserveScroll: true });
    };

    const pay = (tender: Tender) => {
        if (!paying) {
            return;
        }

        router.post(settle.url(paying.id), tender, {
            preserveScroll: true,
            onStart: () => {
                setProcessing(true);
                setError(undefined);
            },
            onFinish: () => setProcessing(false),
            onSuccess: () => setPaying(null),
            onError: (errors) => setError(firstError(errors)),
        });
    };

    return (
        <>
            <Head title="Tagihan terbuka" />
            <div className="grid gap-6 p-4 md:p-6">
                <PageHeader
                    title={`Tagihan terbuka · ${branch.name}`}
                    description={`Pesanan yang sudah dibuat tapi belum dibayar. ${live ? 'Diperbarui langsung.' : 'Diperbarui otomatis tiap 10 detik.'}`}
                >
                    <Button asChild variant="outline">
                        <Link href={pos()}>Kembali ke kasir</Link>
                    </Button>
                </PageHeader>

                {!has_shift && orders.length > 0 && (
                    <p className="rounded-md border-2 border-foreground bg-sun px-3 py-2 text-sm font-medium text-ink">
                        Buka shift di halaman Kasir untuk menerima pembayaran.
                    </p>
                )}

                {orders.length === 0 ? (
                    <EmptyState
                        icon={ReceiptText}
                        title="Tidak ada tagihan terbuka"
                        description="Simpan keranjang sebagai tagihan di kasir, atau tunggu pesanan dari QR meja."
                    />
                ) : (
                    <>
                        {waiting.length > 0 && (
                            <section
                                aria-label="Pesanan QR baru"
                                className="grid gap-3"
                            >
                                <h2 className="flex items-center gap-2 text-lg font-bold">
                                    <QrCode className="size-5" />
                                    Pesanan QR menunggu konfirmasi
                                </h2>
                                <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                                    {waiting.map((order) => (
                                        <OrderCard
                                            key={order.id}
                                            order={order}
                                            now={now}
                                        >
                                            <Button
                                                className="flex-1"
                                                onClick={() => accept(order)}
                                            >
                                                <Check />
                                                Terima
                                            </Button>
                                            <Button
                                                variant="outline"
                                                onClick={() =>
                                                    setCancelling(order)
                                                }
                                            >
                                                <X />
                                                Tolak
                                            </Button>
                                        </OrderCard>
                                    ))}
                                </div>
                            </section>
                        )}

                        <section
                            aria-label="Belum dibayar"
                            className="grid gap-3"
                        >
                            <h2 className="flex items-center gap-2 text-lg font-bold">
                                <ReceiptText className="size-5" />
                                Belum dibayar ({bills.length})
                            </h2>
                            {bills.length === 0 ? (
                                <p className="text-sm text-muted-foreground">
                                    Tidak ada tagihan yang menunggu dibayar.
                                </p>
                            ) : (
                                <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                                    {bills.map((order) => (
                                        <OrderCard
                                            key={order.id}
                                            order={order}
                                            now={now}
                                        >
                                            <Button
                                                className="flex-1"
                                                disabled={!has_shift}
                                                onClick={() => {
                                                    setError(undefined);
                                                    setPaying(order);
                                                }}
                                            >
                                                <Banknote />
                                                Bayar
                                            </Button>
                                            {can.cancel && (
                                                <Button
                                                    variant="outline"
                                                    onClick={() =>
                                                        setCancelling(order)
                                                    }
                                                >
                                                    <X />
                                                    Batalkan
                                                </Button>
                                            )}
                                        </OrderCard>
                                    ))}
                                </div>
                            )}
                        </section>
                    </>
                )}
            </div>

            {paying && (
                <PayDialog
                    total={paying.grand_total}
                    processing={processing}
                    error={error}
                    onPay={pay}
                    onClose={() => setPaying(null)}
                />
            )}

            {cancelling && (
                <ReasonDialog
                    url={cancel.url(cancelling.id)}
                    title={
                        cancelling.confirmed
                            ? `Batalkan ${cancelling.number}?`
                            : `Tolak pesanan meja ${cancelling.table_name ?? ''}?`
                    }
                    description={
                        cancelling.confirmed
                            ? 'Belum ada uang yang diterima. Stok dikembalikan dan pesanan hilang dari layar dapur.'
                            : 'Pesanan tidak dibuat. Tamu melihat statusnya "Dibatalkan".'
                    }
                    confirmLabel={cancelling.confirmed ? 'Batalkan' : 'Tolak'}
                    placeholder={
                        cancelling.confirmed
                            ? 'Contoh: tamu batal pesan'
                            : 'Contoh: pesanan iseng, tidak ada tamu di meja'
                    }
                    onClose={() => setCancelling(null)}
                />
            )}

            {paid && <PaidDialog paid={paid} onClose={() => setPaid(null)} />}
        </>
    );
}

function OrderCard({
    order,
    now,
    children,
}: {
    order: OpenOrder;
    now: string;
    children: React.ReactNode;
}) {
    const minutes = Math.max(
        0,
        Math.floor(
            (new Date(now).getTime() - new Date(order.created_at).getTime()) /
                60000,
        ),
    );

    return (
        <article
            aria-label={`Pesanan ${order.number}`}
            className={cn(
                'flex flex-col rounded-md border-2 border-foreground bg-card shadow-[4px_4px_0_0_var(--foreground)]',
                !order.confirmed && 'bg-sun/40',
            )}
        >
            <header className="flex items-start justify-between gap-2 border-b-2 border-foreground px-3 py-2">
                <div className="min-w-0">
                    <p className="num font-bold">
                        {order.table_name
                            ? `Meja ${order.table_name}`
                            : order.service_label}
                        {order.customer_name && ` · ${order.customer_name}`}
                    </p>
                    <p className="num text-xs text-muted-foreground">
                        {order.number} · {order.placed_at} ·{' '}
                        {order.channel === 'qr'
                            ? 'dari QR meja'
                            : `oleh ${order.placed_by ?? '—'}`}
                    </p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                    {order.queue_number != null && (
                        <Badge className="bg-lilac text-ink">
                            Antrian {order.queue_number}
                        </Badge>
                    )}
                    <span className="num text-xs whitespace-nowrap">
                        {minutes} mnt
                    </span>
                </div>
            </header>
            <ul className="grid flex-1 gap-1 px-3 py-2 text-sm">
                {order.items.map((item) => (
                    <li key={item.id}>
                        <div className="flex justify-between gap-2">
                            <span>
                                <span className="num font-semibold">
                                    {item.quantity}×
                                </span>{' '}
                                {item.name}
                            </span>
                            <span className="num">
                                {formatRupiah(item.line_total)}
                            </span>
                        </div>
                        {item.modifiers.length > 0 && (
                            <p className="text-xs text-muted-foreground">
                                {item.modifiers.join(', ')}
                            </p>
                        )}
                        {item.note && (
                            <p className="text-xs italic">“{item.note}”</p>
                        )}
                    </li>
                ))}
            </ul>
            <div className="grid gap-2 border-t-2 border-foreground px-3 py-2">
                <div className="flex items-center justify-between">
                    <span className="text-sm">
                        {order.kitchen ? `Dapur: ${order.kitchen}` : 'Total'}
                    </span>
                    <span className="num font-display text-lg font-bold">
                        {formatRupiah(order.grand_total)}
                    </span>
                </div>
                <div className="flex gap-2">{children}</div>
            </div>
        </article>
    );
}

function PaidDialog({ paid, onClose }: { paid: Paid; onClose: () => void }) {
    return (
        <Dialog open onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="sm:max-w-sm">
                <DialogHeader className="items-center text-center">
                    <div className="flex size-12 items-center justify-center rounded-full border-2 border-foreground bg-lilac text-ink">
                        <CircleCheck className="size-6" />
                    </div>
                    <DialogTitle>Tagihan lunas</DialogTitle>
                    <DialogDescription className="num">
                        {paid.number}
                    </DialogDescription>
                </DialogHeader>
                <div className="rounded-md border-2 border-foreground bg-sun px-4 py-3 text-center text-ink">
                    <p className="text-xs font-semibold tracking-wide uppercase">
                        Kembalian
                    </p>
                    <p className="num font-display text-4xl font-bold">
                        {formatRupiah(paid.change)}
                    </p>
                    <p className="num mt-1 text-sm">
                        Total {formatRupiah(paid.grand_total)}
                    </p>
                </div>
                <DialogFooter className="sm:justify-center">
                    <Button
                        variant="outline"
                        onClick={() =>
                            window.open(
                                receipt.url(paid.id, {
                                    query: { print: '1' },
                                }),
                                '_blank',
                                'noopener',
                            )
                        }
                    >
                        <Printer />
                        Cetak struk
                    </Button>
                    <Button onClick={onClose} autoFocus>
                        Selesai
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

OpenOrders.layout = {
    breadcrumbs: [
        { title: 'Kasir', href: pos() },
        { title: 'Tagihan terbuka', href: index() },
    ],
};

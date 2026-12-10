import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, Check } from 'lucide-react';
import { formatRupiah } from '@/lib/money';
import { useLiveReload } from '@/lib/realtime';
import { cn } from '@/lib/utils';
import { menu } from '@/routes/guest';

type State =
    | 'waiting'
    | 'confirmed'
    | 'preparing'
    | 'ready'
    | 'served'
    | 'paid'
    | 'cancelled';

type Props = {
    token: string;
    /** Public channel that only says "look again". */
    channel: string;
    business: string;
    branch: string;
    table: string;
    order: {
        number: string;
        customer_name: string | null;
        queue_number: number | null;
        subtotal: number;
        service_charge_total: number;
        tax_total: number;
        grand_total: number;
        state: State;
        label: string;
        items: {
            id: string;
            name: string;
            quantity: number;
            line_total: number;
            note: string | null;
            modifiers: string[];
        }[];
    };
};

const STEPS: { state: State; label: string }[] = [
    { state: 'waiting', label: 'Dikirim' },
    { state: 'confirmed', label: 'Diterima kasir' },
    { state: 'preparing', label: 'Sedang dibuat' },
    { state: 'ready', label: 'Siap diantar' },
];

const ORDER: State[] = ['waiting', 'confirmed', 'preparing', 'ready', 'served'];

/**
 * Where a guest's QR order stands. Refreshes every 10 seconds.
 */
export default function GuestOrder({
    token,
    channel,
    business,
    branch,
    table,
    order,
}: Props) {
    useLiveReload({ channel, event: 'order.changed', only: ['order'] });

    const reached = ORDER.indexOf(order.state);
    const finished = order.state === 'paid' || order.state === 'cancelled';

    return (
        <>
            <Head title={`Pesanan · Meja ${table}`} />
            <div className="mx-auto grid min-h-svh max-w-xl content-start gap-4 bg-background p-4">
                <header>
                    <p className="text-xs font-semibold tracking-wide uppercase">
                        {business} · {branch}
                    </p>
                    <h1 className="font-display text-2xl font-bold">
                        Pesanan Meja {table}
                    </h1>
                    {order.customer_name && (
                        <p className="text-sm">
                            Atas nama {order.customer_name}
                        </p>
                    )}
                </header>

                <section
                    aria-label="Status pesanan"
                    className={cn(
                        'rounded-md border-2 border-foreground px-4 py-3 text-center text-ink',
                        order.state === 'cancelled' ? 'bg-coral' : 'bg-sun',
                    )}
                >
                    <p className="text-xs font-semibold tracking-wide uppercase">
                        Status
                    </p>
                    <p
                        data-test="guest-status"
                        className="font-display text-2xl font-bold"
                    >
                        {order.label}
                    </p>
                    {order.queue_number != null && (
                        <p className="num mt-1 text-lg">
                            Nomor antrian <strong>{order.queue_number}</strong>
                        </p>
                    )}
                    {order.state === 'waiting' && (
                        <p className="mt-1 text-sm">
                            Kasir akan mengonfirmasi pesanan Anda sebentar lagi.
                        </p>
                    )}
                    {order.state === 'cancelled' && (
                        <p className="mt-1 text-sm">
                            Pesanan tidak dibuat. Tanyakan ke kasir bila perlu.
                        </p>
                    )}
                </section>

                {!finished && (
                    <ol className="grid grid-cols-4 gap-1 text-center text-xs">
                        {STEPS.map((step, position) => {
                            const done = reached >= position;

                            return (
                                <li
                                    key={step.state}
                                    className="grid justify-items-center gap-1"
                                >
                                    <span
                                        className={cn(
                                            'flex size-7 items-center justify-center rounded-full border-2 border-foreground',
                                            done ? 'bg-lilac' : 'bg-card',
                                        )}
                                    >
                                        {done && <Check className="size-4" />}
                                    </span>
                                    {step.label}
                                </li>
                            );
                        })}
                    </ol>
                )}

                <section className="grid gap-2 rounded-md border-2 border-foreground bg-card p-3">
                    <ul className="grid gap-2 text-sm">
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
                                    <p className="text-xs italic">
                                        “{item.note}”
                                    </p>
                                )}
                            </li>
                        ))}
                    </ul>
                    <dl className="grid gap-1 border-t-2 border-foreground pt-2 text-sm">
                        {order.service_charge_total > 0 && (
                            <div className="flex justify-between">
                                <dt>Biaya layanan</dt>
                                <dd className="num">
                                    {formatRupiah(order.service_charge_total)}
                                </dd>
                            </div>
                        )}
                        {order.tax_total > 0 && (
                            <div className="flex justify-between">
                                <dt>Pajak</dt>
                                <dd className="num">
                                    {formatRupiah(order.tax_total)}
                                </dd>
                            </div>
                        )}
                        <div className="flex justify-between text-base font-bold">
                            <dt>Total</dt>
                            <dd className="num">
                                {formatRupiah(order.grand_total)}
                            </dd>
                        </div>
                    </dl>
                    <p className="text-xs text-muted-foreground">
                        {order.state === 'paid'
                            ? 'Sudah dibayar. Terima kasih!'
                            : 'Bayar di kasir. Pembayaran tidak bisa dilakukan dari halaman ini.'}
                    </p>
                </section>

                <Link
                    href={menu(token)}
                    className="flex items-center gap-2 text-sm font-semibold underline underline-offset-4"
                >
                    <ArrowLeft className="size-4" />
                    Kembali ke menu
                </Link>
            </div>
        </>
    );
}

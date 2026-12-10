import { Head, useForm } from '@inertiajs/react';
import { Ban, Printer, Undo2 } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { CheckRow } from '@/components/check-row';
import { Field } from '@/components/form-field';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { formatRate, formatRupiah, formatSignedRupiah } from '@/lib/money';
import { index, receipt, refund, voidMethod } from '@/routes/orders';
import { StatusBadge } from './index';
import { Badge } from '@/components/ui/badge';

export type OrderDetail = {
    id: string;
    number: string;
    branch: string;
    cashier: string;
    completed_at: string;
    status: 'open' | 'completed' | 'voided';
    payment_status: string;
    offline: boolean;
    service_type: 'takeaway' | 'dine_in';
    service_label: string;
    table_name: string | null;
    queue_number: number | null;
    customer_name: string | null;
    synced_at: string | null;
    adjustment_total: number;
    subtotal: number;
    tax_total: number;
    discount_total: number;
    discount_name: string | null;
    service_charge_total: number;
    service_charge_bp: number;
    grand_total: number;
    paid_total: number;
    change_amount: number;
    voided_at: string | null;
    voided_by: string | null;
    void_reason: string | null;
    refund: {
        at: string;
        by: string;
        reason: string;
        cash_amount: number;
        card_amount: number;
        card_reference: string | null;
        restocked: boolean;
    } | null;
    items: {
        id: string;
        name: string;
        sku: string | null;
        quantity: number;
        unit_price: number;
        tax_name: string | null;
        tax_rate_bp: number;
        tax_inclusive: boolean;
        tax_amount: number;
        line_subtotal: number;
        line_total: number;
        note: string | null;
        modifiers: { name: string; price_delta: number }[];
    }[];
    payments: {
        id: string;
        method: string;
        status: string;
        amount: number;
        tendered: number | null;
        change: number;
        reference: string | null;
    }[];
};

type Props = {
    order: OrderDetail;
    can: { void: boolean; refund: boolean };
};

function VoidDialog({
    order,
    onClose,
}: {
    order: OrderDetail;
    onClose: () => void;
}) {
    const form = useForm({ reason: '' });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.post(voidMethod.url(order.id), { onSuccess: onClose });
    };

    return (
        <Dialog open onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="sm:max-w-md">
                <form onSubmit={submit} className="grid gap-5">
                    <DialogHeader>
                        <DialogTitle>Batalkan {order.number}?</DialogTitle>
                        <DialogDescription>
                            Kembalikan {formatRupiah(order.paid_total)} kepada
                            pelanggan. Bagian tunai dikurangkan dari kas shift;
                            bagian kartu harus dibatalkan juga di mesin EDC.
                            Transaksi tetap tercatat dengan status dibatalkan.
                        </DialogDescription>
                    </DialogHeader>
                    <Field
                        label="Alasan"
                        htmlFor="void-reason"
                        error={form.errors.reason}
                    >
                        <Input
                            id="void-reason"
                            value={form.data.reason}
                            onChange={(event) =>
                                form.setData('reason', event.target.value)
                            }
                            placeholder="mis. pesanan salah input"
                            maxLength={200}
                            required
                            autoFocus
                        />
                    </Field>
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onClose}
                        >
                            Kembali
                        </Button>
                        <Button
                            variant="destructive"
                            disabled={form.processing}
                        >
                            {form.processing ? <Spinner /> : <Ban />}
                            Batalkan transaksi
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

function RefundDialog({
    order,
    onClose,
}: {
    order: OrderDetail;
    onClose: () => void;
}) {
    const form = useForm({ reason: '', card_reference: '', restock: false });
    const paid = order.payments.filter((payment) => payment.status === 'paid');
    const cash = paid
        .filter((payment) => payment.method === 'cash')
        .reduce((sum, payment) => sum + payment.amount, 0);
    const card = paid
        .filter((payment) => payment.method === 'card')
        .reduce((sum, payment) => sum + payment.amount, 0);

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.transform((data) => ({
            ...data,
            card_reference: data.card_reference || null,
        }));
        form.post(refund.url(order.id), { onSuccess: onClose });
    };

    return (
        <Dialog open onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="sm:max-w-md">
                <form onSubmit={submit} className="grid gap-5">
                    <DialogHeader>
                        <DialogTitle>Refund {order.number}?</DialogTitle>
                        <DialogDescription>
                            {cash > 0 &&
                                `${formatRupiah(cash)} tunai keluar dari laci shift Anda yang sedang buka di cabang ini. `}
                            {card > 0 &&
                                `${formatRupiah(card)} dikembalikan lewat mesin EDC; isi kode refund-nya. `}
                            Transaksi tetap tercatat dengan status refund.
                        </DialogDescription>
                    </DialogHeader>
                    <Field
                        label="Alasan"
                        htmlFor="refund-reason"
                        error={form.errors.reason}
                    >
                        <Input
                            id="refund-reason"
                            value={form.data.reason}
                            onChange={(event) =>
                                form.setData('reason', event.target.value)
                            }
                            maxLength={200}
                            required
                            autoFocus
                        />
                    </Field>
                    <CheckRow
                        checked={form.data.restock}
                        onChange={(checked) => form.setData('restock', checked)}
                        label="Kembalikan barang ke stok"
                        description="Hanya jika barangnya kembali utuh dan bisa dijual lagi. Makanan dan minuman yang sudah dibuat biasanya tidak."
                    />
                    {card > 0 && (
                        <Field
                            label="Kode refund EDC"
                            htmlFor="refund-card-reference"
                            error={form.errors.card_reference}
                        >
                            <Input
                                id="refund-card-reference"
                                value={form.data.card_reference}
                                onChange={(event) =>
                                    form.setData(
                                        'card_reference',
                                        event.target.value.replace(
                                            /[^A-Za-z0-9-]/g,
                                            '',
                                        ),
                                    )
                                }
                                maxLength={40}
                                className="num uppercase"
                                required
                            />
                        </Field>
                    )}
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onClose}
                        >
                            Kembali
                        </Button>
                        <Button
                            variant="destructive"
                            disabled={form.processing}
                        >
                            {form.processing ? <Spinner /> : <Undo2 />}
                            Refund {formatRupiah(cash + card)}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

export default function OrderShow({ order, can }: Props) {
    const [voiding, setVoiding] = useState(false);
    const [refunding, setRefunding] = useState(false);
    const voided = order.status === 'voided';

    return (
        <>
            <Head title={order.number} />
            <div className="grid max-w-3xl gap-6 p-4 md:p-6">
                <PageHeader
                    title={order.number}
                    description={[
                        order.branch,
                        order.completed_at,
                        order.cashier,
                        order.service_label +
                            (order.table_name
                                ? ` meja ${order.table_name}`
                                : ''),
                        order.queue_number !== null
                            ? `antrian ${order.queue_number}`
                            : null,
                        order.customer_name,
                    ]
                        .filter(Boolean)
                        .join(' · ')}
                >
                    <StatusBadge
                        status={order.status}
                        paymentStatus={order.payment_status}
                    />
                    {order.offline && <Badge variant="outline">Offline</Badge>}
                </PageHeader>

                {order.offline && (
                    <p className="num rounded-md border-2 border-foreground bg-card px-4 py-3 text-sm">
                        Dibuat saat kasir offline, tersinkron {order.synced_at}.
                        {order.adjustment_total !== 0 &&
                            ` Diterima manajer dengan total yang dibayar pelanggan; selisih dengan harga saat sinkron ${formatSignedRupiah(order.adjustment_total)}.`}
                    </p>
                )}

                <div className="flex flex-wrap gap-2">
                    <Button
                        variant="outline"
                        onClick={() =>
                            window.open(
                                receipt.url(order.id, {
                                    query: { print: '1' },
                                }),
                                '_blank',
                                'noopener',
                            )
                        }
                    >
                        <Printer />
                        Cetak struk 58 mm
                    </Button>
                    <Button
                        variant="outline"
                        onClick={() =>
                            window.open(
                                receipt.url(order.id, {
                                    query: { width: '80', print: '1' },
                                }),
                                '_blank',
                                'noopener',
                            )
                        }
                    >
                        <Printer />
                        80 mm
                    </Button>
                    {can.void && (
                        <Button
                            variant="destructive"
                            onClick={() => setVoiding(true)}
                        >
                            <Ban />
                            Batalkan
                        </Button>
                    )}
                    {can.refund && (
                        <Button
                            variant="destructive"
                            onClick={() => setRefunding(true)}
                        >
                            <Undo2 />
                            Refund
                        </Button>
                    )}
                </div>

                {voided && (
                    <div className="rounded-md border-2 border-foreground bg-coral px-4 py-3 text-sm text-ink">
                        <p className="font-semibold">
                            Dibatalkan {order.voided_at} oleh {order.voided_by}
                        </p>
                        <p>Alasan: {order.void_reason}</p>
                    </div>
                )}

                {order.refund && (
                    <div className="rounded-md border-2 border-foreground bg-coral px-4 py-3 text-sm text-ink">
                        <p className="font-semibold">
                            Refund {order.refund.at} oleh {order.refund.by}
                        </p>
                        <p>Alasan: {order.refund.reason}</p>
                        <p className="num">
                            {order.refund.cash_amount > 0 &&
                                `Tunai ${formatRupiah(order.refund.cash_amount)}`}
                            {order.refund.cash_amount > 0 &&
                                order.refund.card_amount > 0 &&
                                ' · '}
                            {order.refund.card_amount > 0 &&
                                `Kartu ${formatRupiah(order.refund.card_amount)} (kode ${order.refund.card_reference})`}
                        </p>
                        {order.refund.restocked && (
                            <p>Barang dikembalikan ke stok.</p>
                        )}
                    </div>
                )}

                <Card className="gap-0 py-0">
                    <ul className="divide-y-2 divide-foreground/10">
                        {order.items.map((item) => (
                            <li
                                key={item.id}
                                className="flex items-start justify-between gap-4 px-4 py-3 text-sm"
                            >
                                <div className="min-w-0">
                                    <p className="font-semibold">{item.name}</p>
                                    <p className="num text-muted-foreground">
                                        {item.quantity} ×{' '}
                                        {formatRupiah(item.unit_price)}
                                        {item.tax_name &&
                                            ` · ${item.tax_name} ${formatRate(item.tax_rate_bp)}${
                                                item.tax_inclusive
                                                    ? ' (termasuk)'
                                                    : ''
                                            }`}
                                    </p>
                                    {item.modifiers.length > 0 && (
                                        <p className="text-muted-foreground">
                                            {item.modifiers
                                                .map(
                                                    (modifier) => modifier.name,
                                                )
                                                .join(', ')}
                                        </p>
                                    )}
                                    {item.note && (
                                        <p className="italic">“{item.note}”</p>
                                    )}
                                </div>
                                <p className="num shrink-0 font-semibold">
                                    {formatRupiah(item.line_subtotal)}
                                </p>
                            </li>
                        ))}
                    </ul>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Pembayaran</CardTitle>
                    </CardHeader>
                    <CardContent className="grid gap-1.5 text-sm">
                        <Row
                            label="Subtotal"
                            value={formatRupiah(order.subtotal)}
                        />
                        {order.discount_total > 0 && (
                            <Row
                                label={`Diskon ${order.discount_name ?? ''}`}
                                value={`−${formatRupiah(order.discount_total)}`}
                            />
                        )}
                        {order.service_charge_total > 0 && (
                            <Row
                                label={`Service charge ${formatRate(order.service_charge_bp)}`}
                                value={formatRupiah(order.service_charge_total)}
                            />
                        )}
                        <Row
                            label="Pajak"
                            value={formatRupiah(order.tax_total)}
                        />
                        {order.adjustment_total !== 0 && (
                            <Row
                                label="Penyesuaian offline"
                                value={formatSignedRupiah(
                                    order.adjustment_total,
                                )}
                            />
                        )}
                        <Row
                            label="Total"
                            value={formatRupiah(order.grand_total)}
                            strong
                        />
                        {order.payments.map((payment) => (
                            <div
                                key={payment.id}
                                className="mt-2 grid gap-1.5 border-t-2 border-dashed border-foreground/40 pt-2"
                            >
                                {payment.method === 'card' ? (
                                    <Row
                                        label={`Kartu EDC · ${payment.reference ?? ''}${payment.status === 'refunded' ? ' (dikembalikan)' : ''}`}
                                        value={formatRupiah(payment.amount)}
                                    />
                                ) : (
                                    <>
                                        <Row
                                            label={`Tunai${payment.status === 'refunded' ? ' (dikembalikan)' : ''}`}
                                            value={formatRupiah(
                                                payment.tendered ??
                                                    payment.amount,
                                            )}
                                        />
                                        <Row
                                            label="Kembalian"
                                            value={formatRupiah(payment.change)}
                                        />
                                    </>
                                )}
                            </div>
                        ))}
                    </CardContent>
                </Card>
            </div>

            {voiding && (
                <VoidDialog order={order} onClose={() => setVoiding(false)} />
            )}
            {refunding && (
                <RefundDialog
                    order={order}
                    onClose={() => setRefunding(false)}
                />
            )}
        </>
    );
}

function Row({
    label,
    value,
    strong = false,
}: {
    label: string;
    value: string;
    strong?: boolean;
}) {
    return (
        <div
            className={`flex justify-between ${strong ? 'font-display text-lg font-bold' : ''}`}
        >
            <span>{label}</span>
            <span className="num">{value}</span>
        </div>
    );
}

OrderShow.layout = {
    breadcrumbs: [{ title: 'Transaksi', href: index() }],
};

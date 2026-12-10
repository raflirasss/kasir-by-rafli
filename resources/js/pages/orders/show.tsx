import { Head, useForm } from '@inertiajs/react';
import { Ban, Printer } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';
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
import { formatRate, formatRupiah } from '@/lib/money';
import { index, receipt, voidMethod } from '@/routes/orders';
import { StatusBadge } from './index';

export type OrderDetail = {
    id: string;
    number: string;
    branch: string;
    cashier: string;
    completed_at: string;
    status: 'completed' | 'voided';
    payment_status: string;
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
    }[];
};

type Props = {
    order: OrderDetail;
    can: { void: boolean };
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
                            Kembalikan {formatRupiah(order.paid_total)} tunai
                            kepada pelanggan. Transaksi tetap tercatat dengan
                            status dibatalkan, dan uangnya dikurangkan dari kas
                            shift.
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

export default function OrderShow({ order, can }: Props) {
    const [voiding, setVoiding] = useState(false);
    const voided = order.status === 'voided';

    return (
        <>
            <Head title={order.number} />
            <div className="grid max-w-3xl gap-6 p-4 md:p-6">
                <PageHeader
                    title={order.number}
                    description={`${order.branch} · ${order.completed_at} · ${order.cashier}`}
                >
                    <StatusBadge status={order.status} />
                </PageHeader>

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
                </div>

                {voided && (
                    <div className="rounded-md border-2 border-foreground bg-coral px-4 py-3 text-sm text-ink">
                        <p className="font-semibold">
                            Dibatalkan {order.voided_at} oleh {order.voided_by}
                        </p>
                        <p>Alasan: {order.void_reason}</p>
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
                                <Row
                                    label={`Tunai${payment.status === 'refunded' ? ' (dikembalikan)' : ''}`}
                                    value={formatRupiah(
                                        payment.tendered ?? payment.amount,
                                    )}
                                />
                                <Row
                                    label="Kembalian"
                                    value={formatRupiah(payment.change)}
                                />
                            </div>
                        ))}
                    </CardContent>
                </Card>
            </div>

            {voiding && (
                <VoidDialog order={order} onClose={() => setVoiding(false)} />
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

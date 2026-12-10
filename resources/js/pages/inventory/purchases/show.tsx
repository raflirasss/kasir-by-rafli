import { Head, useForm } from '@inertiajs/react';
import { Ban, PackageCheck } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { Field } from '@/components/form-field';
import { QuantityInput } from '@/components/inventory/quantity-input';
import { ReasonDialog } from '@/components/inventory/reason-dialog';
import { DocumentStatus } from '@/components/inventory/status-badge';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { firstError } from '@/lib/errors';
import { formatRupiah } from '@/lib/money';
import { formatQuantity } from '@/lib/quantity';
import { index as inventory } from '@/routes/inventory';
import { end, index, receive } from '@/routes/inventory/purchases';

type Line = {
    id: string;
    name: string;
    unit_label: string;
    quantity: string;
    total_cost: number;
    received_quantity: string;
    received_cost: number;
    remaining: string;
};

type Order = {
    id: string;
    number: string;
    status: string;
    status_label: string;
    open: boolean;
    supplier: {
        id: string;
        name: string;
        contact_name: string | null;
        phone: string | null;
    };
    total: number;
    note: string | null;
    created_by: string;
    ordered_at: string;
    completed_at: string | null;
    cancelled_at: string | null;
    cancel_reason: string | null;
    lines: Line[];
    receipts: {
        id: string;
        at: string;
        user: string;
        note: string | null;
        value: number;
        lines: { name: string; unit_label: string; quantity: string }[];
    }[];
};

export default function PurchaseOrderShow({ order }: { order: Order }) {
    const [ending, setEnding] = useState(false);
    const partlyReceived = order.status === 'partial';

    return (
        <>
            <Head title={order.number} />
            <div className="grid max-w-4xl gap-6 p-4 md:p-6">
                <PageHeader
                    title={order.number}
                    description={`${order.supplier.name} · dipesan ${order.ordered_at} oleh ${order.created_by}`}
                >
                    <DocumentStatus
                        status={order.status}
                        label={order.status_label}
                    />
                    {order.open && (
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setEnding(true)}
                        >
                            <Ban />
                            {partlyReceived ? 'Tutup PO' : 'Batalkan PO'}
                        </Button>
                    )}
                </PageHeader>

                <Card>
                    <CardContent className="grid gap-3 text-sm sm:grid-cols-3">
                        <Info label="Supplier">
                            {order.supplier.name}
                            {(order.supplier.contact_name ||
                                order.supplier.phone) && (
                                <span className="block text-muted-foreground">
                                    {[
                                        order.supplier.contact_name,
                                        order.supplier.phone,
                                    ]
                                        .filter(Boolean)
                                        .join(' · ')}
                                </span>
                            )}
                        </Info>
                        <Info label="Total pesanan">
                            <span className="num font-semibold">
                                {formatRupiah(order.total)}
                            </span>
                        </Info>
                        {order.completed_at && (
                            <Info
                                label={
                                    order.status === 'closed'
                                        ? 'Ditutup'
                                        : 'Selesai diterima'
                                }
                            >
                                {order.completed_at}
                            </Info>
                        )}
                        {order.cancelled_at && (
                            <Info label="Dibatalkan">{order.cancelled_at}</Info>
                        )}
                        {order.cancel_reason && (
                            <Info label="Alasan">{order.cancel_reason}</Info>
                        )}
                        {order.note && (
                            <Info label="Catatan">{order.note}</Info>
                        )}
                    </CardContent>
                </Card>

                {order.open ? (
                    <ReceiveForm order={order} />
                ) : (
                    <LinesTable lines={order.lines} />
                )}

                {order.receipts.length > 0 && (
                    <Card>
                        <CardHeader>
                            <CardTitle>Penerimaan barang</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <ul className="grid gap-3 text-sm">
                                {order.receipts.map((receipt) => (
                                    <li
                                        key={receipt.id}
                                        className="rounded-md border-2 border-foreground/15 px-3 py-2"
                                    >
                                        <div className="flex flex-wrap justify-between gap-2">
                                            <span className="font-semibold">
                                                {receipt.at} · {receipt.user}
                                            </span>
                                            <span className="num font-semibold">
                                                {formatRupiah(receipt.value)}
                                            </span>
                                        </div>
                                        <p className="text-muted-foreground">
                                            {receipt.lines
                                                .map(
                                                    (line) =>
                                                        `${line.name} ${formatQuantity(line.quantity)} ${line.unit_label}`,
                                                )
                                                .join(', ')}
                                        </p>
                                        {receipt.note && (
                                            <p className="text-muted-foreground">
                                                {receipt.note}
                                            </p>
                                        )}
                                    </li>
                                ))}
                            </ul>
                        </CardContent>
                    </Card>
                )}
            </div>

            {ending && (
                <ReasonDialog
                    url={end.url(order.id)}
                    title={
                        partlyReceived
                            ? `Tutup ${order.number}?`
                            : `Batalkan ${order.number}?`
                    }
                    description={
                        partlyReceived
                            ? 'Sisa barang yang belum datang tidak ditunggu lagi. Barang yang sudah diterima tetap di stok.'
                            : 'Belum ada barang yang diterima. PO tetap tercatat dengan status dibatalkan.'
                    }
                    confirmLabel={partlyReceived ? 'Tutup PO' : 'Batalkan PO'}
                    placeholder="mis. supplier kehabisan stok"
                    onClose={() => setEnding(false)}
                />
            )}
        </>
    );
}

function Info({ label, children }: { label: string; children: ReactNode }) {
    return (
        <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase">
                {label}
            </p>
            <div>{children}</div>
        </div>
    );
}

function LinesTable({ lines }: { lines: Line[] }) {
    return (
        <Card className="gap-0 overflow-x-auto py-0">
            <table className="w-full min-w-[36rem] text-sm">
                <thead className="border-b-2 border-foreground bg-muted text-left">
                    <tr>
                        <th className="px-4 py-2.5 font-semibold">Barang</th>
                        <th className="px-4 py-2.5 text-right font-semibold">
                            Dipesan
                        </th>
                        <th className="px-4 py-2.5 text-right font-semibold">
                            Diterima
                        </th>
                        <th className="px-4 py-2.5 text-right font-semibold">
                            Harga
                        </th>
                    </tr>
                </thead>
                <tbody className="divide-y-2 divide-foreground/10">
                    {lines.map((line) => (
                        <tr key={line.id}>
                            <td className="px-4 py-2.5">{line.name}</td>
                            <td className="num px-4 py-2.5 text-right whitespace-nowrap">
                                {formatQuantity(line.quantity)}{' '}
                                {line.unit_label}
                            </td>
                            <td className="num px-4 py-2.5 text-right whitespace-nowrap">
                                {formatQuantity(line.received_quantity)}{' '}
                                {line.unit_label}
                            </td>
                            <td className="num px-4 py-2.5 text-right whitespace-nowrap">
                                {formatRupiah(line.total_cost)}
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </Card>
    );
}

function ReceiveForm({ order }: { order: Order }) {
    const pending = order.lines.filter((line) => Number(line.remaining) > 0);
    const [quantities, setQuantities] = useState<Record<string, string>>(() =>
        Object.fromEntries(pending.map((line) => [line.id, line.remaining])),
    );
    const form = useForm({
        note: '',
        lines: [] as { purchase_order_line_id: string; quantity: string }[],
    });

    const receiving = Object.entries(quantities).filter(
        ([, value]) => value !== '' && Number(value) > 0,
    );

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.transform((data) => ({
            ...data,
            lines: receiving.map(([id, quantity]) => ({
                purchase_order_line_id: id,
                quantity,
            })),
        }));
        form.post(receive.url(order.id), { preserveScroll: true });
    };

    return (
        <form onSubmit={submit} className="grid gap-4">
            <Card className="gap-0 overflow-x-auto py-0">
                <table className="w-full min-w-[40rem] text-sm">
                    <thead className="border-b-2 border-foreground bg-muted text-left">
                        <tr>
                            <th className="px-4 py-2.5 font-semibold">
                                Barang
                            </th>
                            <th className="px-4 py-2.5 text-right font-semibold">
                                Dipesan
                            </th>
                            <th className="px-4 py-2.5 text-right font-semibold">
                                Sudah diterima
                            </th>
                            <th className="w-44 px-4 py-2.5 font-semibold">
                                Diterima sekarang
                            </th>
                        </tr>
                    </thead>
                    <tbody className="divide-y-2 divide-foreground/10">
                        {order.lines.map((line) => {
                            const done = Number(line.remaining) <= 0;

                            return (
                                <tr key={line.id}>
                                    <td className="px-4 py-2">
                                        <label htmlFor={`receive-${line.id}`}>
                                            {line.name}
                                        </label>
                                        <p className="num text-xs text-muted-foreground">
                                            {formatRupiah(line.total_cost)}
                                        </p>
                                    </td>
                                    <td className="num px-4 py-2 text-right whitespace-nowrap">
                                        {formatQuantity(line.quantity)}{' '}
                                        {line.unit_label}
                                    </td>
                                    <td className="num px-4 py-2 text-right whitespace-nowrap">
                                        {formatQuantity(line.received_quantity)}
                                    </td>
                                    <td className="px-4 py-2">
                                        {done ? (
                                            <span className="text-muted-foreground">
                                                Lengkap
                                            </span>
                                        ) : (
                                            <QuantityInput
                                                id={`receive-${line.id}`}
                                                value={line.remaining}
                                                onValueChange={(next) =>
                                                    setQuantities(
                                                        (current) => ({
                                                            ...current,
                                                            [line.id]: next,
                                                        }),
                                                    )
                                                }
                                                placeholder={line.unit_label}
                                            />
                                        )}
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </Card>
            <Field
                label="Catatan penerimaan (opsional)"
                htmlFor="receive-note"
                error={form.errors.note}
            >
                <Input
                    id="receive-note"
                    value={form.data.note}
                    onChange={(event) =>
                        form.setData('note', event.target.value)
                    }
                    maxLength={500}
                    placeholder="mis. nomor surat jalan"
                />
            </Field>
            {Object.keys(form.errors).some((key) => key !== 'note') && (
                <p className="text-sm text-destructive">
                    {firstError(form.errors)}
                </p>
            )}
            <div className="flex items-center justify-end gap-3">
                <p className="text-sm text-muted-foreground">
                    Isi jumlah yang benar-benar datang; kosongkan yang belum.
                </p>
                <Button disabled={receiving.length === 0 || form.processing}>
                    {form.processing ? <Spinner /> : <PackageCheck />}
                    Terima barang
                </Button>
            </div>
        </form>
    );
}

PurchaseOrderShow.layout = {
    breadcrumbs: [
        { title: 'Stok', href: inventory() },
        { title: 'Pembelian', href: index() },
    ],
};

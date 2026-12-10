import { Head, Link, router, useForm } from '@inertiajs/react';
import { Download, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { CheckRow } from '@/components/check-row';
import { Field } from '@/components/form-field';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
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
import { formatDateTime } from '@/lib/format';
import { formatNumber, formatRupiah } from '@/lib/money';
import { cn } from '@/lib/utils';
import {
    erase,
    exportMethod as exportData,
    index,
    points as adjustPoints,
    update,
} from '@/routes/customers';
import { show as showOrder } from '@/routes/orders';

type Customer = {
    id: string;
    name: string | null;
    phone: string | null;
    email: string | null;
    points: number;
    marketing_consent: boolean;
    consented_at: string | null;
    anonymized_at: string | null;
    created_at: string | null;
};

type Entry = {
    id: string;
    type: string;
    points: number;
    balance_after: number;
    note: string | null;
    order_id: string | null;
    created_at: string;
};

type OrderRow = {
    id: string;
    number: string;
    completed_at: string | null;
    grand_total: number;
    status: string;
    payment_status: string;
    points_earned: number;
    points_redeemed: number;
};

export default function CustomerShow({
    customer,
    entries,
    orders,
    timezone,
}: {
    customer: Customer;
    entries: Entry[];
    orders: OrderRow[];
    timezone: string;
}) {
    const erased = customer.anonymized_at !== null;

    return (
        <>
            <Head title={customer.name ?? 'Pelanggan dihapus'} />
            <div className="grid gap-6 p-4 md:p-6">
                <PageHeader
                    title={customer.name ?? 'Pelanggan dihapus'}
                    description={
                        erased
                            ? `Data pribadi dihapus ${formatDateTime(customer.anonymized_at ?? '', timezone)}. Riwayat transaksi tetap tersimpan tanpa identitas.`
                            : `Setuju datanya disimpan ${customer.consented_at ? formatDateTime(customer.consented_at, timezone) : '—'}.`
                    }
                >
                    {!erased && (
                        <Button asChild variant="outline">
                            <a href={exportData.url(customer.id)}>
                                <Download />
                                Unduh data
                            </a>
                        </Button>
                    )}
                </PageHeader>

                <div className="grid gap-6 lg:grid-cols-2">
                    <div className="rounded-md border-2 border-foreground bg-lilac p-4 text-ink shadow-[4px_4px_0_0_var(--foreground)]">
                        <p className="text-sm font-semibold">Saldo poin</p>
                        <p
                            data-test="points-balance"
                            className="num font-display text-3xl font-bold"
                        >
                            {formatNumber(customer.points)}
                        </p>
                    </div>
                    {!erased && <AdjustCard customer={customer} />}
                </div>

                {!erased && <ProfileCard customer={customer} />}

                <Card>
                    <CardHeader>
                        <CardTitle>Riwayat poin</CardTitle>
                    </CardHeader>
                    <CardContent>
                        {entries.length === 0 ? (
                            <p className="text-sm text-muted-foreground">
                                Belum ada.
                            </p>
                        ) : (
                            <ul className="grid gap-1.5 text-sm">
                                {entries.map((entry) => (
                                    <li
                                        key={entry.id}
                                        className="flex flex-wrap items-baseline justify-between gap-2 border-b border-foreground/20 pb-1.5"
                                    >
                                        <span>
                                            <span className="font-semibold">
                                                {entry.type}
                                            </span>
                                            {entry.note && ` · ${entry.note}`}
                                            <span className="block text-xs text-muted-foreground">
                                                {formatDateTime(
                                                    entry.created_at,
                                                    timezone,
                                                )}
                                            </span>
                                        </span>
                                        <span className="num">
                                            <span
                                                className={cn(
                                                    'font-semibold',
                                                    entry.points < 0 &&
                                                        'text-destructive',
                                                )}
                                            >
                                                {entry.points > 0 ? '+' : ''}
                                                {formatNumber(entry.points)}
                                            </span>{' '}
                                            →{' '}
                                            {formatNumber(entry.balance_after)}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Transaksi</CardTitle>
                        <CardDescription>20 terakhir.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        {orders.length === 0 ? (
                            <p className="text-sm text-muted-foreground">
                                Belum ada.
                            </p>
                        ) : (
                            <ul className="grid gap-1.5 text-sm">
                                {orders.map((order) => (
                                    <li
                                        key={order.id}
                                        className="flex flex-wrap items-baseline justify-between gap-2 border-b border-foreground/20 pb-1.5"
                                    >
                                        <span>
                                            <Link
                                                href={showOrder.url(order.id)}
                                                className="num font-semibold underline-offset-4 hover:underline"
                                            >
                                                {order.number}
                                            </Link>
                                            <span className="block text-xs text-muted-foreground">
                                                {order.completed_at
                                                    ? formatDateTime(
                                                          order.completed_at,
                                                          timezone,
                                                      )
                                                    : 'Belum dibayar'}
                                                {order.status === 'voided' &&
                                                    ' · dibatalkan'}
                                                {order.payment_status ===
                                                    'refunded' &&
                                                    order.status !== 'voided' &&
                                                    ' · refund'}
                                            </span>
                                        </span>
                                        <span className="num text-right">
                                            {formatRupiah(order.grand_total)}
                                            <span className="block text-xs text-muted-foreground">
                                                {order.points_earned > 0 &&
                                                    `+${formatNumber(order.points_earned)} poin`}
                                                {order.points_redeemed > 0 &&
                                                    ` −${formatNumber(order.points_redeemed)} poin`}
                                            </span>
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </CardContent>
                </Card>

                {!erased && <EraseCard customer={customer} />}
            </div>
        </>
    );
}

function ProfileCard({ customer }: { customer: Customer }) {
    const form = useForm({
        name: customer.name ?? '',
        phone: customer.phone ?? '',
        email: customer.email ?? '',
        marketing_consent: customer.marketing_consent,
    });

    return (
        <Card>
            <CardHeader>
                <CardTitle>Data pelanggan</CardTitle>
                <CardDescription>
                    Perbaiki jika pelanggan meminta.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <form
                    onSubmit={(event) => {
                        event.preventDefault();
                        form.patch(update.url(customer.id), {
                            preserveScroll: true,
                        });
                    }}
                    className="grid gap-4 md:grid-cols-3"
                >
                    <Field label="Nama" htmlFor="name" error={form.errors.name}>
                        <Input
                            id="name"
                            value={form.data.name}
                            maxLength={80}
                            onChange={(event) =>
                                form.setData('name', event.target.value)
                            }
                        />
                    </Field>
                    <Field
                        label="Nomor HP"
                        htmlFor="phone"
                        error={form.errors.phone}
                    >
                        <Input
                            id="phone"
                            type="tel"
                            value={form.data.phone}
                            maxLength={24}
                            onChange={(event) =>
                                form.setData('phone', event.target.value)
                            }
                        />
                    </Field>
                    <Field
                        label="Email"
                        htmlFor="email"
                        error={form.errors.email}
                    >
                        <Input
                            id="email"
                            type="email"
                            value={form.data.email}
                            maxLength={120}
                            onChange={(event) =>
                                form.setData('email', event.target.value)
                            }
                        />
                    </Field>
                    <CheckRow
                        checked={form.data.marketing_consent}
                        onChange={(value) =>
                            form.setData('marketing_consent', value)
                        }
                        label="Boleh dihubungi untuk promo"
                        className="md:col-span-3"
                    />
                    <div className="md:col-span-3">
                        <Button disabled={form.processing || !form.isDirty}>
                            {form.processing && <Spinner />}
                            Simpan
                        </Button>
                    </div>
                </form>
            </CardContent>
        </Card>
    );
}

function AdjustCard({ customer }: { customer: Customer }) {
    const form = useForm({ points: '', note: '' });

    return (
        <Card>
            <CardHeader>
                <CardTitle>Sesuaikan poin</CardTitle>
                <CardDescription>
                    Minus untuk mengurangi. Tercatat di riwayat dan log
                    aktivitas.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <form
                    onSubmit={(event) => {
                        event.preventDefault();
                        form.post(adjustPoints.url(customer.id), {
                            preserveScroll: true,
                            onSuccess: () => form.reset(),
                        });
                    }}
                    className="grid gap-3 sm:grid-cols-[8rem_1fr_auto] sm:items-end"
                >
                    <Field
                        label="Poin"
                        htmlFor="adjust-points"
                        error={form.errors.points}
                    >
                        <Input
                            id="adjust-points"
                            type="number"
                            inputMode="numeric"
                            value={form.data.points}
                            onChange={(event) =>
                                form.setData('points', event.target.value)
                            }
                            className="num"
                        />
                    </Field>
                    <Field
                        label="Alasan"
                        htmlFor="adjust-note"
                        error={form.errors.note}
                    >
                        <Input
                            id="adjust-note"
                            value={form.data.note}
                            maxLength={200}
                            onChange={(event) =>
                                form.setData('note', event.target.value)
                            }
                        />
                    </Field>
                    <Button
                        disabled={
                            form.processing ||
                            form.data.points === '' ||
                            form.data.note.trim().length < 3
                        }
                    >
                        Simpan
                    </Button>
                </form>
            </CardContent>
        </Card>
    );
}

function EraseCard({ customer }: { customer: Customer }) {
    const [open, setOpen] = useState(false);
    const [confirm, setConfirm] = useState('');
    const [processing, setProcessing] = useState(false);
    const [error, setError] = useState<string>();

    return (
        <Card>
            <CardHeader>
                <CardTitle>Hapus data pribadi</CardTitle>
                <CardDescription>
                    Atas permintaan pelanggan. Nama, nomor HP, dan email dihapus
                    permanen dan sisa poin hangus. Transaksi tetap tercatat
                    tanpa identitas.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <Button variant="destructive" onClick={() => setOpen(true)}>
                    <Trash2 />
                    Hapus data pelanggan
                </Button>
            </CardContent>
            <Dialog
                open={open}
                onOpenChange={(value) => !processing && setOpen(value)}
            >
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Hapus data {customer.name}?</DialogTitle>
                        <DialogDescription>
                            Tidak bisa dibatalkan.{' '}
                            {customer.points > 0 &&
                                `${formatNumber(customer.points)} poin akan hangus. `}
                            Ketik HAPUS untuk melanjutkan.
                        </DialogDescription>
                    </DialogHeader>
                    <Input
                        value={confirm}
                        aria-label="Konfirmasi"
                        onChange={(event) => setConfirm(event.target.value)}
                    />
                    {error && (
                        <p role="alert" className="text-sm text-destructive">
                            {error}
                        </p>
                    )}
                    <DialogFooter>
                        <Button
                            variant="outline"
                            onClick={() => setOpen(false)}
                            disabled={processing}
                        >
                            Batal
                        </Button>
                        <Button
                            variant="destructive"
                            disabled={processing || confirm !== 'HAPUS'}
                            onClick={() =>
                                router.post(
                                    erase.url(customer.id),
                                    { confirm },
                                    {
                                        onStart: () => setProcessing(true),
                                        onFinish: () => setProcessing(false),
                                        onError: (errors) =>
                                            setError(Object.values(errors)[0]),
                                    },
                                )
                            }
                        >
                            {processing && <Spinner />}
                            Hapus permanen
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </Card>
    );
}

CustomerShow.layout = {
    breadcrumbs: [{ title: 'Pelanggan', href: index() }],
};

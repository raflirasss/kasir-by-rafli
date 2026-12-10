import { Head, Link, useForm, usePage } from '@inertiajs/react';
import {
    ArrowDownToLine,
    ArrowUpFromLine,
    Lock,
    ShoppingCart,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Field } from '@/components/form-field';
import { MoneyInput } from '@/components/money-input';
import { PageHeader } from '@/components/page-header';
import { Badge } from '@/components/ui/badge';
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
import { Textarea } from '@/components/ui/textarea';
import { formatRupiah, formatSignedRupiah } from '@/lib/money';
import { list as queuedSales } from '@/lib/offline-queue';
import { pos } from '@/routes';
import { show as showOrder } from '@/routes/orders';
import { close, index } from '@/routes/shifts';
import { store as storeMovement } from '@/routes/shifts/movements';
import { Difference } from './index';

type Session = {
    id: string;
    branch: string;
    cashier: string;
    closed_by: string | null;
    opened_at: string;
    closed_at: string | null;
    is_open: boolean;
    opening_amount: number;
    expected_amount: number | null;
    counted_amount: number | null;
    closing_note: string | null;
    card_settlement_amount: number | null;
    opened_by_me: boolean;
    sales: number;
    voids: number;
    refunds: number;
    card_sales: number;
    cash_in: number;
    cash_out: number;
    orders: number;
    voided_orders: number;
};

type Movement = {
    id: string;
    type: 'sale' | 'void' | 'refund' | 'cash_in' | 'cash_out';
    amount: number;
    reason: string | null;
    order_id: string | null;
    order_number: string | null;
    user: string;
    at: string;
};

type Props = {
    session: Session;
    movements: Movement[];
    can: { operate: boolean; close: boolean };
};

const LABELS: Record<Movement['type'], string> = {
    sale: 'Penjualan',
    void: 'Pembatalan',
    refund: 'Refund',
    cash_in: 'Kas masuk',
    cash_out: 'Kas keluar',
};

function MovementDialog({
    session,
    type,
    onClose,
}: {
    session: Session;
    type: 'cash_in' | 'cash_out';
    onClose: () => void;
}) {
    const form = useForm({ type, amount: 0, reason: '' });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.post(storeMovement.url(session.id), {
            preserveScroll: true,
            onSuccess: onClose,
        });
    };

    return (
        <Dialog open onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="sm:max-w-md">
                <form onSubmit={submit} className="grid gap-5">
                    <DialogHeader>
                        <DialogTitle>{LABELS[type]}</DialogTitle>
                        <DialogDescription>
                            {type === 'cash_in'
                                ? 'Uang yang dimasukkan ke laci di luar penjualan, mis. tambahan uang kembalian.'
                                : 'Uang yang diambil dari laci, mis. bayar pemasok atau setor ke bank.'}
                        </DialogDescription>
                    </DialogHeader>
                    <Field
                        label="Jumlah"
                        htmlFor="movement-amount"
                        error={form.errors.amount}
                    >
                        <MoneyInput
                            id="movement-amount"
                            value={form.data.amount}
                            onValueChange={(value) =>
                                form.setData('amount', value)
                            }
                            autoFocus
                        />
                    </Field>
                    <Field
                        label="Alasan"
                        htmlFor="movement-reason"
                        error={form.errors.reason}
                    >
                        <Input
                            id="movement-reason"
                            value={form.data.reason}
                            onChange={(event) =>
                                form.setData('reason', event.target.value)
                            }
                            maxLength={200}
                            required
                        />
                    </Field>
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onClose}
                        >
                            Batal
                        </Button>
                        <Button
                            disabled={form.processing || form.data.amount <= 0}
                        >
                            {form.processing && <Spinner />}
                            Simpan
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

function CloseDialog({
    session,
    onClose,
}: {
    session: Session;
    onClose: () => void;
}) {
    const form = useForm({
        counted_amount: null as number | null,
        card_settlement_amount: null as number | null,
        note: '',
    });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.post(close.url(session.id), { onSuccess: onClose });
    };

    // Offline sales of this shift still on this device would arrive after
    // closing and become conflicts; warn before the drawer is counted.
    const userId = String(usePage().props.auth.user.id);
    const [unsynced, setUnsynced] = useState(0);

    useEffect(() => {
        queuedSales(userId)
            .then((sales) =>
                setUnsynced(
                    sales.filter(
                        (sale) =>
                            sale.shift_id === session.id && !sale.rejected,
                    ).length,
                ),
            )
            .catch(() => undefined);
    }, [userId, session.id]);

    return (
        <Dialog open onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="sm:max-w-md">
                <form onSubmit={submit} className="grid gap-5">
                    <DialogHeader>
                        <DialogTitle>
                            {session.opened_by_me
                                ? 'Tutup shift'
                                : `Tutup shift ${session.cashier}`}
                        </DialogTitle>
                        <DialogDescription>
                            {!session.opened_by_me &&
                                'Shift ini milik kasir lain; penutupan dicatat atas nama Anda. '}
                            Hitung semua uang di laci lalu masukkan jumlahnya.
                            Selisih dengan catatan sistem akan disimpan, tidak
                            dikoreksi. Setelah ditutup, transaksi shift ini
                            tidak bisa dibatalkan lagi.
                        </DialogDescription>
                    </DialogHeader>
                    {unsynced > 0 && (
                        <p
                            role="alert"
                            className="rounded-md border-2 border-foreground bg-coral px-3 py-2 text-sm font-medium text-ink"
                        >
                            {unsynced} transaksi offline di perangkat ini belum
                            tersinkron. Buka halaman kasir saat online agar
                            terkirim dulu; jika shift ditutup sekarang,
                            transaksi itu harus diputuskan manajer.
                        </p>
                    )}
                    <Field
                        label="Uang di laci"
                        htmlFor="counted-amount"
                        error={form.errors.counted_amount}
                    >
                        <MoneyInput
                            id="counted-amount"
                            value={form.data.counted_amount}
                            onValueChange={(value) =>
                                form.setData('counted_amount', value)
                            }
                            className="h-12 text-lg"
                            autoFocus
                        />
                    </Field>
                    <Field
                        label="Total kartu di settlement EDC (opsional)"
                        htmlFor="card-settlement"
                        error={form.errors.card_settlement_amount}
                        hint={`Menurut sistem: ${formatRupiah(session.card_sales)}`}
                    >
                        <MoneyInput
                            id="card-settlement"
                            value={form.data.card_settlement_amount}
                            onValueChange={(value) =>
                                form.setData('card_settlement_amount', value)
                            }
                        />
                    </Field>
                    <Field
                        label="Catatan (opsional)"
                        htmlFor="closing-note"
                        error={form.errors.note}
                    >
                        <Textarea
                            id="closing-note"
                            value={form.data.note}
                            onChange={(event) =>
                                form.setData('note', event.target.value)
                            }
                            maxLength={500}
                            rows={2}
                        />
                    </Field>
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onClose}
                        >
                            Batal
                        </Button>
                        <Button
                            variant="dark"
                            disabled={
                                form.processing ||
                                form.data.counted_amount === null
                            }
                        >
                            {form.processing ? <Spinner /> : <Lock />}
                            Tutup shift
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

function Stat({ label, value }: { label: string; value: string }) {
    return (
        <div className="rounded-md border-2 border-foreground bg-card px-3 py-2">
            <p className="text-xs font-semibold text-muted-foreground uppercase">
                {label}
            </p>
            <p className="num font-display text-lg font-bold">{value}</p>
        </div>
    );
}

export default function ShiftShow({ session, movements, can }: Props) {
    const [dialog, setDialog] = useState<
        'cash_in' | 'cash_out' | 'close' | null
    >(null);
    const difference =
        session.counted_amount !== null && session.expected_amount !== null
            ? session.counted_amount - session.expected_amount
            : null;

    return (
        <>
            <Head title="Shift" />
            <div className="grid gap-6 p-4 md:p-6">
                <PageHeader
                    title={`Shift ${session.cashier}`}
                    description={`${session.branch} · dibuka ${session.opened_at}${
                        session.closed_at
                            ? ` · ditutup ${session.closed_at}`
                            : ''
                    }`}
                >
                    {session.is_open ? (
                        <Badge>Terbuka</Badge>
                    ) : (
                        <Badge variant="dark">Ditutup</Badge>
                    )}
                </PageHeader>

                {can.operate && (
                    <div className="flex flex-wrap gap-2">
                        <Button asChild>
                            <Link href={pos()}>
                                <ShoppingCart />
                                Kembali ke kasir
                            </Link>
                        </Button>
                        <Button
                            variant="outline"
                            onClick={() => setDialog('cash_in')}
                        >
                            <ArrowDownToLine />
                            Kas masuk
                        </Button>
                        <Button
                            variant="outline"
                            onClick={() => setDialog('cash_out')}
                        >
                            <ArrowUpFromLine />
                            Kas keluar
                        </Button>
                        <Button
                            variant="dark"
                            onClick={() => setDialog('close')}
                        >
                            <Lock />
                            Tutup shift
                        </Button>
                    </div>
                )}
                {!can.operate && can.close && (
                    <div className="flex flex-wrap items-center gap-3 rounded-md border-2 border-foreground bg-card px-4 py-3 text-sm">
                        <p className="flex-1">
                            Shift {session.cashier} masih terbuka. Tutup jika
                            kasir sudah pulang: hitung laci lalu catat.
                        </p>
                        <Button
                            variant="dark"
                            onClick={() => setDialog('close')}
                        >
                            <Lock />
                            Tutup shift kasir
                        </Button>
                    </div>
                )}

                <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                    <Stat
                        label="Modal awal"
                        value={formatRupiah(session.opening_amount)}
                    />
                    <Stat
                        label={`Penjualan (${session.orders})`}
                        value={formatRupiah(session.sales)}
                    />
                    <Stat
                        label={`Pembatalan (${session.voided_orders})`}
                        value={formatSignedRupiah(session.voids)}
                    />
                    <Stat
                        label="Kas masuk / keluar"
                        value={`${formatRupiah(session.cash_in)} / ${formatSignedRupiah(session.cash_out)}`}
                    />
                    <Stat
                        label="Kartu (EDC)"
                        value={formatRupiah(session.card_sales)}
                    />
                    {session.refunds !== 0 && (
                        <Stat
                            label="Refund tunai"
                            value={formatSignedRupiah(session.refunds)}
                        />
                    )}
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>Rekonsiliasi kas</CardTitle>
                    </CardHeader>
                    <CardContent className="grid gap-2 text-sm">
                        <div className="flex justify-between">
                            <span>Seharusnya di laci</span>
                            <span className="num font-semibold">
                                {session.expected_amount === null
                                    ? 'Dihitung saat shift ditutup'
                                    : formatRupiah(session.expected_amount)}
                            </span>
                        </div>
                        <div className="flex justify-between">
                            <span>Dihitung kasir</span>
                            <span className="num font-semibold">
                                {session.counted_amount === null
                                    ? '—'
                                    : formatRupiah(session.counted_amount)}
                            </span>
                        </div>
                        {difference !== null && (
                            <div className="flex justify-between border-t-2 border-dashed border-foreground/40 pt-2">
                                <span className="font-semibold">Selisih</span>
                                <Difference value={difference} />
                            </div>
                        )}
                        {session.card_settlement_amount !== null && (
                            <div className="flex justify-between border-t-2 border-dashed border-foreground/40 pt-2">
                                <span>
                                    Kartu: sistem{' '}
                                    {formatRupiah(session.card_sales)} ·
                                    settlement EDC
                                </span>
                                <span className="num font-semibold">
                                    {formatRupiah(
                                        session.card_settlement_amount,
                                    )}
                                    {session.card_settlement_amount !==
                                        session.card_sales && ' (selisih)'}
                                </span>
                            </div>
                        )}
                        {session.closing_note && (
                            <p className="text-muted-foreground">
                                Catatan: {session.closing_note}
                            </p>
                        )}
                        {session.closed_by &&
                            session.closed_by !== session.cashier && (
                                <p className="text-muted-foreground">
                                    Ditutup oleh {session.closed_by}
                                </p>
                            )}
                    </CardContent>
                </Card>

                <Card className="gap-0 overflow-x-auto py-0">
                    <table className="w-full min-w-[36rem] text-sm">
                        <thead className="border-b-2 border-foreground bg-muted text-left">
                            <tr>
                                <th className="px-4 py-2.5 font-semibold">
                                    Jam
                                </th>
                                <th className="px-4 py-2.5 font-semibold">
                                    Jenis
                                </th>
                                <th className="px-4 py-2.5 font-semibold">
                                    Keterangan
                                </th>
                                <th className="px-4 py-2.5 text-right font-semibold">
                                    Jumlah
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y-2 divide-foreground/10">
                            {movements.length === 0 && (
                                <tr>
                                    <td
                                        colSpan={4}
                                        className="px-4 py-6 text-center text-muted-foreground"
                                    >
                                        Belum ada pergerakan kas.
                                    </td>
                                </tr>
                            )}
                            {movements.map((movement) => (
                                <tr key={movement.id}>
                                    <td className="num px-4 py-2.5">
                                        {movement.at}
                                    </td>
                                    <td className="px-4 py-2.5">
                                        {LABELS[movement.type]}
                                    </td>
                                    <td className="px-4 py-2.5">
                                        {movement.order_id ? (
                                            <Link
                                                href={showOrder(
                                                    movement.order_id,
                                                )}
                                                className="num underline decoration-2 underline-offset-4"
                                            >
                                                {movement.order_number}
                                            </Link>
                                        ) : null}
                                        {movement.reason && (
                                            <span className="text-muted-foreground">
                                                {movement.order_id ? ' · ' : ''}
                                                {movement.reason}
                                            </span>
                                        )}
                                    </td>
                                    <td className="num px-4 py-2.5 text-right font-semibold">
                                        {formatSignedRupiah(movement.amount)}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </Card>
            </div>

            {(dialog === 'cash_in' || dialog === 'cash_out') && (
                <MovementDialog
                    session={session}
                    type={dialog}
                    onClose={() => setDialog(null)}
                />
            )}
            {dialog === 'close' && (
                <CloseDialog
                    session={session}
                    onClose={() => setDialog(null)}
                />
            )}
        </>
    );
}

ShiftShow.layout = {
    breadcrumbs: [{ title: 'Shift', href: index() }],
};

import { Head, router, usePage } from '@inertiajs/react';
import { CircleAlert, CircleCheck, Download } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { NativeSelect } from '@/components/native-select';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { formatNumber, formatRupiah } from '@/lib/money';
import { cn } from '@/lib/utils';
import { exportMethod as exportReport, index } from '@/routes/reports';

type Summary = {
    orders: number;
    gross: number;
    discounts: number;
    service_charge: number;
    tax: number;
    adjustments: number;
    total: number;
    net_sales: number;
    average_order: number;
    refunds_count: number;
    refunds_amount: number;
    refunds_net: number;
    refunds_cost: number;
    net_revenue: number;
    cogs: number;
    gross_profit: number;
    margin_bp: number | null;
    unknown_cost_lines: number;
    voids_count: number;
    voids_amount: number;
    open_count: number;
    open_amount: number;
    payments_total: number;
    unreconciled: number;
};

type Day = {
    date: string;
    orders: number;
    total: number;
    net_sales: number;
    refunds_net: number;
    net_revenue: number;
    cogs: number;
    gross_profit: number;
};

type Group = {
    id: string;
    name: string;
    orders: number;
    total: number;
    net_sales: number;
};

type Props = {
    filters: { from: string; to: string; branch: string };
    branches: { id: string; name: string }[];
    summary: Summary;
    daily: Day[];
    payments: { method: 'cash' | 'card'; received: number; refunded: number }[];
    products: {
        product: string;
        variant: string | null;
        quantity: number;
        net_sales: number;
        cogs: number;
        gross_profit: number;
        unknown_cost: boolean;
    }[];
    by_branch: Group[];
    by_cashier: Group[];
};

const METHODS = { cash: 'Tunai', card: 'Kartu (EDC)' } as const;

function shortDate(date: string): string {
    return new Date(`${date}T00:00:00`).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
    });
}

/**
 * Sales and gross profit for a date range. Every figure is computed on the
 * server; the page only lays them out.
 */
export default function Reports({
    filters,
    branches,
    summary,
    daily,
    payments,
    products,
    by_branch,
    by_cashier,
}: Props) {
    const [form, setForm] = useState(filters);
    const errors = usePage().props.errors as Record<string, string>;

    const query = Object.fromEntries(
        Object.entries(filters).filter(([, value]) => value !== ''),
    );

    const submit = (event: FormEvent) => {
        event.preventDefault();
        router.get(
            index.url(),
            Object.fromEntries(
                Object.entries(form).filter(([, value]) => value !== ''),
            ),
            { preserveScroll: true },
        );
    };

    const margin =
        summary.margin_bp === null
            ? '—'
            : `${(summary.margin_bp / 100).toLocaleString('id-ID', { maximumFractionDigits: 1 })}%`;

    return (
        <>
            <Head title="Laporan" />
            <div className="grid gap-6 p-4 md:p-6">
                <PageHeader
                    title="Laporan penjualan"
                    description="Penjualan dihitung pada tanggal transaksi, refund pada tanggal refund. Pendapatan bersih tidak termasuk pajak."
                >
                    <Button asChild variant="outline">
                        <a
                            href={exportReport.url({
                                query: { ...query, type: 'daily' },
                            })}
                        >
                            <Download />
                            CSV harian
                        </a>
                    </Button>
                    <Button asChild variant="outline">
                        <a
                            href={exportReport.url({
                                query: { ...query, type: 'products' },
                            })}
                        >
                            <Download />
                            CSV produk
                        </a>
                    </Button>
                </PageHeader>

                <form
                    onSubmit={submit}
                    className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[auto_auto_minmax(0,16rem)_auto] lg:items-end"
                >
                    <label className="grid gap-1 text-sm font-medium">
                        Dari
                        <Input
                            type="date"
                            value={form.from}
                            max={form.to}
                            onChange={(event) =>
                                setForm({ ...form, from: event.target.value })
                            }
                        />
                    </label>
                    <label className="grid gap-1 text-sm font-medium">
                        Sampai
                        <Input
                            type="date"
                            value={form.to}
                            min={form.from}
                            onChange={(event) =>
                                setForm({ ...form, to: event.target.value })
                            }
                        />
                    </label>
                    {branches.length > 1 && (
                        <label className="grid gap-1 text-sm font-medium">
                            Cabang
                            <NativeSelect
                                value={form.branch}
                                onChange={(event) =>
                                    setForm({
                                        ...form,
                                        branch: event.target.value,
                                    })
                                }
                            >
                                <option value="">Semua cabang</option>
                                {branches.map((branch) => (
                                    <option key={branch.id} value={branch.id}>
                                        {branch.name}
                                    </option>
                                ))}
                            </NativeSelect>
                        </label>
                    )}
                    <Button type="submit">Tampilkan</Button>
                    {(errors.from || errors.to) && (
                        <p
                            role="alert"
                            className="text-sm font-medium text-destructive sm:col-span-full"
                        >
                            {errors.from ?? errors.to}
                        </p>
                    )}
                </form>

                <section
                    aria-label="Ringkasan"
                    className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
                >
                    <Tile
                        label="Penjualan (termasuk pajak)"
                        value={formatRupiah(summary.total)}
                        note={`${formatNumber(summary.orders)} transaksi · rata-rata ${formatRupiah(summary.average_order)}`}
                    />
                    <Tile
                        label="Pendapatan bersih"
                        value={formatRupiah(summary.net_revenue)}
                        note={`Tanpa pajak ${formatRupiah(summary.tax)}, setelah refund`}
                        tone="bg-sun"
                    />
                    <Tile
                        label="HPP"
                        value={formatRupiah(summary.cogs)}
                        note={
                            summary.unknown_cost_lines > 0
                                ? `${formatNumber(summary.unknown_cost_lines)} item tanpa HPP`
                                : 'Dari stok saat terjual'
                        }
                    />
                    <Tile
                        label="Laba kotor"
                        value={formatRupiah(summary.gross_profit)}
                        note={`Margin ${margin}`}
                        tone="bg-lilac"
                    />
                </section>

                <Reconciliation summary={summary} />

                <Card>
                    <CardHeader>
                        <CardTitle>Pendapatan bersih per hari</CardTitle>
                        <CardDescription>
                            Rupiah, tanpa pajak, setelah refund. Sentuh batang
                            untuk detail; angka lengkap ada di tabel di bawah.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <DailyChart days={daily} />
                    </CardContent>
                </Card>

                <div className="grid gap-6 xl:grid-cols-2">
                    <Card>
                        <CardHeader>
                            <CardTitle>Rincian penjualan</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <dl className="grid gap-1.5 text-sm">
                                <Line
                                    label="Penjualan kotor"
                                    value={summary.gross}
                                />
                                <Line
                                    label="Diskon"
                                    value={-summary.discounts}
                                />
                                <Line
                                    label="Biaya layanan"
                                    value={summary.service_charge}
                                />
                                {summary.adjustments !== 0 && (
                                    <Line
                                        label="Selisih harga offline diterima"
                                        value={summary.adjustments}
                                    />
                                )}
                                <Line
                                    label="Penjualan bersih (tanpa pajak)"
                                    value={summary.net_sales}
                                    strong
                                />
                                <Line
                                    label={`Refund (${formatNumber(summary.refunds_count)}), tanpa pajak`}
                                    value={-summary.refunds_net}
                                />
                                <Line
                                    label="Pendapatan bersih"
                                    value={summary.net_revenue}
                                    strong
                                />
                                <Line label="HPP" value={-summary.cogs} />
                                <Line
                                    label="Laba kotor"
                                    value={summary.gross_profit}
                                    strong
                                />
                                <Line
                                    label="Pajak dipungut"
                                    value={summary.tax}
                                />
                            </dl>
                            <p className="mt-3 text-xs text-muted-foreground">
                                Dibatalkan: {formatNumber(summary.voids_count)}{' '}
                                transaksi ({formatRupiah(summary.voids_amount)}
                                ), tidak dihitung. Tagihan belum dibayar saat
                                ini: {formatNumber(summary.open_count)} (
                                {formatRupiah(summary.open_amount)}), dihitung
                                saat dibayar.
                            </p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>Metode pembayaran</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <Table
                                head={['Metode', 'Diterima', 'Refund']}
                                rows={payments.map((row) => [
                                    METHODS[row.method],
                                    formatRupiah(row.received),
                                    formatRupiah(row.refunded),
                                ])}
                            />
                        </CardContent>
                    </Card>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>Produk terlaris</CardTitle>
                        <CardDescription>
                            Dari transaksi yang tidak di-refund. Penjualan
                            bersih setelah diskon, tanpa pajak dan biaya
                            layanan.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Table
                            head={[
                                'Produk',
                                'Terjual',
                                'Penjualan bersih',
                                'HPP',
                                'Laba kotor',
                            ]}
                            rows={products.map((row) => [
                                row.variant
                                    ? `${row.product} · ${row.variant}`
                                    : row.product,
                                formatNumber(row.quantity),
                                formatRupiah(row.net_sales),
                                row.unknown_cost
                                    ? `${formatRupiah(row.cogs)}*`
                                    : formatRupiah(row.cogs),
                                formatRupiah(row.gross_profit),
                            ])}
                            empty="Belum ada penjualan di periode ini."
                        />
                        {products.some((row) => row.unknown_cost) && (
                            <p className="mt-2 text-xs text-muted-foreground">
                                * Sebagian item tidak dilacak stoknya, jadi HPP
                                belum lengkap dan laba terlihat lebih besar.
                            </p>
                        )}
                    </CardContent>
                </Card>

                <div className="grid gap-6 xl:grid-cols-2">
                    <Card>
                        <CardHeader>
                            <CardTitle>Per cabang</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <Table
                                head={['Cabang', 'Transaksi', 'Penjualan']}
                                rows={by_branch.map((row) => [
                                    row.name,
                                    formatNumber(row.orders),
                                    formatRupiah(row.total),
                                ])}
                                empty="Belum ada penjualan."
                            />
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader>
                            <CardTitle>Per kasir</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <Table
                                head={['Kasir', 'Transaksi', 'Penjualan']}
                                rows={by_cashier.map((row) => [
                                    row.name,
                                    formatNumber(row.orders),
                                    formatRupiah(row.total),
                                ])}
                                empty="Belum ada penjualan."
                            />
                        </CardContent>
                    </Card>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>Per hari</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <Table
                            head={[
                                'Tanggal',
                                'Transaksi',
                                'Penjualan',
                                'Refund',
                                'Pendapatan bersih',
                                'HPP',
                                'Laba kotor',
                            ]}
                            rows={daily
                                .filter(
                                    (day) =>
                                        day.orders > 0 || day.refunds_net > 0,
                                )
                                .map((day) => [
                                    shortDate(day.date),
                                    formatNumber(day.orders),
                                    formatRupiah(day.total),
                                    formatRupiah(day.refunds_net),
                                    formatRupiah(day.net_revenue),
                                    formatRupiah(day.cogs),
                                    formatRupiah(day.gross_profit),
                                ])}
                            empty="Belum ada penjualan di periode ini."
                        />
                    </CardContent>
                </Card>
            </div>
        </>
    );
}

function Tile({
    label,
    value,
    note,
    tone = 'bg-card',
}: {
    label: string;
    value: string;
    note: string;
    tone?: string;
}) {
    return (
        <div
            className={cn(
                'rounded-md border-2 border-foreground p-4 text-ink shadow-[4px_4px_0_0_var(--foreground)]',
                tone,
                tone === 'bg-card' && 'text-foreground',
            )}
        >
            <p className="text-sm font-semibold">{label}</p>
            <p className="num font-display text-2xl font-bold">{value}</p>
            <p className="text-xs">{note}</p>
        </div>
    );
}

function Reconciliation({ summary }: { summary: Summary }) {
    const ok = summary.unreconciled === 0;

    return (
        <p
            data-test="reconciliation"
            className={cn(
                'flex items-start gap-2 rounded-md border-2 border-foreground px-3 py-2 text-sm text-ink',
                ok ? 'bg-card text-foreground' : 'bg-coral',
            )}
        >
            {ok ? (
                <CircleCheck className="mt-0.5 size-4 shrink-0" />
            ) : (
                <CircleAlert className="mt-0.5 size-4 shrink-0" />
            )}
            {ok
                ? `Cocok: pembayaran yang diterima (${formatRupiah(summary.payments_total)}) sama dengan total penjualan.`
                : `Tidak cocok: pembayaran ${formatRupiah(summary.payments_total)}, penjualan ${formatRupiah(summary.total)}, selisih ${formatRupiah(summary.unreconciled)}. Periksa transaksi di periode ini.`}
        </p>
    );
}

function Line({
    label,
    value,
    strong = false,
}: {
    label: string;
    value: number;
    strong?: boolean;
}) {
    return (
        <div
            className={cn(
                'flex justify-between gap-3',
                strong && 'border-t-2 border-foreground pt-1.5 font-bold',
            )}
        >
            <dt>{label}</dt>
            <dd className="num">{formatRupiah(value || 0)}</dd>
        </div>
    );
}

function Table({
    head,
    rows,
    empty = 'Tidak ada data.',
}: {
    head: string[];
    rows: (string | number)[][];
    empty?: string;
}) {
    if (rows.length === 0) {
        return <p className="text-sm text-muted-foreground">{empty}</p>;
    }

    return (
        <div className="overflow-x-auto">
            <table className="w-full text-sm">
                <thead>
                    <tr className="border-b-2 border-foreground text-left">
                        {head.map((cell, i) => (
                            <th
                                key={cell}
                                scope="col"
                                className={cn(
                                    'px-2 py-1.5 font-semibold whitespace-nowrap',
                                    i > 0 && 'text-right',
                                )}
                            >
                                {cell}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {rows.map((row, r) => (
                        <tr key={r} className="border-b border-foreground/20">
                            {row.map((cell, i) => (
                                <td
                                    key={i}
                                    className={cn(
                                        'px-2 py-1.5',
                                        i > 0 &&
                                            'num text-right whitespace-nowrap',
                                    )}
                                >
                                    {cell}
                                </td>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

/**
 * One series (net revenue per day), one hue, bars from a zero baseline so a
 * day with more refunds than sales goes below it. Hover or focus a bar for
 * its numbers.
 */
function DailyChart({ days }: { days: Day[] }) {
    const [active, setActive] = useState<number | null>(null);
    const max = Math.max(1, ...days.map((day) => day.net_revenue));
    const min = Math.min(0, ...days.map((day) => day.net_revenue));
    const span = max - min;
    const zero = (max / span) * 100;
    const shown = active === null ? null : days[active];
    const labelEvery = Math.ceil(days.length / 8);

    if (days.every((day) => day.net_revenue === 0)) {
        return (
            <p className="text-sm text-muted-foreground">
                Belum ada pendapatan di periode ini.
            </p>
        );
    }

    return (
        <figure className="grid gap-2">
            <p className="num h-5 text-sm" aria-live="polite">
                {shown
                    ? `${shortDate(shown.date)}: ${formatRupiah(shown.net_revenue)} · ${formatNumber(shown.orders)} transaksi · laba kotor ${formatRupiah(shown.gross_profit)}`
                    : `Tertinggi ${formatRupiah(max)}`}
            </p>
            <div
                className="relative flex h-48 items-stretch gap-0.5"
                onMouseLeave={() => setActive(null)}
            >
                <div
                    className="pointer-events-none absolute inset-x-0 border-t border-foreground/40"
                    style={{ top: `${zero}%` }}
                />
                {days.map((day, i) => {
                    const height = (Math.abs(day.net_revenue) / span) * 100;
                    const negative = day.net_revenue < 0;

                    return (
                        <button
                            key={day.date}
                            type="button"
                            className="group relative flex-1 focus-visible:outline-2"
                            aria-label={`${shortDate(day.date)}: ${formatRupiah(day.net_revenue)}`}
                            onMouseEnter={() => setActive(i)}
                            onFocus={() => setActive(i)}
                            onBlur={() => setActive(null)}
                        >
                            <span
                                className={cn(
                                    'absolute inset-x-0 mx-auto max-w-6 bg-[#7c6bff] group-hover:bg-foreground',
                                    negative ? 'rounded-b' : 'rounded-t',
                                    active === i && 'bg-foreground',
                                )}
                                style={
                                    negative
                                        ? {
                                              top: `${zero}%`,
                                              height: `${height}%`,
                                          }
                                        : {
                                              bottom: `${100 - zero}%`,
                                              height: `${height}%`,
                                          }
                                }
                            />
                        </button>
                    );
                })}
            </div>
            <div className="flex gap-0.5 text-[10px] text-muted-foreground">
                {days.map((day, i) => (
                    <span key={day.date} className="flex-1 text-center">
                        {i % labelEvery === 0 ? shortDate(day.date) : ''}
                    </span>
                ))}
            </div>
        </figure>
    );
}

Reports.layout = {
    breadcrumbs: [{ title: 'Laporan', href: index() }],
};

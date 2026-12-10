import { Head, Link, router } from '@inertiajs/react';
import { ReceiptText, Search } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { EmptyState } from '@/components/empty-state';
import { NativeSelect } from '@/components/native-select';
import { PageHeader } from '@/components/page-header';
import { Pager } from '@/components/pager';
import type { Paginated } from '@/components/pager';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { formatRupiah } from '@/lib/money';
import { index, show } from '@/routes/orders';

type Order = {
    id: string;
    number: string;
    branch: string;
    cashier: string;
    completed_at: string;
    status: 'open' | 'completed' | 'voided';
    payment_status: string;
    offline: boolean;
    items_count: number;
    grand_total: number;
};

type Filters = { date: string; status: string; branch: string; search: string };

type Props = {
    orders: Paginated<Order>;
    filters: Filters;
    summary: { orders: number; revenue: number };
    branches: { id: string; name: string }[];
};

export function StatusBadge({
    status,
    paymentStatus,
}: {
    status: string;
    paymentStatus?: string;
}) {
    if (status === 'voided') {
        return <Badge variant="destructive">Dibatalkan</Badge>;
    }

    if (status === 'open') {
        return <Badge className="bg-sun text-ink">Belum dibayar</Badge>;
    }

    return paymentStatus === 'refunded' ? (
        <Badge variant="destructive">Refund</Badge>
    ) : (
        <Badge variant="secondary">Selesai</Badge>
    );
}

export default function OrdersIndex({
    orders,
    filters,
    summary,
    branches,
}: Props) {
    const [form, setForm] = useState<Filters>(filters);

    const apply = (next: Filters) => {
        setForm(next);
        router.get(
            index.url(),
            Object.fromEntries(
                Object.entries(next).filter(([, value]) => value !== ''),
            ),
            { preserveState: true, preserveScroll: true, replace: true },
        );
    };

    const submit = (event: FormEvent) => {
        event.preventDefault();
        apply(form);
    };

    const filtered = Object.values(filters).some((value) => value !== '');

    return (
        <>
            <Head title="Transaksi" />
            <div className="grid gap-6 p-4 md:p-6">
                <PageHeader
                    title="Transaksi"
                    description="Riwayat penjualan di cabang yang dapat Anda akses."
                />

                <form
                    onSubmit={submit}
                    className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_auto_auto_auto_auto]"
                >
                    <div className="relative">
                        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
                        <Input
                            value={form.search}
                            onChange={(event) =>
                                setForm({ ...form, search: event.target.value })
                            }
                            placeholder="Nomor transaksi"
                            className="pl-9"
                            aria-label="Cari nomor transaksi"
                        />
                    </div>
                    <Input
                        type="date"
                        value={form.date}
                        onChange={(event) =>
                            apply({ ...form, date: event.target.value })
                        }
                        aria-label="Tanggal"
                    />
                    <NativeSelect
                        value={form.status}
                        onChange={(event) =>
                            apply({ ...form, status: event.target.value })
                        }
                        aria-label="Status"
                    >
                        <option value="">Semua status</option>
                        <option value="open">Belum dibayar</option>
                        <option value="completed">Selesai</option>
                        <option value="voided">Dibatalkan</option>
                        <option value="refunded">Refund</option>
                    </NativeSelect>
                    {branches.length > 1 ? (
                        <NativeSelect
                            value={form.branch}
                            onChange={(event) =>
                                apply({ ...form, branch: event.target.value })
                            }
                            aria-label="Cabang"
                        >
                            <option value="">Semua cabang</option>
                            {branches.map((branch) => (
                                <option key={branch.id} value={branch.id}>
                                    {branch.name}
                                </option>
                            ))}
                        </NativeSelect>
                    ) : (
                        <span className="hidden lg:block" />
                    )}
                    <Button type="submit" variant="outline">
                        Cari
                    </Button>
                </form>

                <div className="grid grid-cols-2 gap-3 sm:max-w-md">
                    <div className="rounded-md border-2 border-foreground bg-sun px-4 py-3 text-ink">
                        <p className="text-xs font-semibold uppercase">
                            Penjualan
                        </p>
                        <p className="num font-display text-xl font-bold">
                            {formatRupiah(summary.revenue)}
                        </p>
                    </div>
                    <div className="rounded-md border-2 border-foreground bg-card px-4 py-3">
                        <p className="text-xs font-semibold text-muted-foreground uppercase">
                            Transaksi selesai
                        </p>
                        <p className="num font-display text-xl font-bold">
                            {summary.orders}
                        </p>
                    </div>
                </div>

                {orders.data.length === 0 ? (
                    <EmptyState
                        icon={ReceiptText}
                        title={
                            filtered
                                ? 'Tidak ada transaksi yang cocok'
                                : 'Belum ada transaksi'
                        }
                        description={
                            filtered
                                ? 'Ubah filter pencarian.'
                                : 'Transaksi muncul di sini setelah dibayar di kasir.'
                        }
                    />
                ) : (
                    <Card className="gap-0 overflow-x-auto py-0">
                        <table className="w-full min-w-[44rem] text-sm">
                            <thead className="border-b-2 border-foreground bg-muted text-left">
                                <tr>
                                    <th className="px-4 py-2.5 font-semibold">
                                        Nomor
                                    </th>
                                    <th className="px-4 py-2.5 font-semibold">
                                        Waktu
                                    </th>
                                    <th className="px-4 py-2.5 font-semibold">
                                        Kasir
                                    </th>
                                    <th className="px-4 py-2.5 font-semibold">
                                        Cabang
                                    </th>
                                    <th className="px-4 py-2.5 font-semibold">
                                        Status
                                    </th>
                                    <th className="px-4 py-2.5 text-right font-semibold">
                                        Total
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y-2 divide-foreground/10">
                                {orders.data.map((order) => (
                                    <tr
                                        key={order.id}
                                        className="hover:bg-muted/60"
                                    >
                                        <td className="px-4 py-2.5">
                                            <Link
                                                href={show(order.id)}
                                                className="num font-semibold whitespace-nowrap underline decoration-2 underline-offset-4"
                                            >
                                                {order.number}
                                            </Link>
                                        </td>
                                        <td className="num px-4 py-2.5">
                                            {order.completed_at}
                                        </td>
                                        <td className="px-4 py-2.5">
                                            {order.cashier}
                                        </td>
                                        <td className="px-4 py-2.5">
                                            {order.branch}
                                        </td>
                                        <td className="px-4 py-2.5">
                                            <StatusBadge
                                                status={order.status}
                                                paymentStatus={
                                                    order.payment_status
                                                }
                                            />
                                            {order.offline && (
                                                <Badge
                                                    variant="outline"
                                                    className="ml-1"
                                                >
                                                    Offline
                                                </Badge>
                                            )}
                                        </td>
                                        <td
                                            className={`num px-4 py-2.5 text-right font-semibold whitespace-nowrap ${
                                                order.status === 'voided' ||
                                                order.payment_status ===
                                                    'refunded'
                                                    ? 'text-muted-foreground line-through'
                                                    : ''
                                            }`}
                                        >
                                            {formatRupiah(order.grand_total)}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </Card>
                )}

                <Pager page={orders} />
            </div>
        </>
    );
}

OrdersIndex.layout = {
    breadcrumbs: [{ title: 'Transaksi', href: index() }],
};

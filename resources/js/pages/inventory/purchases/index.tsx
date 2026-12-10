import { Head, Link, router } from '@inertiajs/react';
import { Plus, ShoppingBasket, Truck } from 'lucide-react';
import { EmptyState } from '@/components/empty-state';
import { DocumentStatus } from '@/components/inventory/status-badge';
import { NativeSelect } from '@/components/native-select';
import { PageHeader } from '@/components/page-header';
import { Pager } from '@/components/pager';
import type { Paginated } from '@/components/pager';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { formatRupiah } from '@/lib/money';
import { index as inventory } from '@/routes/inventory';
import { create, index, show } from '@/routes/inventory/purchases';
import { index as suppliers } from '@/routes/inventory/suppliers';

type Order = {
    id: string;
    number: string;
    supplier: string;
    status: string;
    status_label: string;
    total: number;
    lines: number;
    ordered_at: string;
};

type Props = {
    branch: { id: string; name: string } | null;
    orders: Paginated<Order>;
    filters: { status: string };
    statuses: Record<string, string>;
};

export default function Purchases({
    branch,
    orders,
    filters,
    statuses,
}: Props) {
    return (
        <>
            <Head title="Pembelian" />
            <div className="grid gap-6 p-4 md:p-6">
                <PageHeader
                    title={branch ? `Pembelian · ${branch.name}` : 'Pembelian'}
                    description="Purchase order ke supplier. Stok baru bertambah saat barang diterima, dengan harga belinya, sehingga harga rata-rata ikut terhitung."
                >
                    <Button asChild variant="outline" size="sm">
                        <Link href={suppliers()}>
                            <Truck />
                            Supplier
                        </Link>
                    </Button>
                    <Button asChild size="sm">
                        <Link href={create()}>
                            <Plus />
                            Buat PO
                        </Link>
                    </Button>
                </PageHeader>

                <div className="w-full sm:w-60">
                    <NativeSelect
                        aria-label="Status"
                        value={filters.status}
                        onChange={(event) =>
                            router.get(
                                index.url({
                                    query: { status: event.target.value },
                                }),
                                {},
                                { preserveState: true },
                            )
                        }
                    >
                        <option value="open">Belum selesai</option>
                        <option value="all">Semua status</option>
                        {Object.entries(statuses).map(([key, label]) => (
                            <option key={key} value={key}>
                                {label}
                            </option>
                        ))}
                    </NativeSelect>
                </div>

                {orders.data.length === 0 ? (
                    <EmptyState
                        icon={ShoppingBasket}
                        title="Tidak ada purchase order"
                        description={
                            filters.status === 'open'
                                ? 'Semua purchase order sudah selesai.'
                                : undefined
                        }
                    />
                ) : (
                    <Card className="gap-0 overflow-x-auto py-0">
                        <table className="w-full min-w-[40rem] text-sm">
                            <thead className="border-b-2 border-foreground bg-muted text-left">
                                <tr>
                                    <th className="px-4 py-2.5 font-semibold">
                                        Nomor
                                    </th>
                                    <th className="px-4 py-2.5 font-semibold">
                                        Supplier
                                    </th>
                                    <th className="px-4 py-2.5 font-semibold">
                                        Tanggal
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
                                                className="num font-semibold underline-offset-4 hover:underline"
                                            >
                                                {order.number}
                                            </Link>
                                            <p className="text-xs text-muted-foreground">
                                                {order.lines} barang
                                            </p>
                                        </td>
                                        <td className="px-4 py-2.5">
                                            {order.supplier}
                                        </td>
                                        <td className="num px-4 py-2.5 whitespace-nowrap">
                                            {order.ordered_at}
                                        </td>
                                        <td className="px-4 py-2.5">
                                            <DocumentStatus
                                                status={order.status}
                                                label={order.status_label}
                                            />
                                        </td>
                                        <td className="num px-4 py-2.5 text-right font-semibold whitespace-nowrap">
                                            {formatRupiah(order.total)}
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

Purchases.layout = {
    breadcrumbs: [
        { title: 'Stok', href: inventory() },
        { title: 'Pembelian', href: index() },
    ],
};

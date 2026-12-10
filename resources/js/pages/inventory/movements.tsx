import { Head, Link, router } from '@inertiajs/react';
import { History } from 'lucide-react';
import { EmptyState } from '@/components/empty-state';
import { NativeSelect } from '@/components/native-select';
import { PageHeader } from '@/components/page-header';
import { Pager } from '@/components/pager';
import type { Paginated } from '@/components/pager';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { formatRupiah } from '@/lib/money';
import { formatQuantity } from '@/lib/quantity';
import { cn } from '@/lib/utils';
import { index, movements as movementsRoute } from '@/routes/inventory';
import { show as showOrder } from '@/routes/orders';

type Movement = {
    id: string;
    at: string;
    item: { id: string; name: string; unit_label: string };
    type: string;
    type_label: string;
    quantity: string;
    balance_after: string | null;
    cost_total: number | null;
    reason: string | null;
    user: string | null;
    order: { id: string; number: string } | null;
};

type Props = {
    branch: { id: string; name: string } | null;
    movements: Paginated<Movement>;
    filters: { item: string; type: string };
    items: { id: string; name: string }[];
    types: Record<string, string>;
};

/**
 * The stock ledger: every change, newest first.
 */
export default function StockMovements({
    branch,
    movements,
    filters,
    items,
    types,
}: Props) {
    const filter = (next: Partial<Props['filters']>) => {
        const query = { ...filters, ...next };
        router.get(
            movementsRoute.url(),
            Object.fromEntries(
                Object.entries(query).filter(([, value]) => value !== ''),
            ),
            { preserveScroll: true },
        );
    };

    return (
        <>
            <Head title="Riwayat stok" />
            <div className="grid gap-6 p-4 md:p-6">
                <PageHeader
                    title={
                        branch
                            ? `Riwayat stok · ${branch.name}`
                            : 'Riwayat stok'
                    }
                    description="Pergerakan stok tidak pernah diubah atau dihapus; koreksi selalu berupa pergerakan baru."
                />

                <div className="grid gap-3 sm:grid-cols-2">
                    <NativeSelect
                        aria-label="Barang"
                        value={filters.item}
                        onChange={(event) =>
                            filter({ item: event.target.value })
                        }
                    >
                        <option value="">Semua barang</option>
                        {items.map((item) => (
                            <option key={item.id} value={item.id}>
                                {item.name}
                            </option>
                        ))}
                    </NativeSelect>
                    <NativeSelect
                        aria-label="Jenis"
                        value={filters.type}
                        onChange={(event) =>
                            filter({ type: event.target.value })
                        }
                    >
                        <option value="">Semua jenis</option>
                        {Object.entries(types).map(([value, label]) => (
                            <option key={value} value={value}>
                                {label}
                            </option>
                        ))}
                    </NativeSelect>
                </div>

                {movements.data.length === 0 ? (
                    <EmptyState
                        icon={History}
                        title="Belum ada pergerakan stok"
                    />
                ) : (
                    <Card className="gap-0 overflow-x-auto py-0">
                        <table className="w-full min-w-[50rem] text-sm">
                            <thead className="border-b-2 border-foreground bg-muted text-left">
                                <tr>
                                    <th className="px-4 py-2.5 font-semibold">
                                        Waktu
                                    </th>
                                    <th className="px-4 py-2.5 font-semibold">
                                        Barang
                                    </th>
                                    <th className="px-4 py-2.5 font-semibold">
                                        Jenis
                                    </th>
                                    <th className="px-4 py-2.5 text-right font-semibold">
                                        Jumlah
                                    </th>
                                    <th className="px-4 py-2.5 text-right font-semibold">
                                        Sisa
                                    </th>
                                    <th className="px-4 py-2.5 text-right font-semibold">
                                        Nilai
                                    </th>
                                    <th className="px-4 py-2.5 font-semibold">
                                        Keterangan
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y-2 divide-foreground/10">
                                {movements.data.map((movement) => {
                                    const quantity = Number(movement.quantity);

                                    return (
                                        <tr key={movement.id}>
                                            <td className="num px-4 py-2.5 whitespace-nowrap">
                                                {movement.at}
                                            </td>
                                            <td className="px-4 py-2.5">
                                                {movement.item.name}
                                            </td>
                                            <td className="px-4 py-2.5">
                                                <Badge variant="outline">
                                                    {movement.type_label}
                                                </Badge>
                                            </td>
                                            <td
                                                className={cn(
                                                    'num px-4 py-2.5 text-right font-semibold whitespace-nowrap',
                                                    quantity < 0 &&
                                                        'text-destructive',
                                                )}
                                            >
                                                {quantity > 0 ? '+' : ''}
                                                {formatQuantity(
                                                    movement.quantity,
                                                )}{' '}
                                                {movement.item.unit_label}
                                            </td>
                                            <td className="num px-4 py-2.5 text-right whitespace-nowrap">
                                                {movement.balance_after === null
                                                    ? '—'
                                                    : formatQuantity(
                                                          movement.balance_after,
                                                      )}
                                            </td>
                                            <td className="num px-4 py-2.5 text-right whitespace-nowrap">
                                                {movement.cost_total === null
                                                    ? '—'
                                                    : formatRupiah(
                                                          movement.cost_total,
                                                      )}
                                            </td>
                                            <td className="px-4 py-2.5 text-muted-foreground">
                                                {movement.order && (
                                                    <Link
                                                        href={showOrder(
                                                            movement.order.id,
                                                        )}
                                                        className="num mr-2 font-semibold text-foreground underline decoration-2 underline-offset-4"
                                                    >
                                                        {movement.order.number}
                                                    </Link>
                                                )}
                                                {movement.reason}
                                                {movement.user &&
                                                    ` · ${movement.user}`}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </Card>
                )}
                <Pager page={movements} />
            </div>
        </>
    );
}

StockMovements.layout = {
    breadcrumbs: [
        { title: 'Stok', href: index() },
        { title: 'Riwayat', href: movementsRoute() },
    ],
};

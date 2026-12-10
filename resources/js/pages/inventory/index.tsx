import { Head, Link, router } from '@inertiajs/react';
import {
    Archive,
    ArrowRightLeft,
    BookOpen,
    ClipboardCheck,
    History,
    Package,
    Pencil,
    Plus,
    ShoppingBasket,
    SlidersHorizontal,
} from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { EmptyState } from '@/components/empty-state';
import {
    AddItemDialog,
    AdjustDialog,
    EditItemDialog,
} from '@/components/inventory/item-dialogs';
import type { StockItem, Units } from '@/components/inventory/item-dialogs';
import { PageHeader } from '@/components/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { formatRupiah } from '@/lib/money';
import { formatQuantity } from '@/lib/quantity';
import { usePermissions } from '@/hooks/use-permissions';
import { cn } from '@/lib/utils';
import { index, movements, recipes } from '@/routes/inventory';
import { destroy } from '@/routes/inventory/items';
import { create as opname } from '@/routes/inventory/opname';
import { index as purchases } from '@/routes/inventory/purchases';
import { index as transfers } from '@/routes/inventory/transfers';

type Props = {
    branch: { id: string; name: string } | null;
    items: StockItem[];
    summary: { items: number; value: number; low: number };
    filters: { filter: '' | 'low'; search: string };
    trackable: { id: string; name: string }[];
    units: Units;
    can: { manage: boolean };
};

function Stat({
    label,
    value,
    tone,
}: {
    label: string;
    value: string;
    tone?: 'warn';
}) {
    return (
        <Card className={cn('gap-1 px-4 py-3', tone === 'warn' && 'bg-coral')}>
            <p className="text-xs font-semibold tracking-wide uppercase">
                {label}
            </p>
            <p className="num font-display text-2xl font-bold">{value}</p>
        </Card>
    );
}

export default function InventoryIndex({
    branch,
    items,
    summary,
    filters,
    trackable,
    units,
    can,
}: Props) {
    const permissions = usePermissions();
    const [search, setSearch] = useState(filters.search);
    const [adding, setAdding] = useState(false);
    const [adjusting, setAdjusting] = useState<StockItem | null>(null);
    const [editing, setEditing] = useState<StockItem | null>(null);
    const [archiving, setArchiving] = useState<StockItem | null>(null);
    const [processing, setProcessing] = useState(false);

    const go = (next: Partial<Props['filters']>) => {
        const query = { ...filters, search, ...next };
        router.get(
            index.url(),
            Object.fromEntries(
                Object.entries(query).filter(([, value]) => value !== ''),
            ),
            { preserveState: true, preserveScroll: true },
        );
    };

    const submitSearch = (event: FormEvent) => {
        event.preventDefault();
        go({});
    };

    return (
        <>
            <Head title="Stok" />
            <div className="grid gap-6 p-4 md:p-6">
                <PageHeader
                    title={branch ? `Stok · ${branch.name}` : 'Stok'}
                    description="Setiap perubahan stok tercatat sebagai pergerakan: penjualan, pembatalan, penyesuaian, barang rusak, dan stok opname. Nilai persediaan memakai harga rata-rata."
                >
                    <Button asChild variant="outline" size="sm">
                        <Link href={movements()}>
                            <History />
                            Riwayat
                        </Link>
                    </Button>
                    <Button asChild variant="outline" size="sm">
                        <Link href={transfers()}>
                            <ArrowRightLeft />
                            Transfer
                        </Link>
                    </Button>
                    {permissions.can('purchasing.manage') && (
                        <Button asChild variant="outline" size="sm">
                            <Link href={purchases()}>
                                <ShoppingBasket />
                                Pembelian
                            </Link>
                        </Button>
                    )}
                    {can.manage && (
                        <>
                            <Button asChild variant="outline" size="sm">
                                <Link href={recipes()}>
                                    <BookOpen />
                                    Resep
                                </Link>
                            </Button>
                            <Button asChild variant="outline" size="sm">
                                <Link href={opname()}>
                                    <ClipboardCheck />
                                    Stok opname
                                </Link>
                            </Button>
                            <Button size="sm" onClick={() => setAdding(true)}>
                                <Plus />
                                Tambah barang
                            </Button>
                        </>
                    )}
                </PageHeader>

                <div className="grid gap-3 sm:grid-cols-3">
                    <Stat
                        label="Barang & bahan"
                        value={String(summary.items)}
                    />
                    <Stat
                        label="Nilai persediaan"
                        value={formatRupiah(summary.value)}
                    />
                    <Stat
                        label="Stok menipis"
                        value={String(summary.low)}
                        tone={summary.low > 0 ? 'warn' : undefined}
                    />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <form onSubmit={submitSearch} className="min-w-56 flex-1">
                        <Input
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder="Cari barang"
                            aria-label="Cari barang"
                        />
                    </form>
                    <Button
                        variant={
                            filters.filter === 'low' ? 'default' : 'outline'
                        }
                        size="sm"
                        onClick={() =>
                            go({
                                filter: filters.filter === 'low' ? '' : 'low',
                            })
                        }
                        aria-pressed={filters.filter === 'low'}
                    >
                        Hanya stok menipis
                    </Button>
                </div>

                {items.length === 0 ? (
                    <EmptyState
                        icon={Package}
                        title={
                            filters.filter === 'low' || filters.search
                                ? 'Tidak ada barang yang cocok'
                                : 'Belum ada barang yang dihitung stoknya'
                        }
                        description={
                            can.manage && !filters.filter && !filters.search
                                ? 'Tambahkan bahan (biji kopi, susu) dan atur resepnya, atau hitung produk jadi per pcs.'
                                : undefined
                        }
                    />
                ) : (
                    <Card className="gap-0 overflow-x-auto py-0">
                        <table className="w-full min-w-[46rem] text-sm">
                            <thead className="border-b-2 border-foreground bg-muted text-left">
                                <tr>
                                    <th className="px-4 py-2.5 font-semibold">
                                        Barang
                                    </th>
                                    <th className="px-4 py-2.5 text-right font-semibold">
                                        Stok
                                    </th>
                                    <th className="px-4 py-2.5 text-right font-semibold">
                                        Minimum
                                    </th>
                                    <th className="px-4 py-2.5 text-right font-semibold">
                                        Harga rata-rata
                                    </th>
                                    <th className="px-4 py-2.5 text-right font-semibold">
                                        Nilai
                                    </th>
                                    {can.manage && (
                                        <th className="px-4 py-2.5">
                                            <span className="sr-only">
                                                Aksi
                                            </span>
                                        </th>
                                    )}
                                </tr>
                            </thead>
                            <tbody className="divide-y-2 divide-foreground/10">
                                {items.map((item) => (
                                    <tr
                                        key={item.id}
                                        className="hover:bg-muted/60"
                                    >
                                        <td className="px-4 py-2.5">
                                            <Link
                                                href={movements({
                                                    query: { item: item.id },
                                                })}
                                                className="font-semibold underline decoration-2 underline-offset-4"
                                            >
                                                {item.name}
                                            </Link>
                                            <Badge
                                                variant="outline"
                                                className="ml-2"
                                            >
                                                {item.kind === 'ingredient'
                                                    ? 'Bahan'
                                                    : 'Produk'}
                                            </Badge>
                                            {item.low && (
                                                <Badge
                                                    variant="destructive"
                                                    className="ml-1"
                                                >
                                                    {Number(item.quantity) < 0
                                                        ? 'Minus'
                                                        : 'Menipis'}
                                                </Badge>
                                            )}
                                        </td>
                                        <td
                                            className={cn(
                                                'num px-4 py-2.5 text-right font-semibold whitespace-nowrap',
                                                Number(item.quantity) < 0 &&
                                                    'text-destructive',
                                            )}
                                        >
                                            {formatQuantity(item.quantity)}{' '}
                                            {item.unit_label}
                                        </td>
                                        <td className="num px-4 py-2.5 text-right whitespace-nowrap text-muted-foreground">
                                            {Number(item.min_stock) > 0
                                                ? `${formatQuantity(item.min_stock)} ${item.unit_label}`
                                                : '—'}
                                        </td>
                                        <td className="num px-4 py-2.5 text-right whitespace-nowrap">
                                            {item.avg_cost > 0
                                                ? `${formatRupiah(item.avg_cost)}/${item.unit_label}`
                                                : '—'}
                                        </td>
                                        <td className="num px-4 py-2.5 text-right whitespace-nowrap">
                                            {formatRupiah(item.value)}
                                        </td>
                                        {can.manage && (
                                            <td className="px-4 py-2 text-right whitespace-nowrap">
                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    onClick={() =>
                                                        setAdjusting(item)
                                                    }
                                                >
                                                    <SlidersHorizontal />
                                                    Sesuaikan
                                                </Button>
                                                <Button
                                                    size="icon"
                                                    variant="ghost"
                                                    aria-label={`Ubah ${item.name}`}
                                                    onClick={() =>
                                                        setEditing(item)
                                                    }
                                                >
                                                    <Pencil />
                                                </Button>
                                                <Button
                                                    size="icon"
                                                    variant="ghost"
                                                    aria-label={`Arsipkan ${item.name}`}
                                                    onClick={() =>
                                                        setArchiving(item)
                                                    }
                                                >
                                                    <Archive />
                                                </Button>
                                            </td>
                                        )}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </Card>
                )}
            </div>

            {adding && branch && (
                <AddItemDialog
                    branch={branch.name}
                    trackable={trackable}
                    units={units}
                    onClose={() => setAdding(false)}
                />
            )}
            {adjusting && branch && (
                <AdjustDialog
                    item={adjusting}
                    branch={branch.name}
                    onClose={() => setAdjusting(null)}
                />
            )}
            {editing && (
                <EditItemDialog
                    item={editing}
                    units={units}
                    onClose={() => setEditing(null)}
                />
            )}
            <ConfirmDialog
                open={archiving !== null}
                onOpenChange={(open) => !open && setArchiving(null)}
                title={`Arsipkan ${archiving?.name ?? ''}?`}
                description="Barang tidak muncul lagi di daftar stok dan resep berhenti memakainya. Riwayat pergerakannya tetap tersimpan."
                confirmLabel="Arsipkan"
                processing={processing}
                onConfirm={() =>
                    archiving &&
                    router.delete(destroy.url(archiving.id), {
                        preserveScroll: true,
                        onStart: () => setProcessing(true),
                        onFinish: () => {
                            setProcessing(false);
                            setArchiving(null);
                        },
                    })
                }
            />
        </>
    );
}

InventoryIndex.layout = {
    breadcrumbs: [{ title: 'Stok', href: index() }],
};

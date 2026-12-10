import { Head, Link, router } from '@inertiajs/react';
import {
    Archive,
    Package,
    Pencil,
    Plus,
    Search,
    Settings2,
} from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { EmptyState } from '@/components/empty-state';
import { NativeSelect } from '@/components/native-select';
import { PageHeader } from '@/components/page-header';
import { Pager } from '@/components/pager';
import type { Paginated } from '@/components/pager';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { firstError } from '@/lib/errors';
import { formatRupiah } from '@/lib/money';
import { settings } from '@/routes/catalog';
import { create, destroy, edit, index } from '@/routes/catalog/products';

type Product = {
    id: string;
    name: string;
    category: string | null;
    tax: string | null;
    is_active: boolean;
    has_variants: boolean;
    variants: {
        id: string;
        name: string | null;
        sku: string | null;
        price: number;
    }[];
};

type Props = {
    products: Paginated<Product>;
    categories: { id: string; name: string }[];
    filters: { search: string; category: string };
    can: { manage: boolean };
};

function priceLabel(product: Product): string {
    const prices = product.variants.map((variant) => variant.price);

    if (prices.length === 0) {
        return '—';
    }

    const min = Math.min(...prices);
    const max = Math.max(...prices);

    return min === max
        ? formatRupiah(min)
        : `${formatRupiah(min)} – ${formatRupiah(max)}`;
}

export default function ProductsIndex({
    products,
    categories,
    filters,
    can,
}: Props) {
    const [search, setSearch] = useState(filters.search);
    const [archiving, setArchiving] = useState<Product | null>(null);
    const [error, setError] = useState<string>();
    const [processing, setProcessing] = useState(false);

    const go = (next: { search: string; category: string }) => {
        router.get(
            index.url(),
            Object.fromEntries(
                Object.entries(next).filter(([, value]) => value !== ''),
            ),
            { preserveState: true, replace: true },
        );
    };

    const submit = (event: FormEvent) => {
        event.preventDefault();
        go({ ...filters, search });
    };

    const archive = () => {
        if (!archiving) {
            return;
        }

        router.delete(destroy.url(archiving.id), {
            preserveScroll: true,
            onStart: () => setProcessing(true),
            onFinish: () => setProcessing(false),
            onSuccess: () => setArchiving(null),
            onError: (errors) => setError(firstError(errors)),
        });
    };

    const filtered = filters.search !== '' || filters.category !== '';

    return (
        <>
            <Head title="Produk" />
            <div className="grid gap-6 p-4 md:p-6">
                <PageHeader
                    title="Produk"
                    description="Daftar produk yang dijual di semua cabang."
                >
                    <Button asChild variant="outline">
                        <Link href={settings()}>
                            <Settings2 />
                            Pengaturan katalog
                        </Link>
                    </Button>
                    {can.manage && (
                        <Button asChild>
                            <Link href={create()}>
                                <Plus />
                                Tambah produk
                            </Link>
                        </Button>
                    )}
                </PageHeader>

                <form
                    onSubmit={submit}
                    className="grid gap-3 sm:grid-cols-[1fr_14rem_auto]"
                >
                    <div className="relative">
                        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
                        <Input
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder="Nama, SKU, atau barcode"
                            className="pl-9"
                            aria-label="Cari produk"
                        />
                    </div>
                    <NativeSelect
                        value={filters.category}
                        onChange={(event) =>
                            go({ search, category: event.target.value })
                        }
                        aria-label="Kategori"
                    >
                        <option value="">Semua kategori</option>
                        {categories.map((category) => (
                            <option key={category.id} value={category.id}>
                                {category.name}
                            </option>
                        ))}
                    </NativeSelect>
                    <Button type="submit" variant="outline">
                        Cari
                    </Button>
                </form>

                {products.data.length === 0 ? (
                    <EmptyState
                        icon={Package}
                        title={
                            filtered
                                ? 'Tidak ada produk yang cocok'
                                : 'Belum ada produk'
                        }
                        description={
                            filtered
                                ? 'Ubah kata kunci atau kategori.'
                                : 'Tambahkan produk pertama agar bisa dijual di kasir.'
                        }
                    >
                        {!filtered && can.manage && (
                            <Button asChild>
                                <Link href={create()}>
                                    <Plus />
                                    Tambah produk
                                </Link>
                            </Button>
                        )}
                    </EmptyState>
                ) : (
                    <Card className="gap-0 overflow-x-auto py-0">
                        <table className="w-full min-w-[40rem] text-sm">
                            <thead className="border-b-2 border-foreground bg-muted text-left">
                                <tr>
                                    <th className="px-4 py-2.5 font-semibold">
                                        Produk
                                    </th>
                                    <th className="px-4 py-2.5 font-semibold">
                                        Kategori
                                    </th>
                                    <th className="px-4 py-2.5 font-semibold">
                                        Pajak
                                    </th>
                                    <th className="px-4 py-2.5 text-right font-semibold">
                                        Harga
                                    </th>
                                    {can.manage && (
                                        <th className="px-4 py-2.5" />
                                    )}
                                </tr>
                            </thead>
                            <tbody className="divide-y-2 divide-foreground/10">
                                {products.data.map((product) => (
                                    <tr
                                        key={product.id}
                                        className={
                                            product.is_active
                                                ? undefined
                                                : 'opacity-60'
                                        }
                                    >
                                        <td className="px-4 py-2.5">
                                            <p className="font-semibold">
                                                {product.name}
                                                {!product.is_active && (
                                                    <Badge
                                                        variant="muted"
                                                        className="ml-2"
                                                    >
                                                        Tidak dijual
                                                    </Badge>
                                                )}
                                            </p>
                                            <p className="text-xs text-muted-foreground">
                                                {product.has_variants
                                                    ? product.variants
                                                          .map(
                                                              (variant) =>
                                                                  variant.name,
                                                          )
                                                          .join(', ')
                                                    : (product.variants[0]
                                                          ?.sku ?? '')}
                                            </p>
                                        </td>
                                        <td className="px-4 py-2.5">
                                            {product.category ?? '—'}
                                        </td>
                                        <td className="px-4 py-2.5">
                                            {product.tax ?? '—'}
                                        </td>
                                        <td className="num px-4 py-2.5 text-right font-semibold">
                                            {priceLabel(product)}
                                        </td>
                                        {can.manage && (
                                            <td className="px-4 py-2.5">
                                                <div className="flex justify-end gap-1">
                                                    <Button
                                                        asChild
                                                        variant="ghost"
                                                        size="icon"
                                                        className="size-8"
                                                        aria-label="Ubah"
                                                    >
                                                        <Link
                                                            href={edit(
                                                                product.id,
                                                            )}
                                                        >
                                                            <Pencil />
                                                        </Link>
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="size-8"
                                                        aria-label="Arsipkan"
                                                        onClick={() => {
                                                            setError(undefined);
                                                            setArchiving(
                                                                product,
                                                            );
                                                        }}
                                                    >
                                                        <Archive />
                                                    </Button>
                                                </div>
                                            </td>
                                        )}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </Card>
                )}

                <Pager page={products} />
            </div>

            <ConfirmDialog
                open={archiving !== null}
                onOpenChange={(open) => !open && setArchiving(null)}
                title={`Arsipkan ${archiving?.name ?? ''}?`}
                description="Produk tidak muncul lagi di kasir. Transaksi lama tetap menyimpan nama dan harganya."
                confirmLabel="Arsipkan"
                processing={processing}
                error={error}
                onConfirm={archive}
            />
        </>
    );
}

ProductsIndex.layout = {
    breadcrumbs: [{ title: 'Produk', href: index() }],
};

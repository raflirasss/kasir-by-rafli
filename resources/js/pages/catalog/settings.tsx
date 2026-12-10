import { Head, router, useForm } from '@inertiajs/react';
import { Pencil, Percent, Plus, Tags, Trash2 } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { DiscountsCard } from '@/components/catalog/discounts-card';
import type { Discount } from '@/components/catalog/discounts-card';
import { ModifierGroupsCard } from '@/components/catalog/modifier-groups-card';
import type { ModifierGroup } from '@/components/catalog/modifier-groups-card';
import { CheckRow } from '@/components/check-row';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { EmptyState } from '@/components/empty-state';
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
import { firstError } from '@/lib/errors';
import { settings } from '@/routes/catalog';
import * as categoryRoutes from '@/routes/catalog/categories';
import * as taxRoutes from '@/routes/catalog/tax-rates';

type Category = {
    id: string;
    name: string;
    sort_order: number;
    products_count: number;
};
type TaxRate = {
    id: string;
    name: string;
    rate_bp: number;
    is_inclusive: boolean;
    label: string;
    products_count: number;
};

type Props = {
    modifierGroups: ModifierGroup[];
    discounts: Discount[];
    categories: Category[];
    taxRates: TaxRate[];
    can: { manage: boolean };
};

function CategoryDialog({
    category,
    onClose,
}: {
    category: Category | null;
    onClose: () => void;
}) {
    const form = useForm({
        name: category?.name ?? '',
        sort_order: category?.sort_order ?? 0,
    });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        const options = { preserveScroll: true, onSuccess: onClose };

        if (category) {
            form.patch(categoryRoutes.update.url(category.id), options);
        } else {
            form.post(categoryRoutes.store.url(), options);
        }
    };

    return (
        <Dialog open onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="sm:max-w-sm">
                <form onSubmit={submit} className="grid gap-5">
                    <DialogHeader>
                        <DialogTitle>
                            {category ? 'Ubah kategori' : 'Tambah kategori'}
                        </DialogTitle>
                        <DialogDescription>
                            Kategori mengelompokkan produk di layar kasir.
                        </DialogDescription>
                    </DialogHeader>
                    <Field
                        label="Nama"
                        htmlFor="category-name"
                        error={form.errors.name}
                    >
                        <Input
                            id="category-name"
                            value={form.data.name}
                            onChange={(event) =>
                                form.setData('name', event.target.value)
                            }
                            maxLength={80}
                            required
                            autoFocus
                        />
                    </Field>
                    <Field
                        label="Urutan"
                        htmlFor="category-order"
                        error={form.errors.sort_order}
                        hint="Angka kecil tampil lebih dulu."
                    >
                        <Input
                            id="category-order"
                            type="number"
                            min={0}
                            max={9999}
                            value={form.data.sort_order}
                            onChange={(event) =>
                                form.setData(
                                    'sort_order',
                                    Number(event.target.value),
                                )
                            }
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
                        <Button disabled={form.processing}>
                            {form.processing && <Spinner />}
                            Simpan
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

function TaxDialog({
    tax,
    onClose,
}: {
    tax: TaxRate | null;
    onClose: () => void;
}) {
    const form = useForm({
        name: tax?.name ?? '',
        percent: tax ? String(tax.rate_bp / 100).replace('.', ',') : '',
        is_inclusive: tax?.is_inclusive ?? false,
    });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        const options = { preserveScroll: true, onSuccess: onClose };

        // "11" or "11,5" → basis points, without floating point surprises.
        form.transform((data) => {
            const [whole, fraction = ''] = data.percent
                .trim()
                .replace('.', ',')
                .split(',');

            return {
                name: data.name,
                is_inclusive: data.is_inclusive,
                rate_bp:
                    Number.parseInt(whole || '0', 10) * 100 +
                    Number.parseInt((fraction + '00').slice(0, 2), 10),
            };
        });

        if (tax) {
            form.patch(taxRoutes.update.url(tax.id), options);
        } else {
            form.post(taxRoutes.store.url(), options);
        }
    };

    const errors = form.errors as Record<string, string | undefined>;

    return (
        <Dialog open onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="sm:max-w-md">
                <form onSubmit={submit} className="grid gap-5">
                    <DialogHeader>
                        <DialogTitle>
                            {tax ? 'Ubah pajak' : 'Tambah pajak'}
                        </DialogTitle>
                        <DialogDescription>
                            Perubahan tarif hanya berlaku untuk transaksi
                            berikutnya.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 sm:grid-cols-[1fr_8rem]">
                        <Field
                            label="Nama"
                            htmlFor="tax-name"
                            error={form.errors.name}
                        >
                            <Input
                                id="tax-name"
                                value={form.data.name}
                                onChange={(event) =>
                                    form.setData('name', event.target.value)
                                }
                                placeholder="mis. PB1 atau PPN"
                                maxLength={60}
                                required
                                autoFocus
                            />
                        </Field>
                        <Field
                            label="Tarif (%)"
                            htmlFor="tax-rate"
                            error={errors.rate_bp}
                        >
                            <Input
                                id="tax-rate"
                                inputMode="decimal"
                                value={form.data.percent}
                                onChange={(event) =>
                                    form.setData(
                                        'percent',
                                        event.target.value.replace(
                                            /[^\d.,]/g,
                                            '',
                                        ),
                                    )
                                }
                                placeholder="10"
                                required
                                className="num"
                            />
                        </Field>
                    </div>
                    <CheckRow
                        checked={form.data.is_inclusive}
                        onChange={(checked) =>
                            form.setData('is_inclusive', checked)
                        }
                        label="Harga sudah termasuk pajak"
                        description="Jika tidak dicentang, pajak ditambahkan di atas harga jual."
                    />
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onClose}
                        >
                            Batal
                        </Button>
                        <Button disabled={form.processing}>
                            {form.processing && <Spinner />}
                            Simpan
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

export default function CatalogSettings({
    categories,
    taxRates,
    modifierGroups,
    discounts,
    can,
}: Props) {
    const [editingCategory, setEditingCategory] = useState<
        Category | 'new' | null
    >(null);
    const [editingTax, setEditingTax] = useState<TaxRate | 'new' | null>(null);
    const [removing, setRemoving] = useState<
        | { kind: 'category'; item: Category }
        | { kind: 'tax'; item: TaxRate }
        | null
    >(null);
    const [error, setError] = useState<string>();
    const [processing, setProcessing] = useState(false);

    const remove = () => {
        if (!removing) {
            return;
        }

        const url =
            removing.kind === 'category'
                ? categoryRoutes.destroy.url(removing.item.id)
                : taxRoutes.destroy.url(removing.item.id);

        router.delete(url, {
            preserveScroll: true,
            onStart: () => setProcessing(true),
            onFinish: () => setProcessing(false),
            onSuccess: () => setRemoving(null),
            onError: (errors) => setError(firstError(errors)),
        });
    };

    return (
        <>
            <Head title="Pengaturan katalog" />
            <div className="grid gap-6 p-4 md:p-6 lg:grid-cols-2 lg:items-start">
                <div className="lg:col-span-2">
                    <PageHeader
                        title="Pengaturan katalog"
                        description="Kategori, pajak, pilihan tambahan dan diskon yang dipakai semua cabang."
                    />
                </div>

                <Card>
                    <CardHeader className="flex-row items-center justify-between">
                        <CardTitle className="flex items-center gap-2">
                            <Tags className="size-5" />
                            Kategori
                        </CardTitle>
                        {can.manage && (
                            <Button
                                size="sm"
                                onClick={() => setEditingCategory('new')}
                            >
                                <Plus />
                                Tambah
                            </Button>
                        )}
                    </CardHeader>
                    <CardContent>
                        {categories.length === 0 ? (
                            <EmptyState
                                icon={Tags}
                                title="Belum ada kategori"
                            />
                        ) : (
                            <ul className="divide-y-2 divide-foreground/10">
                                {categories.map((category) => (
                                    <li
                                        key={category.id}
                                        className="flex items-center justify-between gap-3 py-2.5"
                                    >
                                        <div>
                                            <p className="font-semibold">
                                                {category.name}
                                            </p>
                                            <p className="text-xs text-muted-foreground">
                                                {category.products_count} produk
                                            </p>
                                        </div>
                                        {can.manage && (
                                            <div className="flex gap-1">
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="size-8"
                                                    aria-label="Ubah"
                                                    onClick={() =>
                                                        setEditingCategory(
                                                            category,
                                                        )
                                                    }
                                                >
                                                    <Pencil />
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="size-8"
                                                    aria-label="Hapus"
                                                    onClick={() => {
                                                        setError(undefined);
                                                        setRemoving({
                                                            kind: 'category',
                                                            item: category,
                                                        });
                                                    }}
                                                >
                                                    <Trash2 />
                                                </Button>
                                            </div>
                                        )}
                                    </li>
                                ))}
                            </ul>
                        )}
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex-row items-center justify-between">
                        <CardTitle className="flex items-center gap-2">
                            <Percent className="size-5" />
                            Pajak
                        </CardTitle>
                        {can.manage && (
                            <Button
                                size="sm"
                                onClick={() => setEditingTax('new')}
                            >
                                <Plus />
                                Tambah
                            </Button>
                        )}
                    </CardHeader>
                    <CardContent>
                        {taxRates.length === 0 ? (
                            <EmptyState
                                icon={Percent}
                                title="Belum ada pajak"
                                description="Mis. PB1 10% untuk restoran atau PPN 11%. Tarif ditentukan oleh Anda sesuai kewajiban usaha."
                            />
                        ) : (
                            <ul className="divide-y-2 divide-foreground/10">
                                {taxRates.map((tax) => (
                                    <li
                                        key={tax.id}
                                        className="flex items-center justify-between gap-3 py-2.5"
                                    >
                                        <div>
                                            <p className="font-semibold">
                                                {tax.label}
                                            </p>
                                            <p className="text-xs text-muted-foreground">
                                                {tax.products_count} produk
                                            </p>
                                        </div>
                                        {can.manage && (
                                            <div className="flex gap-1">
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="size-8"
                                                    aria-label="Ubah"
                                                    onClick={() =>
                                                        setEditingTax(tax)
                                                    }
                                                >
                                                    <Pencil />
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="size-8"
                                                    aria-label="Hapus"
                                                    onClick={() => {
                                                        setError(undefined);
                                                        setRemoving({
                                                            kind: 'tax',
                                                            item: tax,
                                                        });
                                                    }}
                                                >
                                                    <Trash2 />
                                                </Button>
                                            </div>
                                        )}
                                    </li>
                                ))}
                            </ul>
                        )}
                    </CardContent>
                </Card>

                <ModifierGroupsCard
                    groups={modifierGroups}
                    canManage={can.manage}
                />
                <DiscountsCard discounts={discounts} canManage={can.manage} />
            </div>

            {editingCategory && (
                <CategoryDialog
                    category={
                        editingCategory === 'new' ? null : editingCategory
                    }
                    onClose={() => setEditingCategory(null)}
                />
            )}
            {editingTax && (
                <TaxDialog
                    tax={editingTax === 'new' ? null : editingTax}
                    onClose={() => setEditingTax(null)}
                />
            )}

            <ConfirmDialog
                open={removing !== null}
                onOpenChange={(open) => !open && setRemoving(null)}
                title={`Hapus ${removing?.kind === 'category' ? removing.item.name : (removing?.item.name ?? '')}?`}
                description={
                    removing?.kind === 'category'
                        ? 'Produk di kategori ini menjadi tanpa kategori.'
                        : 'Pajak yang masih dipakai produk tidak bisa dihapus.'
                }
                confirmLabel="Hapus"
                processing={processing}
                error={error}
                onConfirm={remove}
            />
        </>
    );
}

CatalogSettings.layout = {
    breadcrumbs: [{ title: 'Pengaturan katalog', href: settings() }],
};

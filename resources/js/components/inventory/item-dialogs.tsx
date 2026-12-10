import { useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { Field } from '@/components/form-field';
import { QuantityInput } from '@/components/inventory/quantity-input';
import { MoneyInput } from '@/components/money-input';
import { NativeSelect } from '@/components/native-select';
import { Button } from '@/components/ui/button';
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
import { formatQuantity } from '@/lib/quantity';
import { adjust, store, update } from '@/routes/inventory/items';

export type StockItem = {
    id: string;
    name: string;
    kind: 'variant' | 'ingredient';
    unit: string;
    unit_label: string;
    min_stock: string;
    quantity: string;
    avg_cost: number;
    value: number;
    low: boolean;
};

export type Units = Record<string, string>;

export function AddItemDialog({
    branch,
    trackable,
    units,
    onClose,
}: {
    branch: string;
    trackable: { id: string; name: string }[];
    units: Units;
    onClose: () => void;
}) {
    const form = useForm({
        kind: 'ingredient' as 'ingredient' | 'variant',
        product_variant_id: '',
        name: '',
        unit: 'g',
        min_stock: '',
        opening_quantity: '',
        opening_unit_cost: null as number | null,
    });
    const unitLabel =
        form.data.kind === 'variant' ? 'pcs' : units[form.data.unit];

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.post(store.url(), { preserveScroll: true, onSuccess: onClose });
    };

    return (
        <Dialog open onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="sm:max-w-md">
                <form onSubmit={submit} className="grid gap-5">
                    <DialogHeader>
                        <DialogTitle>Tambah barang stok</DialogTitle>
                        <DialogDescription>
                            Bahan dipakai lewat resep (mis. biji kopi, susu).
                            Produk jadi dihitung per pcs dan berkurang setiap
                            terjual (mis. croissant, air mineral).
                        </DialogDescription>
                    </DialogHeader>

                    <div
                        className="grid grid-cols-2 gap-2"
                        role="radiogroup"
                        aria-label="Jenis barang"
                    >
                        {(
                            [
                                ['ingredient', 'Bahan'],
                                ['variant', 'Produk jadi'],
                            ] as const
                        ).map(([value, label]) => (
                            <Button
                                key={value}
                                type="button"
                                role="radio"
                                aria-checked={form.data.kind === value}
                                variant={
                                    form.data.kind === value
                                        ? 'default'
                                        : 'outline'
                                }
                                onClick={() => form.setData('kind', value)}
                            >
                                {label}
                            </Button>
                        ))}
                    </div>

                    {form.data.kind === 'variant' ? (
                        <Field
                            label="Produk"
                            htmlFor="item-variant"
                            error={form.errors.product_variant_id}
                            hint={
                                trackable.length === 0
                                    ? 'Semua produk sudah dihitung stoknya atau memakai resep.'
                                    : undefined
                            }
                        >
                            <NativeSelect
                                id="item-variant"
                                value={form.data.product_variant_id}
                                onChange={(event) =>
                                    form.setData(
                                        'product_variant_id',
                                        event.target.value,
                                    )
                                }
                                required
                            >
                                <option value="">Pilih produk</option>
                                {trackable.map((variant) => (
                                    <option key={variant.id} value={variant.id}>
                                        {variant.name}
                                    </option>
                                ))}
                            </NativeSelect>
                        </Field>
                    ) : (
                        <div className="grid grid-cols-[1fr_8rem] gap-3">
                            <Field
                                label="Nama bahan"
                                htmlFor="item-name"
                                error={form.errors.name}
                            >
                                <Input
                                    id="item-name"
                                    value={form.data.name}
                                    onChange={(event) =>
                                        form.setData('name', event.target.value)
                                    }
                                    maxLength={120}
                                    required
                                    autoFocus
                                />
                            </Field>
                            <Field
                                label="Satuan"
                                htmlFor="item-unit"
                                error={form.errors.unit}
                            >
                                <NativeSelect
                                    id="item-unit"
                                    value={form.data.unit}
                                    onChange={(event) =>
                                        form.setData('unit', event.target.value)
                                    }
                                >
                                    {Object.entries(units).map(
                                        ([value, label]) => (
                                            <option key={value} value={value}>
                                                {label}
                                            </option>
                                        ),
                                    )}
                                </NativeSelect>
                            </Field>
                        </div>
                    )}

                    <Field
                        label={`Stok minimum (${unitLabel})`}
                        htmlFor="item-min"
                        error={form.errors.min_stock}
                        hint="Diberi tanda menipis saat stok sampai angka ini. Kosongkan jika tidak perlu."
                    >
                        <QuantityInput
                            id="item-min"
                            value={form.data.min_stock}
                            onValueChange={(value) =>
                                form.setData('min_stock', value)
                            }
                        />
                    </Field>

                    <div className="grid grid-cols-2 gap-3">
                        <Field
                            label={`Stok awal di ${branch}`}
                            htmlFor="item-opening"
                            error={form.errors.opening_quantity}
                        >
                            <QuantityInput
                                id="item-opening"
                                value={form.data.opening_quantity}
                                onValueChange={(value) =>
                                    form.setData('opening_quantity', value)
                                }
                                placeholder={unitLabel}
                            />
                        </Field>
                        <Field
                            label={`Harga beli per ${unitLabel}`}
                            htmlFor="item-cost"
                            error={form.errors.opening_unit_cost}
                        >
                            <MoneyInput
                                id="item-cost"
                                value={form.data.opening_unit_cost}
                                onValueChange={(value) =>
                                    form.setData('opening_unit_cost', value)
                                }
                            />
                        </Field>
                    </div>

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

export function EditItemDialog({
    item,
    units,
    onClose,
}: {
    item: StockItem;
    units: Units;
    onClose: () => void;
}) {
    const form = useForm({
        name: item.name,
        unit: item.unit,
        min_stock: item.min_stock,
    });
    const ingredient = item.kind === 'ingredient';

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.transform((data) =>
            ingredient
                ? data
                : { min_stock: data.min_stock === '' ? '0' : data.min_stock },
        );
        form.patch(update.url(item.id), {
            preserveScroll: true,
            onSuccess: onClose,
        });
    };

    return (
        <Dialog open onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="sm:max-w-md">
                <form onSubmit={submit} className="grid gap-5">
                    <DialogHeader>
                        <DialogTitle>Ubah {item.name}</DialogTitle>
                        <DialogDescription>
                            {ingredient
                                ? 'Satuan hanya bisa diubah sebelum ada pergerakan stok.'
                                : 'Nama mengikuti produknya di katalog.'}
                        </DialogDescription>
                    </DialogHeader>
                    {ingredient && (
                        <div className="grid grid-cols-[1fr_8rem] gap-3">
                            <Field
                                label="Nama bahan"
                                htmlFor="edit-name"
                                error={form.errors.name}
                            >
                                <Input
                                    id="edit-name"
                                    value={form.data.name}
                                    onChange={(event) =>
                                        form.setData('name', event.target.value)
                                    }
                                    maxLength={120}
                                    required
                                />
                            </Field>
                            <Field
                                label="Satuan"
                                htmlFor="edit-unit"
                                error={form.errors.unit}
                            >
                                <NativeSelect
                                    id="edit-unit"
                                    value={form.data.unit}
                                    onChange={(event) =>
                                        form.setData('unit', event.target.value)
                                    }
                                >
                                    {Object.entries(units).map(
                                        ([value, label]) => (
                                            <option key={value} value={value}>
                                                {label}
                                            </option>
                                        ),
                                    )}
                                </NativeSelect>
                            </Field>
                        </div>
                    )}
                    <Field
                        label={`Stok minimum (${item.unit_label})`}
                        htmlFor="edit-min"
                        error={form.errors.min_stock}
                    >
                        <QuantityInput
                            id="edit-min"
                            value={form.data.min_stock}
                            onValueChange={(value) =>
                                form.setData('min_stock', value)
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

export function AdjustDialog({
    item,
    branch,
    onClose,
}: {
    item: StockItem;
    branch: string;
    onClose: () => void;
}) {
    const form = useForm({
        action: 'in' as 'in' | 'out' | 'wastage',
        quantity: '',
        unit_cost: null as number | null,
        reason: '',
    });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.transform((data) => ({
            direction: data.action === 'in' ? 'in' : 'out',
            type: data.action === 'wastage' ? 'wastage' : 'adjustment',
            quantity: data.quantity,
            unit_cost: data.action === 'in' ? data.unit_cost : null,
            reason: data.reason,
        }));
        form.post(adjust.url(item.id), {
            preserveScroll: true,
            onSuccess: onClose,
        });
    };

    return (
        <Dialog open onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="sm:max-w-md">
                <form onSubmit={submit} className="grid gap-5">
                    <DialogHeader>
                        <DialogTitle>Sesuaikan stok {item.name}</DialogTitle>
                        <DialogDescription className="num">
                            Stok di {branch} sekarang{' '}
                            {formatQuantity(item.quantity)} {item.unit_label}.
                            Untuk menghitung ulang semua barang, pakai stok
                            opname.
                        </DialogDescription>
                    </DialogHeader>

                    <div
                        className="grid grid-cols-3 gap-2"
                        role="radiogroup"
                        aria-label="Jenis penyesuaian"
                    >
                        {(
                            [
                                ['in', 'Tambah'],
                                ['out', 'Kurangi'],
                                ['wastage', 'Rusak/terbuang'],
                            ] as const
                        ).map(([value, label]) => (
                            <Button
                                key={value}
                                type="button"
                                size="sm"
                                role="radio"
                                aria-checked={form.data.action === value}
                                variant={
                                    form.data.action === value
                                        ? 'default'
                                        : 'outline'
                                }
                                onClick={() => form.setData('action', value)}
                            >
                                {label}
                            </Button>
                        ))}
                    </div>

                    <div
                        className={
                            form.data.action === 'in'
                                ? 'grid grid-cols-2 gap-3'
                                : 'grid gap-3'
                        }
                    >
                        <Field
                            label={`Jumlah (${item.unit_label})`}
                            htmlFor="adjust-quantity"
                            error={form.errors.quantity}
                        >
                            <QuantityInput
                                id="adjust-quantity"
                                value={form.data.quantity}
                                onValueChange={(value) =>
                                    form.setData('quantity', value)
                                }
                                required
                                autoFocus
                            />
                        </Field>
                        {form.data.action === 'in' && (
                            <Field
                                label={`Harga beli per ${item.unit_label}`}
                                htmlFor="adjust-cost"
                                error={form.errors.unit_cost}
                                hint="Kosongkan jika tidak tahu."
                            >
                                <MoneyInput
                                    id="adjust-cost"
                                    value={form.data.unit_cost}
                                    onValueChange={(value) =>
                                        form.setData('unit_cost', value)
                                    }
                                />
                            </Field>
                        )}
                    </div>

                    <Field
                        label="Alasan"
                        htmlFor="adjust-reason"
                        error={form.errors.reason}
                    >
                        <Input
                            id="adjust-reason"
                            value={form.data.reason}
                            onChange={(event) =>
                                form.setData('reason', event.target.value)
                            }
                            maxLength={200}
                            placeholder={
                                form.data.action === 'wastage'
                                    ? 'mis. Susu basi'
                                    : 'mis. Stok awal, salah hitung'
                            }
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

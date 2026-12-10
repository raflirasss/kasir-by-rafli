import { Head, Link, useForm } from '@inertiajs/react';
import { PackagePlus, Plus, Trash2, Truck } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { CheckRow } from '@/components/check-row';
import { EmptyState } from '@/components/empty-state';
import { Field } from '@/components/form-field';
import { QuantityInput } from '@/components/inventory/quantity-input';
import { MoneyInput } from '@/components/money-input';
import { NativeSelect } from '@/components/native-select';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Spinner } from '@/components/ui/spinner';
import { Input } from '@/components/ui/input';
import { firstError } from '@/lib/errors';
import { formatRupiah, uuid } from '@/lib/money';
import { index as inventory } from '@/routes/inventory';
import { create, index, store } from '@/routes/inventory/purchases';
import { index as suppliers } from '@/routes/inventory/suppliers';

type Item = {
    id: string;
    name: string;
    unit_label: string;
    avg_cost: number;
};

type Props = {
    branch: { id: string; name: string } | null;
    suppliers: { id: string; name: string }[];
    items: Item[];
};

type Line = {
    key: string;
    inventory_item_id: string;
    quantity: string;
    total_cost: number | null;
};

/** Per-unit prices can be fractions of a rupiah ("Rp 0,15 per gram"). */
const unitPrice = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 });

function formatUnitPrice(amount: number): string {
    return `Rp ${unitPrice.format(amount)}`;
}

const blankLine = (): Line => ({
    key: uuid(),
    inventory_item_id: '',
    quantity: '',
    total_cost: null,
});

/**
 * A purchase order: supplier, then what is bought, how much, and what the
 * whole line costs (per-gram prices are fractions, line prices are not).
 */
export default function CreatePurchase({
    branch,
    suppliers: supplierList,
    items,
}: Props) {
    const [lines, setLines] = useState<Line[]>([blankLine()]);
    const form = useForm({
        supplier_id: supplierList.length === 1 ? supplierList[0].id : '',
        note: '',
        receive_now: false,
        lines: [] as {
            inventory_item_id: string;
            quantity: string;
            total_cost: number | null;
        }[],
    });

    const byId = new Map(items.map((item) => [item.id, item]));
    const total = lines.reduce((sum, line) => sum + (line.total_cost ?? 0), 0);
    const filled = lines.filter((line) => line.inventory_item_id !== '');

    const change = (key: string, patch: Partial<Line>) =>
        setLines((current) =>
            current.map((line) =>
                line.key === key ? { ...line, ...patch } : line,
            ),
        );

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.transform((data) => ({
            ...data,
            lines: filled.map(
                ({ inventory_item_id, quantity, total_cost }) => ({
                    inventory_item_id,
                    quantity,
                    total_cost: total_cost ?? 0,
                }),
            ),
        }));
        form.post(store.url());
    };

    const lineError = (index: number) =>
        form.errors[
            `lines.${index}.inventory_item_id` as keyof typeof form.errors
        ] ??
        form.errors[`lines.${index}.quantity` as keyof typeof form.errors] ??
        form.errors[`lines.${index}.total_cost` as keyof typeof form.errors];

    if (supplierList.length === 0) {
        return (
            <>
                <Head title="Buat purchase order" />
                <div className="grid max-w-4xl gap-6 p-4 md:p-6">
                    <PageHeader title="Buat purchase order" />
                    <EmptyState
                        icon={Truck}
                        title="Belum ada supplier"
                        description="Tambahkan supplier dulu, lalu buat purchase order."
                    >
                        <Button asChild size="sm">
                            <Link href={suppliers()}>Kelola supplier</Link>
                        </Button>
                    </EmptyState>
                </div>
            </>
        );
    }

    return (
        <>
            <Head title="Buat purchase order" />
            <div className="grid max-w-4xl gap-6 p-4 md:p-6">
                <PageHeader
                    title="Buat purchase order"
                    description={
                        branch
                            ? `Barang akan diterima di ${branch.name}.`
                            : undefined
                    }
                />

                <form onSubmit={submit} className="grid gap-6">
                    <Card>
                        <CardContent className="grid gap-4 sm:grid-cols-2">
                            <Field
                                label="Supplier"
                                htmlFor="po-supplier"
                                error={form.errors.supplier_id}
                            >
                                <NativeSelect
                                    id="po-supplier"
                                    value={form.data.supplier_id}
                                    onChange={(event) =>
                                        form.setData(
                                            'supplier_id',
                                            event.target.value,
                                        )
                                    }
                                    required
                                >
                                    <option value="">Pilih supplier</option>
                                    {supplierList.map((supplier) => (
                                        <option
                                            key={supplier.id}
                                            value={supplier.id}
                                        >
                                            {supplier.name}
                                        </option>
                                    ))}
                                </NativeSelect>
                            </Field>
                            <Field
                                label="Catatan (opsional)"
                                htmlFor="po-note"
                                error={form.errors.note}
                            >
                                <Input
                                    id="po-note"
                                    value={form.data.note}
                                    onChange={(event) =>
                                        form.setData('note', event.target.value)
                                    }
                                    maxLength={500}
                                    placeholder="mis. kirim sebelum hari Jumat"
                                />
                            </Field>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>Barang</CardTitle>
                        </CardHeader>
                        <CardContent className="grid gap-4">
                            {lines.map((line, index) => {
                                const item = byId.get(line.inventory_item_id);
                                const perUnit =
                                    line.total_cost !== null &&
                                    Number(line.quantity) > 0
                                        ? line.total_cost /
                                          Number(line.quantity)
                                        : null;
                                const error = lineError(filled.indexOf(line));

                                return (
                                    <div
                                        key={line.key}
                                        className="grid gap-3 rounded-md border-2 border-foreground/15 p-3 sm:grid-cols-[1fr_9rem_11rem_auto] sm:items-end"
                                    >
                                        <Field
                                            label="Barang"
                                            htmlFor={`po-item-${index}`}
                                        >
                                            <NativeSelect
                                                id={`po-item-${index}`}
                                                value={line.inventory_item_id}
                                                onChange={(event) =>
                                                    change(line.key, {
                                                        inventory_item_id:
                                                            event.target.value,
                                                    })
                                                }
                                            >
                                                <option value="">
                                                    Pilih barang
                                                </option>
                                                {items.map((option) => (
                                                    <option
                                                        key={option.id}
                                                        value={option.id}
                                                        disabled={lines.some(
                                                            (other) =>
                                                                other.key !==
                                                                    line.key &&
                                                                other.inventory_item_id ===
                                                                    option.id,
                                                        )}
                                                    >
                                                        {option.name}
                                                    </option>
                                                ))}
                                            </NativeSelect>
                                        </Field>
                                        <Field
                                            label={`Jumlah${item ? ` (${item.unit_label})` : ''}`}
                                            htmlFor={`po-qty-${index}`}
                                        >
                                            <QuantityInput
                                                id={`po-qty-${index}`}
                                                value={line.quantity}
                                                onValueChange={(quantity) =>
                                                    change(line.key, {
                                                        quantity,
                                                    })
                                                }
                                            />
                                        </Field>
                                        <Field
                                            label="Harga total"
                                            htmlFor={`po-cost-${index}`}
                                        >
                                            <MoneyInput
                                                id={`po-cost-${index}`}
                                                value={line.total_cost}
                                                onValueChange={(total_cost) =>
                                                    change(line.key, {
                                                        total_cost,
                                                    })
                                                }
                                            />
                                        </Field>
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon"
                                            aria-label="Hapus baris"
                                            disabled={lines.length === 1}
                                            onClick={() =>
                                                setLines((current) =>
                                                    current.filter(
                                                        (other) =>
                                                            other.key !==
                                                            line.key,
                                                    ),
                                                )
                                            }
                                        >
                                            <Trash2 />
                                        </Button>
                                        {item && (
                                            <p className="text-xs text-muted-foreground sm:col-span-4">
                                                {[
                                                    perUnit !== null
                                                        ? `≈ ${formatUnitPrice(perUnit)} per ${item.unit_label}`
                                                        : null,
                                                    item.avg_cost > 0
                                                        ? `rata-rata sekarang ${formatUnitPrice(item.avg_cost)} per ${item.unit_label}`
                                                        : null,
                                                ]
                                                    .filter(Boolean)
                                                    .join(' · ')}
                                            </p>
                                        )}
                                        {error && (
                                            <p className="text-sm text-destructive sm:col-span-4">
                                                {error}
                                            </p>
                                        )}
                                    </div>
                                );
                            })}
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() =>
                                        setLines((current) => [
                                            ...current,
                                            blankLine(),
                                        ])
                                    }
                                    disabled={lines.length >= items.length}
                                >
                                    <Plus />
                                    Tambah baris
                                </Button>
                                <p className="text-sm">
                                    Total{' '}
                                    <span className="num font-display text-lg font-bold">
                                        {formatRupiah(total)}
                                    </span>
                                </p>
                            </div>
                        </CardContent>
                    </Card>

                    <CheckRow
                        checked={form.data.receive_now}
                        onChange={(checked) =>
                            form.setData('receive_now', checked)
                        }
                        label="Barang sudah diterima sekarang"
                        description="Untuk belanja langsung: PO dibuat dan semua barang langsung masuk stok."
                    />

                    {form.errors.lines && (
                        <p className="text-sm text-destructive">
                            {form.errors.lines}
                        </p>
                    )}
                    {!form.errors.lines &&
                        Object.keys(form.errors).length > 0 &&
                        !Object.keys(form.errors).some((key) =>
                            key.startsWith('lines.'),
                        ) && (
                            <p className="text-sm text-destructive">
                                {firstError(form.errors)}
                            </p>
                        )}

                    <div className="flex items-center justify-end gap-3">
                        <p className="text-sm text-muted-foreground">
                            {filled.length} barang
                        </p>
                        <Button
                            disabled={filled.length === 0 || form.processing}
                        >
                            {form.processing ? <Spinner /> : <PackagePlus />}
                            {form.data.receive_now
                                ? 'Simpan & terima barang'
                                : 'Simpan PO'}
                        </Button>
                    </div>
                </form>
            </div>
        </>
    );
}

CreatePurchase.layout = {
    breadcrumbs: [
        { title: 'Stok', href: inventory() },
        { title: 'Pembelian', href: index() },
        { title: 'Buat PO', href: create() },
    ],
};

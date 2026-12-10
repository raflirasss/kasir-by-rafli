import { Head, Link, useForm } from '@inertiajs/react';
import { Plus, Trash2 } from 'lucide-react';
import type { FormEvent } from 'react';
import { CheckRow } from '@/components/check-row';
import { Field } from '@/components/form-field';
import InputError from '@/components/input-error';
import { MoneyInput } from '@/components/money-input';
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
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';
import { settings } from '@/routes/catalog';
import { index, store, update } from '@/routes/catalog/products';

type VariantRow = {
    id: string | null;
    name: string;
    sku: string;
    barcode: string;
    price: number | null;
    cost: number | null;
    /** Branch id → own price; missing or null follows the price above. */
    branch_prices: Record<string, number | null>;
};

type Props = {
    product: {
        id: string;
        name: string;
        description: string | null;
        category_id: string | null;
        tax_rate_id: string | null;
        is_active: boolean;
        sends_to_kitchen: boolean;
        has_variants: boolean;
        variants: {
            id: string;
            name: string | null;
            sku: string | null;
            barcode: string | null;
            price: number;
            cost: number | null;
            branch_prices: { branch_id: string; price: number }[];
        }[];
        modifier_group_ids: string[];
    } | null;
    modifierGroups: { id: string; name: string; rule: string }[];
    branches: { id: string; name: string }[];
    categories: { id: string; name: string }[];
    taxRates: { id: string; label: string }[];
};

const emptyRow = (): VariantRow => ({
    id: null,
    name: '',
    sku: '',
    barcode: '',
    price: null,
    cost: null,
    branch_prices: {},
});

export default function ProductForm({
    product,
    categories,
    taxRates,
    modifierGroups,
    branches,
}: Props) {
    const form = useForm({
        name: product?.name ?? '',
        description: product?.description ?? '',
        category_id: product?.category_id ?? '',
        tax_rate_id: product?.tax_rate_id ?? '',
        is_active: product?.is_active ?? true,
        sends_to_kitchen: product?.sends_to_kitchen ?? true,
        has_variants: product?.has_variants ?? false,
        modifier_group_ids: product?.modifier_group_ids ?? [],
        variants: (product?.variants.map((variant) => ({
            id: variant.id,
            name: variant.name ?? '',
            sku: variant.sku ?? '',
            barcode: variant.barcode ?? '',
            price: variant.price,
            cost: variant.cost,
            branch_prices: Object.fromEntries(
                variant.branch_prices.map((row) => [row.branch_id, row.price]),
            ),
        })) ?? [emptyRow()]) as VariantRow[],
    });

    const errors = form.errors as Record<string, string | undefined>;
    const rows = form.data.has_variants
        ? form.data.variants
        : form.data.variants.slice(0, 1);

    const setRow = (position: number, patch: Partial<VariantRow>) => {
        form.setData(
            'variants',
            form.data.variants.map((row, index) =>
                index === position ? { ...row, ...patch } : row,
            ),
        );
    };

    const toggleVariants = (hasVariants: boolean) => {
        form.setData((data) => ({
            ...data,
            has_variants: hasVariants,
            variants: hasVariants ? data.variants : data.variants.slice(0, 1),
        }));
    };

    const submit = (event: FormEvent) => {
        event.preventDefault();

        form.transform((data) => ({
            ...data,
            category_id: data.category_id || null,
            tax_rate_id: data.tax_rate_id || null,
            variants: rows.map((row) => ({
                ...row,
                price: row.price ?? 0,
                branch_prices: Object.entries(row.branch_prices)
                    .filter(([, price]) => price !== null)
                    .map(([branch_id, price]) => ({ branch_id, price })),
            })),
        }));

        if (product) {
            form.put(update.url(product.id));
        } else {
            form.post(store.url());
        }
    };

    return (
        <>
            <Head title={product ? `Ubah ${product.name}` : 'Tambah produk'} />
            <form onSubmit={submit} className="grid max-w-3xl gap-6 p-4 md:p-6">
                <PageHeader
                    title={product ? `Ubah ${product.name}` : 'Tambah produk'}
                    description="Perubahan harga tidak mengubah transaksi yang sudah terjadi."
                />

                <Card>
                    <CardContent className="grid gap-4">
                        <Field
                            label="Nama produk"
                            htmlFor="name"
                            error={form.errors.name}
                        >
                            <Input
                                id="name"
                                value={form.data.name}
                                onChange={(event) =>
                                    form.setData('name', event.target.value)
                                }
                                maxLength={120}
                                required
                                autoFocus
                            />
                        </Field>
                        <div className="grid gap-4 sm:grid-cols-2">
                            <Field
                                label="Kategori"
                                htmlFor="category"
                                error={form.errors.category_id}
                            >
                                <NativeSelect
                                    id="category"
                                    value={form.data.category_id}
                                    onChange={(event) =>
                                        form.setData(
                                            'category_id',
                                            event.target.value,
                                        )
                                    }
                                >
                                    <option value="">Tanpa kategori</option>
                                    {categories.map((category) => (
                                        <option
                                            key={category.id}
                                            value={category.id}
                                        >
                                            {category.name}
                                        </option>
                                    ))}
                                </NativeSelect>
                            </Field>
                            <Field
                                label="Pajak"
                                htmlFor="tax"
                                error={form.errors.tax_rate_id}
                            >
                                <NativeSelect
                                    id="tax"
                                    value={form.data.tax_rate_id}
                                    onChange={(event) =>
                                        form.setData(
                                            'tax_rate_id',
                                            event.target.value,
                                        )
                                    }
                                >
                                    <option value="">Tanpa pajak</option>
                                    {taxRates.map((tax) => (
                                        <option key={tax.id} value={tax.id}>
                                            {tax.label}
                                        </option>
                                    ))}
                                </NativeSelect>
                            </Field>
                        </div>
                        {(categories.length === 0 || taxRates.length === 0) && (
                            <p className="text-sm text-muted-foreground">
                                Kategori dan pajak dibuat di{' '}
                                <Link
                                    href={settings()}
                                    className="underline decoration-2 underline-offset-4"
                                >
                                    Pengaturan katalog
                                </Link>
                                .
                            </p>
                        )}
                        <Field
                            label="Deskripsi (opsional)"
                            htmlFor="description"
                            error={form.errors.description}
                        >
                            <Textarea
                                id="description"
                                value={form.data.description}
                                onChange={(event) =>
                                    form.setData(
                                        'description',
                                        event.target.value,
                                    )
                                }
                                rows={2}
                                maxLength={1000}
                            />
                        </Field>
                        <CheckRow
                            checked={form.data.is_active}
                            onChange={(checked) =>
                                form.setData('is_active', checked)
                            }
                            label="Dijual di kasir"
                            description="Matikan untuk menyembunyikan produk sementara tanpa mengarsipkannya."
                        />
                        <CheckRow
                            checked={form.data.sends_to_kitchen}
                            onChange={(checked) =>
                                form.setData('sends_to_kitchen', checked)
                            }
                            label="Kirim ke dapur"
                            description="Muncul di layar dapur saat terjual (jika layar dapur cabang aktif). Matikan untuk barang siap jual seperti air mineral."
                        />
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Harga</CardTitle>
                        <CardDescription>
                            Harga pokok hanya terlihat di back office dan
                            dicatat pada setiap transaksi untuk laporan laba
                            nanti.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="grid gap-4">
                        <CheckRow
                            checked={form.data.has_variants}
                            onChange={toggleVariants}
                            label="Punya varian"
                            description="Mis. ukuran Reguler/Besar atau Panas/Dingin, masing-masing dengan harga sendiri."
                        />

                        {rows.map((row, position) => (
                            <div
                                key={row.id ?? `new-${position}`}
                                className="grid gap-3 rounded-md border-2 border-foreground/30 p-3 sm:grid-cols-2"
                            >
                                {form.data.has_variants && (
                                    <div className="flex items-end gap-2 sm:col-span-2">
                                        <div className="flex-1">
                                            <Field
                                                label="Nama varian"
                                                htmlFor={`variant-name-${position}`}
                                                error={
                                                    errors[
                                                        `variants.${position}.name`
                                                    ]
                                                }
                                            >
                                                <Input
                                                    id={`variant-name-${position}`}
                                                    value={row.name}
                                                    onChange={(event) =>
                                                        setRow(position, {
                                                            name: event.target
                                                                .value,
                                                        })
                                                    }
                                                    placeholder="mis. Besar"
                                                    maxLength={80}
                                                />
                                            </Field>
                                        </div>
                                        {rows.length > 1 && (
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="icon"
                                                aria-label="Hapus varian"
                                                onClick={() =>
                                                    form.setData(
                                                        'variants',
                                                        form.data.variants.filter(
                                                            (_, index) =>
                                                                index !==
                                                                position,
                                                        ),
                                                    )
                                                }
                                            >
                                                <Trash2 />
                                            </Button>
                                        )}
                                    </div>
                                )}
                                <Field
                                    label="Harga jual"
                                    htmlFor={`variant-price-${position}`}
                                    error={errors[`variants.${position}.price`]}
                                >
                                    <MoneyInput
                                        id={`variant-price-${position}`}
                                        value={row.price}
                                        onValueChange={(value) =>
                                            setRow(position, { price: value })
                                        }
                                        required
                                    />
                                </Field>
                                <Field
                                    label="Harga pokok (opsional)"
                                    htmlFor={`variant-cost-${position}`}
                                    error={errors[`variants.${position}.cost`]}
                                >
                                    <MoneyInput
                                        id={`variant-cost-${position}`}
                                        value={row.cost}
                                        onValueChange={(value) =>
                                            setRow(position, { cost: value })
                                        }
                                    />
                                </Field>
                                <Field
                                    label="SKU (opsional)"
                                    htmlFor={`variant-sku-${position}`}
                                    error={errors[`variants.${position}.sku`]}
                                >
                                    <Input
                                        id={`variant-sku-${position}`}
                                        value={row.sku}
                                        onChange={(event) =>
                                            setRow(position, {
                                                sku: event.target.value,
                                            })
                                        }
                                        maxLength={64}
                                    />
                                </Field>
                                <Field
                                    label="Barcode (opsional)"
                                    htmlFor={`variant-barcode-${position}`}
                                    error={
                                        errors[`variants.${position}.barcode`]
                                    }
                                >
                                    <Input
                                        id={`variant-barcode-${position}`}
                                        value={row.barcode}
                                        onChange={(event) =>
                                            setRow(position, {
                                                barcode: event.target.value,
                                            })
                                        }
                                        inputMode="numeric"
                                        maxLength={64}
                                    />
                                </Field>
                                {branches.length > 1 && (
                                    <details className="sm:col-span-2">
                                        <summary className="cursor-pointer text-sm font-semibold">
                                            Harga per cabang (
                                            {
                                                Object.values(
                                                    row.branch_prices,
                                                ).filter(
                                                    (price) => price !== null,
                                                ).length
                                            }{' '}
                                            diatur)
                                        </summary>
                                        <div className="mt-3 grid gap-3 sm:grid-cols-2">
                                            {branches.map((branch) => (
                                                <Field
                                                    key={branch.id}
                                                    label={branch.name}
                                                    htmlFor={`price-${position}-${branch.id}`}
                                                    hint="Kosong = ikut harga jual"
                                                >
                                                    <MoneyInput
                                                        id={`price-${position}-${branch.id}`}
                                                        value={
                                                            row.branch_prices[
                                                                branch.id
                                                            ] ?? null
                                                        }
                                                        onValueChange={(
                                                            value,
                                                        ) =>
                                                            setRow(position, {
                                                                branch_prices: {
                                                                    ...row.branch_prices,
                                                                    [branch.id]:
                                                                        value,
                                                                },
                                                            })
                                                        }
                                                    />
                                                </Field>
                                            ))}
                                        </div>
                                        <InputError
                                            message={
                                                Object.entries(errors).find(
                                                    ([key]) =>
                                                        key.startsWith(
                                                            `variants.${position}.branch_prices`,
                                                        ),
                                                )?.[1]
                                            }
                                        />
                                    </details>
                                )}
                            </div>
                        ))}

                        {form.data.has_variants && (
                            <Button
                                type="button"
                                variant="outline"
                                className="justify-self-start"
                                onClick={() =>
                                    form.setData('variants', [
                                        ...form.data.variants,
                                        emptyRow(),
                                    ])
                                }
                            >
                                <Plus />
                                Tambah varian
                            </Button>
                        )}
                        <InputError message={form.errors.variants} />
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Pilihan tambahan</CardTitle>
                        <CardDescription>
                            Grup yang ditawarkan kasir saat produk ini dipilih,
                            mis. level gula atau extra shot. Grup dibuat di{' '}
                            <Link
                                href={settings()}
                                className="underline decoration-2 underline-offset-4"
                            >
                                Pengaturan katalog
                            </Link>
                            .
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="grid gap-2">
                        {modifierGroups.length === 0 ? (
                            <p className="text-sm text-muted-foreground">
                                Belum ada grup pilihan.
                            </p>
                        ) : (
                            modifierGroups.map((group) => (
                                <CheckRow
                                    key={group.id}
                                    checked={form.data.modifier_group_ids.includes(
                                        group.id,
                                    )}
                                    onChange={(checked) =>
                                        form.setData(
                                            'modifier_group_ids',
                                            checked
                                                ? [
                                                      ...form.data
                                                          .modifier_group_ids,
                                                      group.id,
                                                  ]
                                                : form.data.modifier_group_ids.filter(
                                                      (id) => id !== group.id,
                                                  ),
                                        )
                                    }
                                    label={group.name}
                                    description={group.rule}
                                />
                            ))
                        )}
                        <InputError
                            message={
                                errors.modifier_group_ids ??
                                Object.entries(errors).find(([key]) =>
                                    key.startsWith('modifier_group_ids.'),
                                )?.[1]
                            }
                        />
                    </CardContent>
                </Card>

                <div className="flex gap-2">
                    <Button disabled={form.processing}>
                        {form.processing && <Spinner />}
                        Simpan produk
                    </Button>
                    <Button asChild variant="outline">
                        <Link href={index()}>Batal</Link>
                    </Button>
                </div>
            </form>
        </>
    );
}

ProductForm.layout = {
    breadcrumbs: [{ title: 'Produk', href: index() }],
};

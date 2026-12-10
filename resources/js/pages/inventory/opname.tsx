import { Head, useForm } from '@inertiajs/react';
import { ClipboardCheck } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { EmptyState } from '@/components/empty-state';
import { Field } from '@/components/form-field';
import { QuantityInput } from '@/components/inventory/quantity-input';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';
import { firstError } from '@/lib/errors';
import { formatQuantity } from '@/lib/quantity';
import { cn } from '@/lib/utils';
import { index } from '@/routes/inventory';
import { create, store } from '@/routes/inventory/opname';

type Item = {
    id: string;
    name: string;
    unit_label: string;
    quantity: string;
};

type Props = {
    branch: { id: string; name: string } | null;
    items: Item[];
    history: {
        id: string;
        at: string;
        user: string;
        note: string | null;
        lines: number;
        changed: number;
    }[];
};

/**
 * Count sheet. Only the items that were counted are sent; each becomes the
 * new balance, the difference is recorded.
 */
export default function StockOpname({ branch, items, history }: Props) {
    const [counts, setCounts] = useState<Record<string, string>>({});
    const form = useForm({
        note: '',
        counts: [] as { inventory_item_id: string; counted: string }[],
    });

    const counted = Object.entries(counts).filter(([, value]) => value !== '');

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.transform((data) => ({
            ...data,
            counts: counted.map(([id, value]) => ({
                inventory_item_id: id,
                counted: value,
            })),
        }));
        form.post(store.url());
    };

    return (
        <>
            <Head title="Stok opname" />
            <div className="grid max-w-4xl gap-6 p-4 md:p-6">
                <PageHeader
                    title={
                        branch ? `Stok opname · ${branch.name}` : 'Stok opname'
                    }
                    description="Hitung barang di rak, isi jumlahnya. Barang yang dikosongkan tidak diubah. Selisih dengan catatan sistem dicatat sebagai pergerakan stok opname."
                />

                {items.length === 0 ? (
                    <EmptyState
                        icon={ClipboardCheck}
                        title="Belum ada barang stok"
                    />
                ) : (
                    <form onSubmit={submit} className="grid gap-4">
                        <Card className="gap-0 overflow-x-auto py-0">
                            <table className="w-full min-w-[36rem] text-sm">
                                <thead className="border-b-2 border-foreground bg-muted text-left">
                                    <tr>
                                        <th className="px-4 py-2.5 font-semibold">
                                            Barang
                                        </th>
                                        <th className="px-4 py-2.5 text-right font-semibold">
                                            Menurut sistem
                                        </th>
                                        <th className="w-44 px-4 py-2.5 font-semibold">
                                            Hasil hitung
                                        </th>
                                        <th className="px-4 py-2.5 text-right font-semibold">
                                            Selisih
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y-2 divide-foreground/10">
                                    {items.map((item) => {
                                        const value = counts[item.id] ?? '';
                                        const difference =
                                            value === ''
                                                ? null
                                                : Number(value) -
                                                  Number(item.quantity);

                                        return (
                                            <tr key={item.id}>
                                                <td className="px-4 py-2">
                                                    <label
                                                        htmlFor={`count-${item.id}`}
                                                    >
                                                        {item.name}
                                                    </label>
                                                </td>
                                                <td className="num px-4 py-2 text-right whitespace-nowrap">
                                                    {formatQuantity(
                                                        item.quantity,
                                                    )}{' '}
                                                    {item.unit_label}
                                                </td>
                                                <td className="px-4 py-2">
                                                    <QuantityInput
                                                        id={`count-${item.id}`}
                                                        value=""
                                                        onValueChange={(next) =>
                                                            setCounts(
                                                                (current) => ({
                                                                    ...current,
                                                                    [item.id]:
                                                                        next,
                                                                }),
                                                            )
                                                        }
                                                        placeholder={
                                                            item.unit_label
                                                        }
                                                    />
                                                </td>
                                                <td
                                                    className={cn(
                                                        'num px-4 py-2 text-right font-semibold whitespace-nowrap',
                                                        difference !== null &&
                                                            difference < 0 &&
                                                            'text-destructive',
                                                    )}
                                                >
                                                    {difference === null
                                                        ? '—'
                                                        : `${difference > 0 ? '+' : ''}${formatQuantity(
                                                              Math.round(
                                                                  difference *
                                                                      1000,
                                                              ) / 1000,
                                                          )}`}
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </Card>

                        <Field
                            label="Catatan (opsional)"
                            htmlFor="opname-note"
                            error={form.errors.note}
                        >
                            <Textarea
                                id="opname-note"
                                value={form.data.note}
                                onChange={(event) =>
                                    form.setData('note', event.target.value)
                                }
                                maxLength={500}
                                rows={2}
                                placeholder="mis. Opname akhir bulan"
                            />
                        </Field>
                        {Object.keys(form.errors).some((key) =>
                            key.startsWith('counts'),
                        ) && (
                            <p className="text-sm text-destructive">
                                {firstError(form.errors)}
                            </p>
                        )}
                        <div className="flex items-center justify-end gap-3">
                            <p className="text-sm text-muted-foreground">
                                {counted.length} barang dihitung
                            </p>
                            <Button
                                disabled={
                                    counted.length === 0 || form.processing
                                }
                            >
                                {form.processing ? (
                                    <Spinner />
                                ) : (
                                    <ClipboardCheck />
                                )}
                                Simpan stok opname
                            </Button>
                        </div>
                    </form>
                )}

                {history.length > 0 && (
                    <Card>
                        <CardHeader>
                            <CardTitle>Stok opname sebelumnya</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <ul className="grid gap-2 text-sm">
                                {history.map((entry) => (
                                    <li
                                        key={entry.id}
                                        className="num flex flex-wrap justify-between gap-2"
                                    >
                                        <span>
                                            {entry.at} · {entry.user}
                                            {entry.note && ` · ${entry.note}`}
                                        </span>
                                        <span className="text-muted-foreground">
                                            {entry.lines} dihitung,{' '}
                                            {entry.changed} berubah
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        </CardContent>
                    </Card>
                )}
            </div>
        </>
    );
}

StockOpname.layout = {
    breadcrumbs: [
        { title: 'Stok', href: index() },
        { title: 'Stok opname', href: create() },
    ],
};

import { Head, useForm } from '@inertiajs/react';
import { ArrowRightLeft, Send } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { EmptyState } from '@/components/empty-state';
import { Field } from '@/components/form-field';
import { QuantityInput } from '@/components/inventory/quantity-input';
import { NativeSelect } from '@/components/native-select';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { formatQuantity } from '@/lib/quantity';
import { cn } from '@/lib/utils';
import { index as inventory } from '@/routes/inventory';
import { create, index, store } from '@/routes/inventory/transfers';

type Item = {
    id: string;
    name: string;
    unit_label: string;
    quantity: string;
};

type Props = {
    branch: { id: string; name: string } | null;
    destinations: { id: string; name: string }[];
    items: Item[];
};

/**
 * Send sheet: only items with a quantity filled in are sent.
 */
export default function CreateTransfer({ branch, destinations, items }: Props) {
    const [quantities, setQuantities] = useState<Record<string, string>>({});
    const form = useForm({
        to_branch_id: destinations.length === 1 ? destinations[0].id : '',
        note: '',
        lines: [] as { inventory_item_id: string; quantity: string }[],
    });

    const sending = Object.entries(quantities).filter(
        ([, value]) => value !== '' && Number(value) > 0,
    );
    const available = items.filter((item) => Number(item.quantity) > 0);

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.transform((data) => ({
            ...data,
            lines: sending.map(([id, quantity]) => ({
                inventory_item_id: id,
                quantity,
            })),
        }));
        form.post(store.url());
    };

    // Errors not shown next to a field or a row.
    const general = Object.entries(form.errors).find(
        ([key]) =>
            !key.startsWith('lines.') &&
            key !== 'to_branch_id' &&
            key !== 'note',
    )?.[1];

    const errorFor = (id: string) => {
        const index = sending.findIndex(([itemId]) => itemId === id);

        return (
            form.errors[`lines.${id}` as keyof typeof form.errors] ??
            form.errors[`lines.${index}.quantity` as keyof typeof form.errors]
        );
    };

    return (
        <>
            <Head title="Kirim stok" />
            <div className="grid max-w-4xl gap-6 p-4 md:p-6">
                <PageHeader
                    title={
                        branch ? `Kirim stok dari ${branch.name}` : 'Kirim stok'
                    }
                    description="Stok langsung berkurang di cabang ini dan dianggap dalam perjalanan sampai cabang tujuan menerimanya."
                />

                {destinations.length === 0 ? (
                    <EmptyState
                        icon={ArrowRightLeft}
                        title="Tidak ada cabang tujuan"
                        description="Transfer butuh minimal dua cabang aktif."
                    />
                ) : available.length === 0 ? (
                    <EmptyState
                        icon={ArrowRightLeft}
                        title="Tidak ada stok untuk dikirim"
                        description="Semua barang di cabang ini kosong."
                    />
                ) : (
                    <form onSubmit={submit} className="grid gap-4">
                        <Card>
                            <CardContent className="grid gap-4 sm:grid-cols-2">
                                <Field
                                    label="Cabang tujuan"
                                    htmlFor="transfer-to"
                                    error={form.errors.to_branch_id}
                                >
                                    <NativeSelect
                                        id="transfer-to"
                                        value={form.data.to_branch_id}
                                        onChange={(event) =>
                                            form.setData(
                                                'to_branch_id',
                                                event.target.value,
                                            )
                                        }
                                        required
                                    >
                                        <option value="">Pilih cabang</option>
                                        {destinations.map((destination) => (
                                            <option
                                                key={destination.id}
                                                value={destination.id}
                                            >
                                                {destination.name}
                                            </option>
                                        ))}
                                    </NativeSelect>
                                </Field>
                                <Field
                                    label="Catatan (opsional)"
                                    htmlFor="transfer-note"
                                    error={form.errors.note}
                                >
                                    <Input
                                        id="transfer-note"
                                        value={form.data.note}
                                        onChange={(event) =>
                                            form.setData(
                                                'note',
                                                event.target.value,
                                            )
                                        }
                                        maxLength={500}
                                        placeholder="mis. dibawa kurir sore ini"
                                    />
                                </Field>
                            </CardContent>
                        </Card>

                        <Card className="gap-0 overflow-x-auto py-0">
                            <table className="w-full min-w-[32rem] text-sm">
                                <thead className="border-b-2 border-foreground bg-muted text-left">
                                    <tr>
                                        <th className="px-4 py-2.5 font-semibold">
                                            Barang
                                        </th>
                                        <th className="px-4 py-2.5 text-right font-semibold">
                                            Stok di sini
                                        </th>
                                        <th className="w-44 px-4 py-2.5 font-semibold">
                                            Kirim
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y-2 divide-foreground/10">
                                    {available.map((item) => {
                                        const value = quantities[item.id] ?? '';
                                        const tooMuch =
                                            value !== '' &&
                                            Number(value) >
                                                Number(item.quantity);
                                        const error = errorFor(item.id);

                                        return (
                                            <tr key={item.id}>
                                                <td className="px-4 py-2">
                                                    <label
                                                        htmlFor={`send-${item.id}`}
                                                    >
                                                        {item.name}
                                                    </label>
                                                    {error && (
                                                        <p className="text-xs text-destructive">
                                                            {error}
                                                        </p>
                                                    )}
                                                </td>
                                                <td className="num px-4 py-2 text-right whitespace-nowrap">
                                                    {formatQuantity(
                                                        item.quantity,
                                                    )}{' '}
                                                    {item.unit_label}
                                                </td>
                                                <td className="px-4 py-2">
                                                    <QuantityInput
                                                        id={`send-${item.id}`}
                                                        value=""
                                                        onValueChange={(next) =>
                                                            setQuantities(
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
                                                        aria-invalid={tooMuch}
                                                        className={cn(
                                                            tooMuch &&
                                                                'border-destructive',
                                                        )}
                                                    />
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </Card>

                        {general && (
                            <p className="text-sm text-destructive">
                                {general}
                            </p>
                        )}

                        <div className="flex items-center justify-end gap-3">
                            <p className="text-sm text-muted-foreground">
                                {sending.length} barang dikirim
                            </p>
                            <Button
                                disabled={
                                    sending.length === 0 || form.processing
                                }
                            >
                                {form.processing ? <Spinner /> : <Send />}
                                Kirim
                            </Button>
                        </div>
                    </form>
                )}
            </div>
        </>
    );
}

CreateTransfer.layout = {
    breadcrumbs: [
        { title: 'Stok', href: inventory() },
        { title: 'Transfer', href: index() },
        { title: 'Kirim stok', href: create() },
    ],
};

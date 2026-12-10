import { router, useForm } from '@inertiajs/react';
import { BadgePercent, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { CheckRow } from '@/components/check-row';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { EmptyState } from '@/components/empty-state';
import { Field } from '@/components/form-field';
import { MoneyInput } from '@/components/money-input';
import { NativeSelect } from '@/components/native-select';
import { Badge } from '@/components/ui/badge';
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
import {
    formatPercentInput,
    formatRupiah,
    parsePercentToBp,
} from '@/lib/money';
import * as routes from '@/routes/catalog/discounts';

export type Discount = {
    id: string;
    name: string;
    type: 'percent' | 'fixed';
    value: number;
    min_subtotal: number;
    is_active: boolean;
    label: string;
    starts_at: string | null;
    ends_at: string | null;
};

function DiscountDialog({
    discount,
    onClose,
}: {
    discount: Discount | null;
    onClose: () => void;
}) {
    const form = useForm({
        name: discount?.name ?? '',
        type: discount?.type ?? ('percent' as 'percent' | 'fixed'),
        percent:
            discount?.type === 'percent'
                ? formatPercentInput(discount.value)
                : '',
        amount: discount?.type === 'fixed' ? discount.value : 0,
        min_subtotal: discount?.min_subtotal ?? 0,
        is_active: discount?.is_active ?? true,
        starts_at: discount?.starts_at ?? '',
        ends_at: discount?.ends_at ?? '',
    });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.transform(({ percent, amount, ...data }) => ({
            ...data,
            value: data.type === 'percent' ? parsePercentToBp(percent) : amount,
            starts_at: data.starts_at || null,
            ends_at: data.ends_at || null,
        }));
        const options = { preserveScroll: true, onSuccess: onClose };

        if (discount) {
            form.put(routes.update.url(discount.id), options);
        } else {
            form.post(routes.store.url(), options);
        }
    };

    const errors = form.errors as Record<string, string | undefined>;

    return (
        <Dialog open onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
                <form onSubmit={submit} className="grid gap-5">
                    <DialogHeader>
                        <DialogTitle>
                            {discount ? 'Ubah diskon' : 'Tambah diskon'}
                        </DialogTitle>
                        <DialogDescription>
                            Diskon untuk seluruh transaksi, dipilih kasir yang
                            punya izin memberi diskon.
                        </DialogDescription>
                    </DialogHeader>

                    <Field
                        label="Nama"
                        htmlFor="discount-name"
                        error={form.errors.name}
                    >
                        <Input
                            id="discount-name"
                            value={form.data.name}
                            onChange={(event) =>
                                form.setData('name', event.target.value)
                            }
                            maxLength={60}
                            placeholder="mis. Promo Pagi"
                            autoFocus
                        />
                    </Field>

                    <div className="grid grid-cols-2 gap-3">
                        <Field label="Jenis" htmlFor="discount-type">
                            <NativeSelect
                                id="discount-type"
                                value={form.data.type}
                                onChange={(event) =>
                                    form.setData(
                                        'type',
                                        event.target.value as
                                            | 'percent'
                                            | 'fixed',
                                    )
                                }
                            >
                                <option value="percent">Persen</option>
                                <option value="fixed">Nominal</option>
                            </NativeSelect>
                        </Field>
                        {form.data.type === 'percent' ? (
                            <Field
                                label="Persen (%)"
                                htmlFor="discount-percent"
                                error={errors.value}
                            >
                                <Input
                                    id="discount-percent"
                                    inputMode="decimal"
                                    className="num"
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
                                />
                            </Field>
                        ) : (
                            <Field
                                label="Potongan"
                                htmlFor="discount-amount"
                                error={errors.value}
                            >
                                <MoneyInput
                                    id="discount-amount"
                                    value={form.data.amount}
                                    onValueChange={(value) =>
                                        form.setData('amount', value)
                                    }
                                />
                            </Field>
                        )}
                    </div>

                    <Field
                        label="Minimal belanja"
                        htmlFor="discount-min"
                        error={form.errors.min_subtotal}
                        hint="Subtotal sebelum pajak. Isi 0 jika tanpa minimal."
                    >
                        <MoneyInput
                            id="discount-min"
                            value={form.data.min_subtotal}
                            onValueChange={(value) =>
                                form.setData('min_subtotal', value)
                            }
                        />
                    </Field>

                    <div className="grid grid-cols-2 gap-3">
                        <Field
                            label="Mulai (opsional)"
                            htmlFor="discount-start"
                            error={form.errors.starts_at}
                        >
                            <Input
                                id="discount-start"
                                type="datetime-local"
                                value={form.data.starts_at}
                                onChange={(event) =>
                                    form.setData(
                                        'starts_at',
                                        event.target.value,
                                    )
                                }
                            />
                        </Field>
                        <Field
                            label="Selesai (opsional)"
                            htmlFor="discount-end"
                            error={form.errors.ends_at}
                        >
                            <Input
                                id="discount-end"
                                type="datetime-local"
                                value={form.data.ends_at}
                                onChange={(event) =>
                                    form.setData('ends_at', event.target.value)
                                }
                            />
                        </Field>
                    </div>

                    <CheckRow
                        checked={form.data.is_active}
                        onChange={(checked) =>
                            form.setData('is_active', checked)
                        }
                        label="Aktif"
                        description="Diskon nonaktif tidak muncul di kasir."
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

export function DiscountsCard({
    discounts,
    canManage,
}: {
    discounts: Discount[];
    canManage: boolean;
}) {
    const [editing, setEditing] = useState<Discount | 'new' | null>(null);
    const [removing, setRemoving] = useState<Discount | null>(null);
    const [error, setError] = useState<string>();
    const [processing, setProcessing] = useState(false);

    return (
        <Card>
            <CardHeader className="flex-row items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                    <BadgePercent className="size-5" />
                    Diskon
                </CardTitle>
                {canManage && (
                    <Button size="sm" onClick={() => setEditing('new')}>
                        <Plus />
                        Tambah
                    </Button>
                )}
            </CardHeader>
            <CardContent>
                {discounts.length === 0 ? (
                    <EmptyState
                        icon={BadgePercent}
                        title="Belum ada diskon"
                        description="Siapkan diskon di sini; kasir hanya bisa memilih dari daftar ini."
                    />
                ) : (
                    <ul className="divide-y-2 divide-foreground/10">
                        {discounts.map((discount) => (
                            <li
                                key={discount.id}
                                className="flex items-center justify-between gap-3 py-2.5"
                            >
                                <div className="min-w-0">
                                    <p className="flex flex-wrap items-center gap-2 font-semibold">
                                        {discount.label}
                                        {!discount.is_active && (
                                            <Badge variant="secondary">
                                                Nonaktif
                                            </Badge>
                                        )}
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        {discount.min_subtotal > 0
                                            ? `Min. belanja ${formatRupiah(discount.min_subtotal)}`
                                            : 'Tanpa minimal belanja'}
                                        {discount.starts_at || discount.ends_at
                                            ? ` · ${discount.starts_at?.replace('T', ' ') ?? '…'} s.d. ${discount.ends_at?.replace('T', ' ') ?? '…'}`
                                            : ''}
                                    </p>
                                </div>
                                {canManage && (
                                    <div className="flex gap-1">
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className="size-8"
                                            aria-label={`Ubah ${discount.name}`}
                                            onClick={() => setEditing(discount)}
                                        >
                                            <Pencil />
                                        </Button>
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className="size-8"
                                            aria-label={`Hapus ${discount.name}`}
                                            onClick={() => {
                                                setError(undefined);
                                                setRemoving(discount);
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

            {editing && (
                <DiscountDialog
                    discount={editing === 'new' ? null : editing}
                    onClose={() => setEditing(null)}
                />
            )}

            <ConfirmDialog
                open={removing !== null}
                onOpenChange={(open) => !open && setRemoving(null)}
                title={`Hapus ${removing?.name ?? ''}?`}
                description="Transaksi lama tetap menyimpan diskon yang dipakai."
                confirmLabel="Hapus"
                processing={processing}
                error={error}
                onConfirm={() =>
                    removing &&
                    router.delete(routes.destroy.url(removing.id), {
                        preserveScroll: true,
                        onStart: () => setProcessing(true),
                        onFinish: () => setProcessing(false),
                        onSuccess: () => setRemoving(null),
                        onError: (errors) => setError(firstError(errors)),
                    })
                }
            />
        </Card>
    );
}

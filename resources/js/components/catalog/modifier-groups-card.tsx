import { router, useForm } from '@inertiajs/react';
import { ListPlus, Pencil, Plus, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { EmptyState } from '@/components/empty-state';
import { Field } from '@/components/form-field';
import InputError from '@/components/input-error';
import { MoneyInput } from '@/components/money-input';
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
import { formatNumber } from '@/lib/money';
import * as routes from '@/routes/catalog/modifier-groups';

export type ModifierGroup = {
    id: string;
    name: string;
    min_select: number;
    max_select: number;
    rule: string;
    products_count: number;
    options: { id: string; name: string; price_delta: number }[];
};

type OptionRow = { id: string | null; name: string; price_delta: number };

function GroupDialog({
    group,
    onClose,
}: {
    group: ModifierGroup | null;
    onClose: () => void;
}) {
    const form = useForm<{
        name: string;
        min_select: number;
        max_select: number;
        options: OptionRow[];
    }>({
        name: group?.name ?? '',
        min_select: group?.min_select ?? 0,
        max_select: group?.max_select ?? 1,
        options: group?.options.map((option) => ({ ...option })) ?? [
            { id: null, name: '', price_delta: 0 },
        ],
    });

    const setOption = (index: number, patch: Partial<OptionRow>) =>
        form.setData(
            'options',
            form.data.options.map((option, i) =>
                i === index ? { ...option, ...patch } : option,
            ),
        );

    const submit = (event: FormEvent) => {
        event.preventDefault();
        const options = { preserveScroll: true, onSuccess: onClose };

        if (group) {
            form.put(routes.update.url(group.id), options);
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
                            {group
                                ? 'Ubah grup pilihan'
                                : 'Tambah grup pilihan'}
                        </DialogTitle>
                        <DialogDescription>
                            Mis. "Gula" (pilih 1: normal, sedikit, tanpa) atau
                            "Tambahan" (opsional: extra shot +5.000).
                        </DialogDescription>
                    </DialogHeader>

                    <Field
                        label="Nama grup"
                        htmlFor="group-name"
                        error={form.errors.name}
                    >
                        <Input
                            id="group-name"
                            value={form.data.name}
                            onChange={(event) =>
                                form.setData('name', event.target.value)
                            }
                            maxLength={60}
                            autoFocus
                        />
                    </Field>

                    <div className="grid grid-cols-2 gap-3">
                        <Field
                            label="Minimal dipilih"
                            htmlFor="group-min"
                            error={form.errors.min_select}
                            hint="0 = opsional"
                        >
                            <Input
                                id="group-min"
                                type="number"
                                min={0}
                                value={form.data.min_select}
                                onChange={(event) =>
                                    form.setData(
                                        'min_select',
                                        Number(event.target.value),
                                    )
                                }
                            />
                        </Field>
                        <Field
                            label="Maksimal dipilih"
                            htmlFor="group-max"
                            error={form.errors.max_select}
                        >
                            <Input
                                id="group-max"
                                type="number"
                                min={1}
                                value={form.data.max_select}
                                onChange={(event) =>
                                    form.setData(
                                        'max_select',
                                        Number(event.target.value),
                                    )
                                }
                            />
                        </Field>
                    </div>

                    <div className="grid gap-2">
                        <p className="text-sm font-semibold">Pilihan</p>
                        {form.data.options.map((option, index) => (
                            <div
                                key={option.id ?? index}
                                className="grid gap-1"
                            >
                                <div className="flex gap-2">
                                    <Input
                                        aria-label={`Nama pilihan ${index + 1}`}
                                        placeholder="Nama pilihan"
                                        value={option.name}
                                        maxLength={60}
                                        onChange={(event) =>
                                            setOption(index, {
                                                name: event.target.value,
                                            })
                                        }
                                    />
                                    <MoneyInput
                                        aria-label={`Tambahan harga ${index + 1}`}
                                        className="w-32"
                                        value={option.price_delta}
                                        onValueChange={(value) =>
                                            setOption(index, {
                                                price_delta: value,
                                            })
                                        }
                                    />
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        aria-label="Hapus pilihan"
                                        disabled={
                                            form.data.options.length === 1
                                        }
                                        onClick={() =>
                                            form.setData(
                                                'options',
                                                form.data.options.filter(
                                                    (_, i) => i !== index,
                                                ),
                                            )
                                        }
                                    >
                                        <X />
                                    </Button>
                                </div>
                                <InputError
                                    message={
                                        errors[`options.${index}.name`] ??
                                        errors[`options.${index}.price_delta`]
                                    }
                                />
                            </div>
                        ))}
                        <InputError message={errors.options} />
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="justify-self-start"
                            onClick={() =>
                                form.setData('options', [
                                    ...form.data.options,
                                    { id: null, name: '', price_delta: 0 },
                                ])
                            }
                        >
                            <Plus />
                            Tambah pilihan
                        </Button>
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

/**
 * Modifier groups ("Gula", "Tambahan") shared by products.
 */
export function ModifierGroupsCard({
    groups,
    canManage,
}: {
    groups: ModifierGroup[];
    canManage: boolean;
}) {
    const [editing, setEditing] = useState<ModifierGroup | 'new' | null>(null);
    const [removing, setRemoving] = useState<ModifierGroup | null>(null);
    const [error, setError] = useState<string>();
    const [processing, setProcessing] = useState(false);

    return (
        <Card>
            <CardHeader className="flex-row items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                    <ListPlus className="size-5" />
                    Pilihan tambahan
                </CardTitle>
                {canManage && (
                    <Button size="sm" onClick={() => setEditing('new')}>
                        <Plus />
                        Tambah
                    </Button>
                )}
            </CardHeader>
            <CardContent>
                {groups.length === 0 ? (
                    <EmptyState
                        icon={ListPlus}
                        title="Belum ada grup pilihan"
                        description="Mis. level gula, ukuran es, atau topping. Pasang grup ke produk di halaman ubah produk."
                    />
                ) : (
                    <ul className="divide-y-2 divide-foreground/10">
                        {groups.map((group) => (
                            <li
                                key={group.id}
                                className="flex items-center justify-between gap-3 py-2.5"
                            >
                                <div className="min-w-0">
                                    <p className="font-semibold">
                                        {group.name}{' '}
                                        <span className="text-xs font-normal text-muted-foreground">
                                            · {group.rule} ·{' '}
                                            {group.products_count} produk
                                        </span>
                                    </p>
                                    <p className="truncate text-xs text-muted-foreground">
                                        {group.options
                                            .map((option) =>
                                                option.price_delta > 0
                                                    ? `${option.name} +${formatNumber(option.price_delta)}`
                                                    : option.name,
                                            )
                                            .join(', ')}
                                    </p>
                                </div>
                                {canManage && (
                                    <div className="flex gap-1">
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className="size-8"
                                            aria-label={`Ubah ${group.name}`}
                                            onClick={() => setEditing(group)}
                                        >
                                            <Pencil />
                                        </Button>
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className="size-8"
                                            aria-label={`Hapus ${group.name}`}
                                            onClick={() => {
                                                setError(undefined);
                                                setRemoving(group);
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
                <GroupDialog
                    group={editing === 'new' ? null : editing}
                    onClose={() => setEditing(null)}
                />
            )}

            <ConfirmDialog
                open={removing !== null}
                onOpenChange={(open) => !open && setRemoving(null)}
                title={`Hapus ${removing?.name ?? ''}?`}
                description="Grup dilepas dari semua produk. Transaksi lama tetap menyimpan pilihannya."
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

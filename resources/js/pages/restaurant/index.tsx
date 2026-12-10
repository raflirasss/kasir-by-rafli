import { Head, Link, router, useForm } from '@inertiajs/react';
import {
    MonitorPlay,
    Pencil,
    Plus,
    QrCode,
    RefreshCw,
    Trash2,
    UtensilsCrossed,
} from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { CheckRow } from '@/components/check-row';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { EmptyState } from '@/components/empty-state';
import { Field } from '@/components/form-field';
import { NativeSelect } from '@/components/native-select';
import { PageHeader } from '@/components/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import {
    Dialog,
    DialogContent,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { firstError } from '@/lib/errors';
import { index, qr, settings as saveSettings } from '@/routes/restaurant';
import { rotate as rotateDisplay } from '@/routes/restaurant/queue-display';
import { destroy, rotate, store, update } from '@/routes/restaurant/tables';

type Table = {
    id: string;
    name: string;
    area: string | null;
    seats: number;
    is_active: boolean;
    qr_rotated_at: string | null;
};

type Props = {
    branch: { id: string; name: string };
    settings: {
        kitchen_enabled: boolean;
        queue_enabled: boolean;
        queue_reset: 'daily' | 'shift';
        qr_ordering_enabled: boolean;
    };
    tables: Table[];
    queue_display_url: string | null;
};

export default function Restaurant({
    branch,
    settings,
    tables,
    queue_display_url,
}: Props) {
    const form = useForm(settings);
    const [editing, setEditing] = useState<Table | 'new' | null>(null);
    const [removing, setRemoving] = useState<Table | null>(null);
    const [removeBusy, setRemoveBusy] = useState(false);
    const [removeError, setRemoveError] = useState<string>();
    const [rotating, setRotating] = useState<Table | null>(null);
    const [rotateBusy, setRotateBusy] = useState(false);
    const [rotatingDisplay, setRotatingDisplay] = useState(false);

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.put(saveSettings.url(), { preserveScroll: true });
    };

    const remove = () => {
        if (!removing) {
            return;
        }

        router.delete(destroy.url(removing.id), {
            preserveScroll: true,
            onStart: () => setRemoveBusy(true),
            onFinish: () => setRemoveBusy(false),
            onSuccess: () => setRemoving(null),
            onError: (errors) => setRemoveError(firstError(errors)),
        });
    };

    const rotateQr = () => {
        if (!rotating) {
            return;
        }

        router.post(
            rotate.url(rotating.id),
            {},
            {
                preserveScroll: true,
                onStart: () => setRotateBusy(true),
                onFinish: () => setRotateBusy(false),
                onSuccess: () => setRotating(null),
            },
        );
    };

    return (
        <>
            <Head title="Meja & dapur" />
            <div className="grid max-w-4xl gap-6 p-4 md:p-6">
                <PageHeader
                    title={`Meja & dapur · ${branch.name}`}
                    description="Pengaturan ini berlaku untuk cabang yang sedang aktif."
                />

                <Card>
                    <CardHeader>
                        <CardTitle>Pesanan</CardTitle>
                        <CardDescription>
                            Kasir selalu bisa memilih bawa pulang atau makan di
                            tempat; meja muncul jika cabang punya meja.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={submit} className="grid gap-3">
                            <CheckRow
                                checked={form.data.kitchen_enabled}
                                onChange={(checked) =>
                                    form.setData('kitchen_enabled', checked)
                                }
                                label="Layar dapur"
                                description="Setiap transaksi yang berisi produk 'Kirim ke dapur' muncul di halaman Dapur."
                            />
                            <CheckRow
                                checked={form.data.queue_enabled}
                                onChange={(checked) =>
                                    form.setData('queue_enabled', checked)
                                }
                                label="Nomor antrian"
                                description="Dicetak besar di struk dan ditampilkan di layar dapur."
                            />
                            <CheckRow
                                checked={form.data.qr_ordering_enabled}
                                onChange={(checked) =>
                                    form.setData('qr_ordering_enabled', checked)
                                }
                                label="Pesan lewat QR meja"
                                description="Tamu memindai QR di meja, memilih menu, lalu kasir mengonfirmasi. Pembayaran tetap di kasir."
                            />
                            {form.data.queue_enabled && (
                                <Field
                                    label="Nomor antrian mulai dari 1 lagi"
                                    htmlFor="queue-reset"
                                    error={form.errors.queue_reset}
                                >
                                    <NativeSelect
                                        id="queue-reset"
                                        value={form.data.queue_reset}
                                        onChange={(event) =>
                                            form.setData(
                                                'queue_reset',
                                                event.target.value as
                                                    | 'daily'
                                                    | 'shift',
                                            )
                                        }
                                    >
                                        <option value="daily">
                                            Setiap hari
                                        </option>
                                        <option value="shift">
                                            Setiap shift kasir
                                        </option>
                                    </NativeSelect>
                                </Field>
                            )}
                            <div className="flex justify-end">
                                <Button
                                    disabled={form.processing || !form.isDirty}
                                >
                                    {form.processing && <Spinner />}
                                    Simpan pengaturan
                                </Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>

                {queue_display_url && (
                    <Card>
                        <CardHeader>
                            <CardTitle>Layar antrian</CardTitle>
                            <CardDescription>
                                Buka link ini di TV atau tablet yang menghadap
                                pelanggan. Hanya nomor antrian yang tampil.
                                Jangan bagikan link ini; ganti jika bocor.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="flex flex-wrap items-center gap-2">
                            <Button asChild variant="outline">
                                <a
                                    href={queue_display_url}
                                    target="_blank"
                                    rel="noreferrer"
                                    data-test="queue-display-link"
                                >
                                    <MonitorPlay />
                                    Buka layar antrian
                                </a>
                            </Button>
                            <Button
                                variant="ghost"
                                onClick={() => setRotatingDisplay(true)}
                            >
                                <RefreshCw />
                                Ganti link
                            </Button>
                        </CardContent>
                    </Card>
                )}

                <Card>
                    <CardHeader className="flex flex-row items-start justify-between gap-3">
                        <div>
                            <CardTitle>Meja</CardTitle>
                            <CardDescription>
                                Dipilih kasir untuk pesanan makan di tempat.
                            </CardDescription>
                        </div>
                        <div className="flex flex-wrap justify-end gap-2">
                            {tables.length > 0 && (
                                <Button asChild size="sm" variant="outline">
                                    <Link href={qr()}>
                                        <QrCode />
                                        Cetak QR meja
                                    </Link>
                                </Button>
                            )}
                            <Button size="sm" onClick={() => setEditing('new')}>
                                <Plus />
                                Tambah meja
                            </Button>
                        </div>
                    </CardHeader>
                    <CardContent>
                        {tables.length === 0 ? (
                            <EmptyState
                                icon={UtensilsCrossed}
                                title="Belum ada meja"
                            />
                        ) : (
                            <ul className="grid gap-2 sm:grid-cols-2">
                                {tables.map((table) => (
                                    <li
                                        key={table.id}
                                        className="flex items-center justify-between gap-2 rounded-md border-2 border-foreground px-3 py-2"
                                    >
                                        <div className="min-w-0">
                                            <p className="font-semibold">
                                                {table.name}{' '}
                                                {!table.is_active && (
                                                    <Badge variant="muted">
                                                        Tidak dipakai
                                                    </Badge>
                                                )}
                                            </p>
                                            <p className="text-xs text-muted-foreground">
                                                {[
                                                    table.area,
                                                    `${table.seats} kursi`,
                                                ]
                                                    .filter(Boolean)
                                                    .join(' · ')}
                                            </p>
                                        </div>
                                        <div className="flex gap-1">
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                aria-label={`Ganti QR meja ${table.name}`}
                                                title="Ganti QR (kode lama tidak berlaku)"
                                                onClick={() =>
                                                    setRotating(table)
                                                }
                                            >
                                                <RefreshCw />
                                            </Button>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                aria-label={`Ubah meja ${table.name}`}
                                                onClick={() =>
                                                    setEditing(table)
                                                }
                                            >
                                                <Pencil />
                                            </Button>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                aria-label={`Hapus meja ${table.name}`}
                                                onClick={() => {
                                                    setRemoveError(undefined);
                                                    setRemoving(table);
                                                }}
                                            >
                                                <Trash2 />
                                            </Button>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </CardContent>
                </Card>
            </div>

            {editing && (
                <TableDialog
                    table={editing === 'new' ? null : editing}
                    onClose={() => setEditing(null)}
                />
            )}
            <ConfirmDialog
                open={rotatingDisplay}
                onOpenChange={setRotatingDisplay}
                title="Ganti link layar antrian?"
                description="Layar yang membuka link lama berhenti diperbarui. Buka link baru di layar setelahnya."
                confirmLabel="Ganti link"
                processing={rotateBusy}
                onConfirm={() =>
                    router.post(
                        rotateDisplay.url(),
                        {},
                        {
                            preserveScroll: true,
                            onStart: () => setRotateBusy(true),
                            onFinish: () => setRotateBusy(false),
                            onSuccess: () => setRotatingDisplay(false),
                        },
                    )
                }
            />
            <ConfirmDialog
                open={rotating !== null}
                onOpenChange={(open) => !open && setRotating(null)}
                title={`Ganti QR meja ${rotating?.name ?? ''}?`}
                description="QR yang sudah dicetak untuk meja ini tidak bisa dipakai lagi. Cetak QR yang baru setelahnya."
                confirmLabel="Ganti QR"
                processing={rotateBusy}
                onConfirm={rotateQr}
            />
            <ConfirmDialog
                open={removing !== null}
                onOpenChange={(open) => !open && setRemoving(null)}
                title={`Hapus meja ${removing?.name ?? ''}?`}
                description="Meja tidak bisa dipilih lagi. Transaksi lama tetap menyimpan nama mejanya."
                confirmLabel="Hapus meja"
                processing={removeBusy}
                error={removeError}
                onConfirm={remove}
            />
        </>
    );
}

function TableDialog({
    table,
    onClose,
}: {
    table: Table | null;
    onClose: () => void;
}) {
    const form = useForm({
        name: table?.name ?? '',
        area: table?.area ?? '',
        seats: table?.seats ?? 2,
        is_active: table?.is_active ?? true,
    });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        const options = { preserveScroll: true, onSuccess: onClose };

        if (table) {
            form.patch(update.url(table.id), options);
        } else {
            form.post(store.url(), options);
        }
    };

    return (
        <Dialog open onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="sm:max-w-md">
                <form onSubmit={submit} className="grid gap-4">
                    <DialogHeader>
                        <DialogTitle>
                            {table ? 'Ubah meja' : 'Tambah meja'}
                        </DialogTitle>
                    </DialogHeader>
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Field
                            label="Nama meja"
                            htmlFor="table-name"
                            error={form.errors.name}
                        >
                            <Input
                                id="table-name"
                                value={form.data.name}
                                onChange={(event) =>
                                    form.setData('name', event.target.value)
                                }
                                maxLength={32}
                                placeholder="mis. A1"
                                required
                                autoFocus
                            />
                        </Field>
                        <Field
                            label="Jumlah kursi"
                            htmlFor="table-seats"
                            error={form.errors.seats}
                        >
                            <Input
                                id="table-seats"
                                type="number"
                                min={1}
                                max={99}
                                value={form.data.seats}
                                onChange={(event) =>
                                    form.setData(
                                        'seats',
                                        Number(event.target.value),
                                    )
                                }
                                className="num"
                                required
                            />
                        </Field>
                    </div>
                    <Field
                        label="Area (opsional)"
                        htmlFor="table-area"
                        error={form.errors.area}
                    >
                        <Input
                            id="table-area"
                            value={form.data.area}
                            onChange={(event) =>
                                form.setData('area', event.target.value)
                            }
                            maxLength={48}
                            placeholder="mis. Teras, Lantai 2"
                        />
                    </Field>
                    <CheckRow
                        checked={form.data.is_active}
                        onChange={(checked) =>
                            form.setData('is_active', checked)
                        }
                        label="Dipakai"
                        description="Meja yang tidak dipakai tidak muncul di kasir."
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

Restaurant.layout = {
    breadcrumbs: [{ title: 'Meja & dapur', href: index() }],
};

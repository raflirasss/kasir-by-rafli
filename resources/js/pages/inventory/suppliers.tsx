import { Head, router, useForm } from '@inertiajs/react';
import { Archive, Pencil, Plus, Truck } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { EmptyState } from '@/components/empty-state';
import { Field } from '@/components/form-field';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
    Dialog,
    DialogContent,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';
import { firstError } from '@/lib/errors';
import { index as inventory } from '@/routes/inventory';
import { index as purchases } from '@/routes/inventory/purchases';
import { destroy, index, store, update } from '@/routes/inventory/suppliers';

type Supplier = {
    id: string;
    name: string;
    contact_name: string | null;
    phone: string | null;
    email: string | null;
    address: string | null;
    note: string | null;
    orders: number;
};

export default function Suppliers({ suppliers }: { suppliers: Supplier[] }) {
    const [editing, setEditing] = useState<Supplier | 'new' | null>(null);
    const [archiving, setArchiving] = useState<Supplier | null>(null);
    const [archiveError, setArchiveError] = useState<string>();
    const [archiveBusy, setArchiveBusy] = useState(false);

    const archive = () => {
        if (!archiving) {
            return;
        }

        router.delete(destroy.url(archiving.id), {
            preserveScroll: true,
            onStart: () => setArchiveBusy(true),
            onFinish: () => setArchiveBusy(false),
            onSuccess: () => setArchiving(null),
            onError: (errors) => setArchiveError(firstError(errors)),
        });
    };

    return (
        <>
            <Head title="Supplier" />
            <div className="grid max-w-4xl gap-6 p-4 md:p-6">
                <PageHeader
                    title="Supplier"
                    description="Tempat Anda membeli barang dan bahan. Dipakai bersama oleh semua cabang."
                >
                    <Button size="sm" onClick={() => setEditing('new')}>
                        <Plus />
                        Tambah supplier
                    </Button>
                </PageHeader>

                {suppliers.length === 0 ? (
                    <EmptyState
                        icon={Truck}
                        title="Belum ada supplier"
                        description="Tambahkan supplier sebelum membuat purchase order."
                    />
                ) : (
                    <Card className="gap-0 overflow-x-auto py-0">
                        <table className="w-full min-w-[36rem] text-sm">
                            <thead className="border-b-2 border-foreground bg-muted text-left">
                                <tr>
                                    <th className="px-4 py-2.5 font-semibold">
                                        Supplier
                                    </th>
                                    <th className="px-4 py-2.5 font-semibold">
                                        Kontak
                                    </th>
                                    <th className="px-4 py-2.5 text-right font-semibold">
                                        PO
                                    </th>
                                    <th className="px-4 py-2.5" />
                                </tr>
                            </thead>
                            <tbody className="divide-y-2 divide-foreground/10">
                                {suppliers.map((supplier) => (
                                    <tr key={supplier.id}>
                                        <td className="px-4 py-2.5">
                                            <p className="font-semibold">
                                                {supplier.name}
                                            </p>
                                            {supplier.address && (
                                                <p className="text-xs text-muted-foreground">
                                                    {supplier.address}
                                                </p>
                                            )}
                                        </td>
                                        <td className="px-4 py-2.5">
                                            {[
                                                supplier.contact_name,
                                                supplier.phone,
                                                supplier.email,
                                            ]
                                                .filter(Boolean)
                                                .join(' · ') || '—'}
                                        </td>
                                        <td className="num px-4 py-2.5 text-right">
                                            {supplier.orders}
                                        </td>
                                        <td className="px-4 py-2.5">
                                            <div className="flex justify-end gap-1">
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    aria-label={`Ubah ${supplier.name}`}
                                                    onClick={() =>
                                                        setEditing(supplier)
                                                    }
                                                >
                                                    <Pencil />
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    aria-label={`Arsipkan ${supplier.name}`}
                                                    onClick={() => {
                                                        setArchiveError(
                                                            undefined,
                                                        );
                                                        setArchiving(supplier);
                                                    }}
                                                >
                                                    <Archive />
                                                </Button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </Card>
                )}
            </div>

            {editing && (
                <SupplierDialog
                    supplier={editing === 'new' ? null : editing}
                    onClose={() => setEditing(null)}
                />
            )}
            <ConfirmDialog
                open={archiving !== null}
                onOpenChange={(open) => !open && setArchiving(null)}
                title={`Arsipkan ${archiving?.name ?? ''}?`}
                description="Supplier tidak bisa dipilih lagi untuk PO baru. Purchase order lama tetap menampilkan namanya."
                confirmLabel="Arsipkan"
                processing={archiveBusy}
                error={archiveError}
                onConfirm={archive}
            />
        </>
    );
}

function SupplierDialog({
    supplier,
    onClose,
}: {
    supplier: Supplier | null;
    onClose: () => void;
}) {
    const form = useForm({
        name: supplier?.name ?? '',
        contact_name: supplier?.contact_name ?? '',
        phone: supplier?.phone ?? '',
        email: supplier?.email ?? '',
        address: supplier?.address ?? '',
        note: supplier?.note ?? '',
    });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        const options = { preserveScroll: true, onSuccess: onClose };

        if (supplier) {
            form.patch(update.url(supplier.id), options);
        } else {
            form.post(store.url(), options);
        }
    };

    return (
        <Dialog open onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="sm:max-w-lg">
                <form onSubmit={submit} className="grid gap-4">
                    <DialogHeader>
                        <DialogTitle>
                            {supplier ? 'Ubah supplier' : 'Tambah supplier'}
                        </DialogTitle>
                    </DialogHeader>
                    <Field
                        label="Nama supplier"
                        htmlFor="supplier-name"
                        error={form.errors.name}
                    >
                        <Input
                            id="supplier-name"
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
                            label="Nama kontak"
                            htmlFor="supplier-contact"
                            error={form.errors.contact_name}
                        >
                            <Input
                                id="supplier-contact"
                                value={form.data.contact_name}
                                onChange={(event) =>
                                    form.setData(
                                        'contact_name',
                                        event.target.value,
                                    )
                                }
                                maxLength={120}
                            />
                        </Field>
                        <Field
                            label="Telepon"
                            htmlFor="supplier-phone"
                            error={form.errors.phone}
                        >
                            <Input
                                id="supplier-phone"
                                type="tel"
                                value={form.data.phone}
                                onChange={(event) =>
                                    form.setData('phone', event.target.value)
                                }
                                maxLength={32}
                            />
                        </Field>
                    </div>
                    <Field
                        label="Email"
                        htmlFor="supplier-email"
                        error={form.errors.email}
                    >
                        <Input
                            id="supplier-email"
                            type="email"
                            value={form.data.email}
                            onChange={(event) =>
                                form.setData('email', event.target.value)
                            }
                            maxLength={160}
                        />
                    </Field>
                    <Field
                        label="Alamat"
                        htmlFor="supplier-address"
                        error={form.errors.address}
                    >
                        <Textarea
                            id="supplier-address"
                            value={form.data.address}
                            onChange={(event) =>
                                form.setData('address', event.target.value)
                            }
                            maxLength={500}
                            rows={2}
                        />
                    </Field>
                    <Field
                        label="Catatan"
                        htmlFor="supplier-note"
                        error={form.errors.note}
                    >
                        <Input
                            id="supplier-note"
                            value={form.data.note}
                            onChange={(event) =>
                                form.setData('note', event.target.value)
                            }
                            maxLength={500}
                            placeholder="mis. kirim tiap Senin, bayar tempo 14 hari"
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

Suppliers.layout = {
    breadcrumbs: [
        { title: 'Stok', href: inventory() },
        { title: 'Pembelian', href: purchases() },
        { title: 'Supplier', href: index() },
    ],
};

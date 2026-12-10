import { Head, router, useForm } from '@inertiajs/react';
import { Archive, MapPin, Pencil, Phone, Plus } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { CheckRow } from '@/components/check-row';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { EmptyState } from '@/components/empty-state';
import { Field } from '@/components/form-field';
import InputError from '@/components/input-error';
import { NativeSelect } from '@/components/native-select';
import { PageHeader } from '@/components/page-header';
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
import { Textarea } from '@/components/ui/textarea';
import { firstError } from '@/lib/errors';
import { formatPercentInput, parsePercentToBp } from '@/lib/money';
import { destroy, index, store, update } from '@/routes/branches';
import type { Option } from '@/types';

type Branch = {
    id: string;
    name: string;
    code: string;
    phone: string | null;
    address: string | null;
    city: string | null;
    timezone: string | null;
    service_charge_bp: number;
    is_main: boolean;
    is_active: boolean;
    can: { update: boolean; delete: boolean };
};

type Props = {
    branches: Branch[];
    timezones: Option[];
    can: { create: boolean };
};

function BranchDialog({
    branch,
    timezones,
    onClose,
}: {
    branch: Branch | null;
    timezones: Option[];
    onClose: () => void;
}) {
    const form = useForm({
        name: branch?.name ?? '',
        code: branch?.code ?? '',
        phone: branch?.phone ?? '',
        city: branch?.city ?? '',
        address: branch?.address ?? '',
        timezone: branch?.timezone ?? '',
        service_charge: branch
            ? formatPercentInput(branch.service_charge_bp)
            : '',
        is_active: branch?.is_active ?? true,
        is_main: branch?.is_main ?? false,
    });

    const submit = (event: FormEvent) => {
        event.preventDefault();

        const options = { preserveScroll: true, onSuccess: onClose };

        form.transform(({ service_charge, ...data }) => ({
            ...data,
            service_charge_bp: parsePercentToBp(service_charge),
        }));

        if (branch) {
            form.patch(update.url(branch.id), options);
        } else {
            form.post(store.url(), options);
        }
    };

    return (
        <Dialog open onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="sm:max-w-lg">
                <form onSubmit={submit} className="grid gap-5">
                    <DialogHeader>
                        <DialogTitle>
                            {branch ? 'Ubah cabang' : 'Tambah cabang'}
                        </DialogTitle>
                        <DialogDescription>
                            Kode singkat untuk mengenali cabang, mis. DAGO.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="grid gap-4 sm:grid-cols-3">
                        <div className="sm:col-span-2">
                            <Field
                                label="Nama cabang"
                                htmlFor="branch-name"
                                error={form.errors.name}
                            >
                                <Input
                                    id="branch-name"
                                    value={form.data.name}
                                    onChange={(event) =>
                                        form.setData('name', event.target.value)
                                    }
                                    placeholder="mis. Cabang Dago"
                                    required
                                    autoFocus
                                />
                            </Field>
                        </div>
                        <Field
                            label="Kode"
                            htmlFor="branch-code"
                            error={form.errors.code}
                        >
                            <Input
                                id="branch-code"
                                value={form.data.code}
                                onChange={(event) =>
                                    form.setData(
                                        'code',
                                        event.target.value.toUpperCase(),
                                    )
                                }
                                placeholder="DAGO"
                                maxLength={16}
                                required
                                className="uppercase"
                            />
                        </Field>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <Field
                            label="Nomor telepon"
                            htmlFor="branch-phone"
                            error={form.errors.phone}
                        >
                            <Input
                                id="branch-phone"
                                type="tel"
                                value={form.data.phone}
                                onChange={(event) =>
                                    form.setData('phone', event.target.value)
                                }
                            />
                        </Field>
                        <Field
                            label="Kota"
                            htmlFor="branch-city"
                            error={form.errors.city}
                        >
                            <Input
                                id="branch-city"
                                value={form.data.city}
                                onChange={(event) =>
                                    form.setData('city', event.target.value)
                                }
                            />
                        </Field>
                    </div>

                    <Field
                        label="Alamat"
                        htmlFor="branch-address"
                        error={form.errors.address}
                    >
                        <Textarea
                            id="branch-address"
                            value={form.data.address}
                            onChange={(event) =>
                                form.setData('address', event.target.value)
                            }
                            rows={2}
                        />
                    </Field>

                    <Field
                        label="Zona waktu"
                        htmlFor="branch-timezone"
                        error={form.errors.timezone}
                    >
                        <NativeSelect
                            id="branch-timezone"
                            value={form.data.timezone}
                            onChange={(event) =>
                                form.setData('timezone', event.target.value)
                            }
                        >
                            <option value="">Ikuti zona waktu bisnis</option>
                            {timezones.map((zone) => (
                                <option key={zone.value} value={zone.value}>
                                    {zone.label}
                                </option>
                            ))}
                        </NativeSelect>
                    </Field>

                    <Field
                        label="Service charge (%)"
                        htmlFor="branch-service"
                        error={
                            (form.errors as Record<string, string | undefined>)
                                .service_charge_bp
                        }
                        hint="Dihitung dari subtotal setelah diskon, tidak dikenai pajak. Kosongkan jika tidak ada."
                    >
                        <Input
                            id="branch-service"
                            inputMode="decimal"
                            value={form.data.service_charge}
                            onChange={(event) =>
                                form.setData(
                                    'service_charge',
                                    event.target.value.replace(/[^\d.,]/g, ''),
                                )
                            }
                            placeholder="0"
                            className="num"
                        />
                    </Field>

                    {branch && (
                        <div className="grid gap-2">
                            <CheckRow
                                checked={form.data.is_active}
                                onChange={(checked) =>
                                    form.setData('is_active', checked)
                                }
                                disabled={branch.is_main}
                                label="Cabang aktif"
                                description={
                                    branch.is_main
                                        ? 'Cabang utama selalu aktif.'
                                        : 'Cabang nonaktif tidak bisa dipilih untuk bekerja.'
                                }
                            />
                            <InputError message={form.errors.is_active} />
                            {!branch.is_main && (
                                <CheckRow
                                    checked={form.data.is_main}
                                    onChange={(checked) =>
                                        form.setData('is_main', checked)
                                    }
                                    label="Jadikan cabang utama"
                                    description="Menggantikan cabang utama saat ini."
                                />
                            )}
                            <InputError message={form.errors.is_main} />
                        </div>
                    )}

                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onClose}
                        >
                            Batal
                        </Button>
                        <Button type="submit" disabled={form.processing}>
                            {form.processing && <Spinner />}
                            {branch ? 'Simpan' : 'Tambah cabang'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

export default function BranchesIndex({ branches, timezones, can }: Props) {
    const [editing, setEditing] = useState<Branch | 'new' | null>(null);
    const [archiving, setArchiving] = useState<Branch | null>(null);
    const [archiveError, setArchiveError] = useState<string>();
    const [processing, setProcessing] = useState(false);

    const archive = () => {
        if (!archiving) {
            return;
        }

        router.delete(destroy.url(archiving.id), {
            preserveScroll: true,
            onStart: () => setProcessing(true),
            onFinish: () => setProcessing(false),
            onSuccess: () => setArchiving(null),
            onError: (errors) => setArchiveError(firstError(errors)),
        });
    };

    return (
        <>
            <Head title="Cabang" />
            <div className="grid gap-6 p-4 md:p-6">
                <PageHeader
                    title="Cabang"
                    description="Lokasi usaha Anda. Akses anggota tim diatur per cabang."
                >
                    {can.create && (
                        <Button onClick={() => setEditing('new')}>
                            <Plus />
                            Tambah cabang
                        </Button>
                    )}
                </PageHeader>

                {branches.length === 0 ? (
                    <EmptyState
                        icon={MapPin}
                        title="Belum ada cabang untuk Anda"
                        description="Minta pemilik bisnis memberi Anda akses ke cabang."
                    />
                ) : (
                    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                        {branches.map((branch) => (
                            <Card
                                key={branch.id}
                                className={
                                    branch.is_active ? undefined : 'opacity-70'
                                }
                            >
                                <CardHeader className="gap-2">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <Badge variant="dark">
                                            {branch.code}
                                        </Badge>
                                        {branch.is_main && <Badge>Utama</Badge>}
                                        {!branch.is_active && (
                                            <Badge variant="muted">
                                                Nonaktif
                                            </Badge>
                                        )}
                                    </div>
                                    <CardTitle className="text-xl">
                                        {branch.name}
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="grid flex-1 content-start gap-1.5 text-sm">
                                    <p className="flex items-start gap-2">
                                        <MapPin className="mt-0.5 size-4 shrink-0" />
                                        <span>
                                            {[branch.address, branch.city]
                                                .filter(Boolean)
                                                .join(', ') ||
                                                'Alamat belum diisi'}
                                        </span>
                                    </p>
                                    {branch.phone && (
                                        <p className="flex items-center gap-2">
                                            <Phone className="size-4 shrink-0" />
                                            <span className="num">
                                                {branch.phone}
                                            </span>
                                        </p>
                                    )}
                                </CardContent>
                                {(branch.can.update || branch.can.delete) && (
                                    <CardContent className="flex gap-2">
                                        {branch.can.update && (
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() =>
                                                    setEditing(branch)
                                                }
                                            >
                                                <Pencil />
                                                Ubah
                                            </Button>
                                        )}
                                        {branch.can.delete && (
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => {
                                                    setArchiveError(undefined);
                                                    setArchiving(branch);
                                                }}
                                            >
                                                <Archive />
                                                Arsipkan
                                            </Button>
                                        )}
                                    </CardContent>
                                )}
                            </Card>
                        ))}
                    </div>
                )}
            </div>

            {editing && (
                <BranchDialog
                    key={editing === 'new' ? 'new' : editing.id}
                    branch={editing === 'new' ? null : editing}
                    timezones={timezones}
                    onClose={() => setEditing(null)}
                />
            )}

            <ConfirmDialog
                open={archiving !== null}
                onOpenChange={(open) => !open && setArchiving(null)}
                title={`Arsipkan ${archiving?.name ?? 'cabang'}?`}
                description="Cabang hilang dari daftar dan tidak bisa dipakai bekerja. Riwayatnya tetap tersimpan."
                confirmLabel="Arsipkan"
                processing={processing}
                error={archiveError}
                onConfirm={archive}
            />
        </>
    );
}

BranchesIndex.layout = {
    breadcrumbs: [{ title: 'Cabang', href: index() }],
};

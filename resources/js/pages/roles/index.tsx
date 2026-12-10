import { Head, router, useForm } from '@inertiajs/react';
import { Lock, Pencil, Plus, ShieldCheck, Trash2, Users } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { CheckRow } from '@/components/check-row';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { Field } from '@/components/form-field';
import InputError from '@/components/input-error';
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
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { firstError } from '@/lib/errors';
import { destroy, index, store, update } from '@/routes/roles';

type Role = {
    id: string;
    name: string;
    description: string | null;
    is_system: boolean;
    grants_all: boolean;
    permissions: string[];
    members_count: number;
    can: { update: boolean; delete: boolean };
};

type CatalogGroup = {
    key: string;
    label: string;
    permissions: { key: string; label: string; description: string }[];
};

type Props = {
    roles: Role[];
    catalog: CatalogGroup[];
    grantable: string[];
    can: { create: boolean };
};

function RoleDialog({
    role,
    catalog,
    grantable,
    onClose,
}: {
    role: Role | null;
    catalog: CatalogGroup[];
    grantable: string[];
    onClose: () => void;
}) {
    const form = useForm({
        name: role?.name ?? '',
        description: role?.description ?? '',
        permissions: role?.permissions ?? ([] as string[]),
    });

    const setPermission = (key: string, on: boolean) => {
        form.setData(
            'permissions',
            on
                ? [...new Set([...form.data.permissions, key])]
                : form.data.permissions.filter((item) => item !== key),
        );
    };

    const submit = (event: FormEvent) => {
        event.preventDefault();

        const options = { preserveScroll: true, onSuccess: onClose };

        if (role) {
            form.patch(update.url(role.id), options);
        } else {
            form.post(store.url(), options);
        }
    };

    return (
        <Dialog open onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-2xl">
                <form onSubmit={submit} className="grid gap-5">
                    <DialogHeader>
                        <DialogTitle>
                            {role ? `Ubah peran ${role.name}` : 'Buat peran'}
                        </DialogTitle>
                        <DialogDescription>
                            Anda hanya dapat memberi izin yang Anda miliki
                            sendiri.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <Field
                            label="Nama peran"
                            htmlFor="role-name"
                            error={form.errors.name}
                        >
                            <Input
                                id="role-name"
                                value={form.data.name}
                                onChange={(event) =>
                                    form.setData('name', event.target.value)
                                }
                                placeholder="mis. Supervisor"
                                required
                                autoFocus
                            />
                        </Field>
                        <Field
                            label="Deskripsi"
                            htmlFor="role-description"
                            error={form.errors.description}
                        >
                            <Input
                                id="role-description"
                                value={form.data.description}
                                onChange={(event) =>
                                    form.setData(
                                        'description',
                                        event.target.value,
                                    )
                                }
                                placeholder="Opsional"
                            />
                        </Field>
                    </div>

                    <div className="grid gap-4">
                        {catalog.map((group) => (
                            <fieldset key={group.key} className="grid gap-2">
                                <legend className="mb-1.5 text-sm font-semibold">
                                    {group.label}
                                </legend>
                                <div className="grid gap-2 sm:grid-cols-2">
                                    {group.permissions.map((permission) => (
                                        <CheckRow
                                            key={permission.key}
                                            checked={form.data.permissions.includes(
                                                permission.key,
                                            )}
                                            onChange={(checked) =>
                                                setPermission(
                                                    permission.key,
                                                    checked,
                                                )
                                            }
                                            disabled={
                                                !grantable.includes(
                                                    permission.key,
                                                )
                                            }
                                            label={permission.label}
                                            description={permission.description}
                                        />
                                    ))}
                                </div>
                            </fieldset>
                        ))}
                        <InputError message={form.errors.permissions} />
                    </div>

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
                            {role ? 'Simpan' : 'Buat peran'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

export default function RolesIndex({ roles, catalog, grantable, can }: Props) {
    const [editing, setEditing] = useState<Role | 'new' | null>(null);
    const [deleting, setDeleting] = useState<Role | null>(null);
    const [deleteError, setDeleteError] = useState<string>();
    const [processing, setProcessing] = useState(false);

    const total = catalog.reduce(
        (count, group) => count + group.permissions.length,
        0,
    );
    const labels = new Map(
        catalog.flatMap((group) =>
            group.permissions.map((permission) => [
                permission.key,
                permission.label,
            ]),
        ),
    );

    const remove = () => {
        if (!deleting) {
            return;
        }

        router.delete(destroy.url(deleting.id), {
            preserveScroll: true,
            onStart: () => setProcessing(true),
            onFinish: () => setProcessing(false),
            onSuccess: () => setDeleting(null),
            onError: (errors) => setDeleteError(firstError(errors)),
        });
    };

    return (
        <>
            <Head title="Peran & izin" />
            <div className="grid gap-6 p-4 md:p-6">
                <PageHeader
                    title="Peran & izin"
                    description="Peran menentukan apa yang boleh dilakukan anggota tim. Izin selalu diperiksa di server."
                >
                    {can.create && (
                        <Button onClick={() => setEditing('new')}>
                            <Plus />
                            Buat peran
                        </Button>
                    )}
                </PageHeader>

                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {roles.map((role) => (
                        <Card
                            key={role.id}
                            tone={role.grants_all ? 'sun' : 'default'}
                        >
                            <CardHeader className="gap-2">
                                <div className="flex flex-wrap items-center gap-2">
                                    {role.is_system && (
                                        <Badge variant="dark">
                                            <Lock />
                                            Bawaan
                                        </Badge>
                                    )}
                                    <Badge variant="outline">
                                        <Users />
                                        <span className="num">
                                            {role.members_count}
                                        </span>{' '}
                                        anggota
                                    </Badge>
                                </div>
                                <CardTitle className="text-xl">
                                    {role.name}
                                </CardTitle>
                                {role.description && (
                                    <CardDescription>
                                        {role.description}
                                    </CardDescription>
                                )}
                            </CardHeader>
                            <CardContent className="flex-1">
                                {role.grants_all ? (
                                    <p className="flex items-center gap-2 text-sm font-semibold">
                                        <ShieldCheck className="size-4" />
                                        Semua izin, termasuk yang ditambahkan
                                        nanti
                                    </p>
                                ) : role.permissions.length === 0 ? (
                                    <p className="text-sm text-muted-foreground">
                                        Belum ada izin.
                                    </p>
                                ) : (
                                    <>
                                        <p className="mb-2 text-xs font-semibold text-muted-foreground">
                                            <span className="num">
                                                {role.permissions.length}
                                            </span>{' '}
                                            dari{' '}
                                            <span className="num">{total}</span>{' '}
                                            izin
                                        </p>
                                        <ul className="flex flex-wrap gap-1.5">
                                            {role.permissions.map((key) => (
                                                <li key={key}>
                                                    <Badge variant="muted">
                                                        {labels.get(key) ?? key}
                                                    </Badge>
                                                </li>
                                            ))}
                                        </ul>
                                    </>
                                )}
                            </CardContent>
                            {(role.can.update || role.can.delete) && (
                                <CardContent className="flex gap-2">
                                    {role.can.update && (
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => setEditing(role)}
                                        >
                                            <Pencil />
                                            Ubah
                                        </Button>
                                    )}
                                    {role.can.delete && (
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => {
                                                setDeleteError(undefined);
                                                setDeleting(role);
                                            }}
                                        >
                                            <Trash2 />
                                            Hapus
                                        </Button>
                                    )}
                                </CardContent>
                            )}
                        </Card>
                    ))}
                </div>
            </div>

            {editing && (
                <RoleDialog
                    key={editing === 'new' ? 'new' : editing.id}
                    role={editing === 'new' ? null : editing}
                    catalog={catalog}
                    grantable={grantable}
                    onClose={() => setEditing(null)}
                />
            )}

            <ConfirmDialog
                open={deleting !== null}
                onOpenChange={(open) => !open && setDeleting(null)}
                title={`Hapus peran ${deleting?.name ?? ''}?`}
                description="Peran yang masih dipakai anggota tim atau undangan tidak dapat dihapus."
                confirmLabel="Hapus peran"
                processing={processing}
                error={deleteError}
                onConfirm={remove}
            />
        </>
    );
}

RolesIndex.layout = {
    breadcrumbs: [{ title: 'Peran & izin', href: index() }],
};

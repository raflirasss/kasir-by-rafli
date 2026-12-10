import { Head, router, useForm, usePage } from '@inertiajs/react';
import { Mail, Pencil, UserMinus, UserPlus, X } from 'lucide-react';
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
import { firstError } from '@/lib/errors';
import { formatDate } from '@/lib/format';
import { index } from '@/routes/team';
import {
    destroy as revokeInvitation,
    store as invite,
} from '@/routes/team/invitations';
import {
    destroy as removeMember,
    update as updateMember,
} from '@/routes/team/members';

type Member = {
    id: string;
    name: string;
    email: string;
    is_owner: boolean;
    is_self: boolean;
    status: 'active' | 'suspended';
    all_branches: boolean;
    role_ids: string[];
    role_names: string[];
    branch_ids: string[];
    joined_at: string;
    can: { update: boolean; delete: boolean };
};

type Invitation = {
    id: string;
    email: string;
    role_name: string | null;
    status: 'pending' | 'expired' | 'accepted' | 'revoked';
    invited_by: string | null;
    expires_at: string;
};

type RoleOption = { id: string; name: string; assignable: boolean };
type BranchOption = { id: string; name: string; code: string };

type Props = {
    members: Member[];
    invitations: Invitation[];
    roles: RoleOption[];
    branches: BranchOption[];
    can: { invite: boolean; grant_all_branches: boolean };
};

function toggle(list: string[], id: string, on: boolean): string[] {
    return on
        ? [...new Set([...list, id])]
        : list.filter((item) => item !== id);
}

/** Branch scope: every branch, or a hand-picked list. */
function BranchAccessFields({
    allBranches,
    branchIds,
    branches,
    canGrantAll,
    onAllBranches,
    onBranchIds,
    errors,
}: {
    allBranches: boolean;
    branchIds: string[];
    branches: BranchOption[];
    canGrantAll: boolean;
    onAllBranches: (value: boolean) => void;
    onBranchIds: (value: string[]) => void;
    errors: { all_branches?: string; branch_ids?: string };
}) {
    return (
        <fieldset className="grid gap-2">
            <legend className="mb-1.5 text-sm font-semibold">
                Akses cabang
            </legend>
            <CheckRow
                checked={allBranches}
                onChange={onAllBranches}
                disabled={!canGrantAll}
                label="Semua cabang"
                description={
                    canGrantAll
                        ? 'Termasuk cabang yang dibuat nanti.'
                        : 'Hanya anggota dengan akses semua cabang yang dapat memberikannya.'
                }
            />
            <InputError message={errors.all_branches} />
            {!allBranches && (
                <div className="grid gap-2 sm:grid-cols-2">
                    {branches.map((branch) => (
                        <CheckRow
                            key={branch.id}
                            checked={branchIds.includes(branch.id)}
                            onChange={(checked) =>
                                onBranchIds(
                                    toggle(branchIds, branch.id, checked),
                                )
                            }
                            label={branch.name}
                            description={branch.code}
                        />
                    ))}
                </div>
            )}
            <InputError message={errors.branch_ids} />
        </fieldset>
    );
}

function InviteDialog({
    roles,
    branches,
    canGrantAll,
    onClose,
}: {
    roles: RoleOption[];
    branches: BranchOption[];
    canGrantAll: boolean;
    onClose: () => void;
}) {
    const assignable = roles.filter((role) => role.assignable);
    const form = useForm({
        email: '',
        role_id: '',
        all_branches: canGrantAll,
        branch_ids: [] as string[],
    });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.post(invite.url(), { preserveScroll: true, onSuccess: onClose });
    };

    return (
        <Dialog open onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="sm:max-w-lg">
                <form onSubmit={submit} className="grid gap-5">
                    <DialogHeader>
                        <DialogTitle>Undang anggota tim</DialogTitle>
                        <DialogDescription>
                            Tautan undangan dikirim lewat email dan berlaku 7
                            hari.
                        </DialogDescription>
                    </DialogHeader>

                    <Field
                        label="Email"
                        htmlFor="invite-email"
                        error={form.errors.email}
                    >
                        <Input
                            id="invite-email"
                            type="email"
                            value={form.data.email}
                            onChange={(event) =>
                                form.setData('email', event.target.value)
                            }
                            placeholder="nama@email.com"
                            required
                            autoFocus
                        />
                    </Field>

                    <Field
                        label="Peran"
                        htmlFor="invite-role"
                        error={form.errors.role_id}
                    >
                        <NativeSelect
                            id="invite-role"
                            value={form.data.role_id}
                            onChange={(event) =>
                                form.setData('role_id', event.target.value)
                            }
                            required
                        >
                            {/* No preselected role: the first one listed is
                                the most powerful. */}
                            <option value="" disabled>
                                Pilih peran
                            </option>
                            {assignable.map((role) => (
                                <option key={role.id} value={role.id}>
                                    {role.name}
                                </option>
                            ))}
                        </NativeSelect>
                    </Field>

                    <BranchAccessFields
                        allBranches={form.data.all_branches}
                        branchIds={form.data.branch_ids}
                        branches={branches}
                        canGrantAll={canGrantAll}
                        onAllBranches={(value) =>
                            form.setData('all_branches', value)
                        }
                        onBranchIds={(value) =>
                            form.setData('branch_ids', value)
                        }
                        errors={form.errors}
                    />

                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onClose}
                        >
                            Batal
                        </Button>
                        <Button
                            type="submit"
                            disabled={form.processing || !form.data.role_id}
                        >
                            {form.processing && <Spinner />}
                            Kirim undangan
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

function MemberDialog({
    member,
    roles,
    branches,
    canGrantAll,
    onClose,
}: {
    member: Member;
    roles: RoleOption[];
    branches: BranchOption[];
    canGrantAll: boolean;
    onClose: () => void;
}) {
    const form = useForm({
        role_ids: member.role_ids,
        all_branches: member.all_branches,
        branch_ids: member.branch_ids,
        status: member.status,
    });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.patch(updateMember.url(member.id), {
            preserveScroll: true,
            onSuccess: onClose,
        });
    };

    return (
        <Dialog open onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="sm:max-w-lg">
                <form onSubmit={submit} className="grid gap-5">
                    <DialogHeader>
                        <DialogTitle>Akses {member.name}</DialogTitle>
                        <DialogDescription>{member.email}</DialogDescription>
                    </DialogHeader>

                    <fieldset className="grid gap-2">
                        <legend className="mb-1.5 text-sm font-semibold">
                            Peran
                        </legend>
                        <div className="grid gap-2 sm:grid-cols-2">
                            {roles.map((role) => (
                                <CheckRow
                                    key={role.id}
                                    checked={form.data.role_ids.includes(
                                        role.id,
                                    )}
                                    onChange={(checked) =>
                                        form.setData(
                                            'role_ids',
                                            toggle(
                                                form.data.role_ids,
                                                role.id,
                                                checked,
                                            ),
                                        )
                                    }
                                    disabled={!role.assignable}
                                    label={role.name}
                                />
                            ))}
                        </div>
                        <InputError message={form.errors.role_ids} />
                    </fieldset>

                    <BranchAccessFields
                        allBranches={form.data.all_branches}
                        branchIds={form.data.branch_ids}
                        branches={branches}
                        canGrantAll={canGrantAll}
                        onAllBranches={(value) =>
                            form.setData('all_branches', value)
                        }
                        onBranchIds={(value) =>
                            form.setData('branch_ids', value)
                        }
                        errors={form.errors}
                    />

                    <Field
                        label="Status"
                        htmlFor="member-status"
                        error={form.errors.status}
                        hint="Anggota yang ditangguhkan tidak bisa masuk ke bisnis ini."
                    >
                        <NativeSelect
                            id="member-status"
                            value={form.data.status}
                            onChange={(event) =>
                                form.setData(
                                    'status',
                                    event.target.value as Member['status'],
                                )
                            }
                        >
                            <option value="active">Aktif</option>
                            <option value="suspended">Ditangguhkan</option>
                        </NativeSelect>
                    </Field>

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
                            Simpan
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

type Pending =
    | { kind: 'member'; member: Member }
    | { kind: 'invitation'; invitation: Invitation };

export default function TeamIndex({
    members,
    invitations,
    roles,
    branches,
    can,
}: Props) {
    const timezone = usePage().props.tenancy.tenant?.timezone;
    const [inviting, setInviting] = useState(false);
    const [editing, setEditing] = useState<Member | null>(null);
    const [pending, setPending] = useState<Pending | null>(null);
    const [pendingError, setPendingError] = useState<string>();
    const [processing, setProcessing] = useState(false);

    const branchSummary = (member: Member): string => {
        if (member.all_branches) {
            return 'Semua cabang';
        }

        const names = branches
            .filter((branch) => member.branch_ids.includes(branch.id))
            .map((branch) => branch.name);
        const hidden = member.branch_ids.length - names.length;

        if (hidden > 0) {
            names.push(`${hidden} cabang lain`);
        }

        return names.join(', ') || 'Belum ada cabang';
    };

    const ask = (next: Pending) => {
        setPendingError(undefined);
        setPending(next);
    };

    const confirm = () => {
        if (!pending) {
            return;
        }

        const url =
            pending.kind === 'member'
                ? removeMember.url(pending.member.id)
                : revokeInvitation.url(pending.invitation.id);

        router.delete(url, {
            preserveScroll: true,
            onStart: () => setProcessing(true),
            onFinish: () => setProcessing(false),
            onSuccess: () => setPending(null),
            onError: (errors) => setPendingError(firstError(errors)),
        });
    };

    return (
        <>
            <Head title="Tim" />
            <div className="grid gap-6 p-4 md:p-6">
                <PageHeader
                    title="Tim"
                    description="Siapa saja yang bekerja di bisnis ini, dengan peran dan cabang apa."
                >
                    {can.invite && (
                        <Button onClick={() => setInviting(true)}>
                            <UserPlus />
                            Undang anggota
                        </Button>
                    )}
                </PageHeader>

                <Card className="py-0">
                    <CardContent className="px-0">
                        <ul className="divide-y-2 divide-foreground">
                            {members.map((member) => (
                                <li
                                    key={member.id}
                                    className="flex flex-col gap-3 px-5 py-4 lg:flex-row lg:items-center lg:gap-6"
                                >
                                    <div className="min-w-0 flex-1">
                                        <p className="flex flex-wrap items-center gap-2 font-semibold">
                                            <span className="truncate">
                                                {member.name}
                                            </span>
                                            {member.is_self && (
                                                <Badge variant="outline">
                                                    Anda
                                                </Badge>
                                            )}
                                            {member.status === 'suspended' && (
                                                <Badge variant="destructive">
                                                    Ditangguhkan
                                                </Badge>
                                            )}
                                        </p>
                                        <p className="truncate text-sm text-muted-foreground">
                                            {member.email}
                                        </p>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-1.5 lg:w-56">
                                        {member.role_names.map((name) => (
                                            <Badge
                                                key={name}
                                                variant={
                                                    member.is_owner
                                                        ? 'default'
                                                        : 'secondary'
                                                }
                                            >
                                                {name}
                                            </Badge>
                                        ))}
                                    </div>
                                    <p className="text-sm lg:w-48">
                                        {branchSummary(member)}
                                    </p>
                                    <div className="flex gap-2 lg:w-52 lg:justify-end">
                                        {member.can.update && (
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() =>
                                                    setEditing(member)
                                                }
                                            >
                                                <Pencil />
                                                Ubah akses
                                            </Button>
                                        )}
                                        {member.can.delete && (
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="size-9"
                                                aria-label={`Keluarkan ${member.name}`}
                                                onClick={() =>
                                                    ask({
                                                        kind: 'member',
                                                        member,
                                                    })
                                                }
                                            >
                                                <UserMinus />
                                            </Button>
                                        )}
                                    </div>
                                </li>
                            ))}
                        </ul>
                    </CardContent>
                </Card>

                {can.invite && (
                    <section className="grid gap-3">
                        <h2 className="font-display text-xl font-bold">
                            Undangan
                        </h2>
                        {invitations.length === 0 ? (
                            <EmptyState
                                icon={Mail}
                                title="Tidak ada undangan terbuka"
                                description="Undangan yang belum diterima tampil di sini."
                            />
                        ) : (
                            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                                {invitations.map((invitation) => (
                                    <Card key={invitation.id} tone="flat">
                                        <CardHeader className="gap-2">
                                            <div className="flex items-center justify-between gap-2">
                                                <Badge
                                                    variant={
                                                        invitation.status ===
                                                        'pending'
                                                            ? 'secondary'
                                                            : 'muted'
                                                    }
                                                >
                                                    {invitation.status ===
                                                    'pending'
                                                        ? 'Menunggu'
                                                        : 'Kedaluwarsa'}
                                                </Badge>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="size-8"
                                                    aria-label={`Batalkan undangan ${invitation.email}`}
                                                    onClick={() =>
                                                        ask({
                                                            kind: 'invitation',
                                                            invitation,
                                                        })
                                                    }
                                                >
                                                    <X />
                                                </Button>
                                            </div>
                                            <CardTitle className="truncate text-base">
                                                {invitation.email}
                                            </CardTitle>
                                        </CardHeader>
                                        <CardContent className="text-sm text-muted-foreground">
                                            {invitation.role_name ??
                                                'Peran dihapus'}{' '}
                                            · berlaku sampai{' '}
                                            {formatDate(
                                                invitation.expires_at,
                                                timezone,
                                            )}
                                        </CardContent>
                                    </Card>
                                ))}
                            </div>
                        )}
                    </section>
                )}
            </div>

            {inviting && (
                <InviteDialog
                    roles={roles}
                    branches={branches}
                    canGrantAll={can.grant_all_branches}
                    onClose={() => setInviting(false)}
                />
            )}

            {editing && (
                <MemberDialog
                    key={editing.id}
                    member={editing}
                    roles={roles}
                    branches={branches}
                    canGrantAll={can.grant_all_branches}
                    onClose={() => setEditing(null)}
                />
            )}

            <ConfirmDialog
                open={pending !== null}
                onOpenChange={(open) => !open && setPending(null)}
                title={
                    pending?.kind === 'member'
                        ? `Keluarkan ${pending.member.name}?`
                        : 'Batalkan undangan?'
                }
                description={
                    pending?.kind === 'member'
                        ? 'Anggota ini langsung kehilangan akses ke bisnis. Akunnya sendiri tidak dihapus.'
                        : `Tautan undangan untuk ${pending?.kind === 'invitation' ? pending.invitation.email : ''} tidak bisa dipakai lagi.`
                }
                confirmLabel={
                    pending?.kind === 'member'
                        ? 'Keluarkan'
                        : 'Batalkan undangan'
                }
                processing={processing}
                error={pendingError}
                onConfirm={confirm}
            />
        </>
    );
}

TeamIndex.layout = {
    breadcrumbs: [{ title: 'Tim', href: index() }],
};

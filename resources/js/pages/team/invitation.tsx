import { Head, Link, useForm } from '@inertiajs/react';
import type { ReactNode } from 'react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { formatDate } from '@/lib/format';
import { home, login, logout, register } from '@/routes';
import { accept } from '@/routes/invitations';
import { notice } from '@/routes/verification';

type Props = {
    token: string;
    invitation: {
        status: 'pending' | 'expired' | 'accepted' | 'revoked';
        business: string;
        role: string | null;
        email: string;
        invited_by: string | null;
        expires_at: string;
    } | null;
    viewer: {
        email: string;
        matches: boolean;
        verified: boolean;
    } | null;
};

const CLOSED: Record<string, string> = {
    expired:
        'Undangan ini sudah kedaluwarsa. Minta pengundang mengirim undangan baru.',
    accepted: 'Undangan ini sudah diterima.',
    revoked: 'Undangan ini sudah dibatalkan oleh pengundang.',
};

function Notice({ children }: { children: ReactNode }) {
    return (
        <p className="rounded-md border-2 border-foreground bg-muted px-4 py-3 text-sm">
            {children}
        </p>
    );
}

export default function InvitationShow({ token, invitation, viewer }: Props) {
    const form = useForm({});

    if (invitation === null || invitation.status !== 'pending') {
        return (
            <>
                <Head title="Undangan tim" />
                <div className="grid gap-5">
                    <Notice>
                        {invitation === null
                            ? 'Undangan tidak ditemukan. Periksa kembali tautan di email Anda.'
                            : CLOSED[invitation.status]}
                    </Notice>
                    <Button asChild variant="outline">
                        <Link href={home()}>Ke beranda</Link>
                    </Button>
                </div>
            </>
        );
    }

    return (
        <>
            <Head title={`Undangan ${invitation.business}`} />
            <div className="grid gap-5">
                <div className="rounded-md border-2 border-foreground bg-sun p-4 text-ink">
                    <p className="text-sm">
                        {invitation.invited_by ?? 'Seseorang'} mengundang Anda
                        ke
                    </p>
                    <p className="font-display text-2xl leading-tight font-bold">
                        {invitation.business}
                    </p>
                    <dl className="mt-3 grid gap-1 text-sm">
                        <div className="flex justify-between gap-4">
                            <dt>Peran</dt>
                            <dd className="font-semibold">
                                {invitation.role ?? '—'}
                            </dd>
                        </div>
                        <div className="flex justify-between gap-4">
                            <dt>Untuk</dt>
                            <dd className="truncate font-semibold">
                                {invitation.email}
                            </dd>
                        </div>
                        <div className="flex justify-between gap-4">
                            <dt>Berlaku sampai</dt>
                            <dd className="font-semibold">
                                {formatDate(invitation.expires_at)}
                            </dd>
                        </div>
                    </dl>
                </div>

                {viewer === null && (
                    <>
                        <Notice>
                            Masuk atau daftar dengan email{' '}
                            <strong>{invitation.email}</strong> untuk menerima
                            undangan ini.
                        </Notice>
                        <div className="grid gap-2 sm:grid-cols-2">
                            <Button asChild>
                                <Link href={login()}>Masuk</Link>
                            </Button>
                            <Button asChild variant="outline">
                                <Link href={register()}>Daftar akun baru</Link>
                            </Button>
                        </div>
                    </>
                )}

                {viewer !== null && !viewer.matches && (
                    <>
                        <Notice>
                            Anda masuk sebagai <strong>{viewer.email}</strong>,
                            tetapi undangan ini untuk{' '}
                            <strong>{invitation.email}</strong>. Keluar lalu
                            masuk dengan email yang diundang.
                        </Notice>
                        <Button asChild variant="outline">
                            <Link href={logout()} as="button">
                                Keluar
                            </Link>
                        </Button>
                    </>
                )}

                {viewer !== null && viewer.matches && !viewer.verified && (
                    <>
                        <Notice>
                            Verifikasi email Anda terlebih dahulu, lalu buka
                            kembali tautan undangan ini.
                        </Notice>
                        <Button asChild>
                            <Link href={notice()}>Verifikasi email</Link>
                        </Button>
                    </>
                )}

                {viewer !== null && viewer.matches && viewer.verified && (
                    <form
                        onSubmit={(event) => {
                            event.preventDefault();
                            form.post(accept.url(token));
                        }}
                        className="grid gap-3"
                    >
                        <InputError
                            message={
                                (form.errors as Record<string, string>)
                                    .invitation
                            }
                        />
                        <Button
                            type="submit"
                            size="lg"
                            disabled={form.processing}
                            data-test="accept-invitation-button"
                        >
                            {form.processing && <Spinner />}
                            Terima undangan
                        </Button>
                    </form>
                )}
            </div>
        </>
    );
}

InvitationShow.layout = {
    title: 'Undangan tim',
    description: 'Bergabung ke bisnis di Kasir by Rafli.',
};

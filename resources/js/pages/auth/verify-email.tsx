import { Form, Head, Link } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { logout } from '@/routes';
import { send } from '@/routes/verification';

export default function VerifyEmail({ status }: { status?: string }) {
    return (
        <>
            <Head title="Verifikasi email" />

            {status === 'verification-link-sent' && (
                <div className="mb-4 rounded-md border-2 border-foreground bg-lilac px-3 py-2 text-sm font-medium text-ink">
                    Tautan verifikasi baru sudah dikirim ke email yang Anda
                    daftarkan.
                </div>
            )}

            <Form {...send.form()} className="grid gap-3">
                {({ processing }) => (
                    <>
                        <Button disabled={processing}>
                            {processing && <Spinner />}
                            Kirim ulang email verifikasi
                        </Button>

                        <Button asChild variant="ghost">
                            <Link href={logout()} as="button">
                                Keluar
                            </Link>
                        </Button>
                    </>
                )}
            </Form>
        </>
    );
}

VerifyEmail.layout = {
    title: 'Verifikasi email Anda',
    description:
        'Kami sudah mengirim tautan verifikasi ke email Anda. Buka tautan itu untuk melanjutkan.',
};

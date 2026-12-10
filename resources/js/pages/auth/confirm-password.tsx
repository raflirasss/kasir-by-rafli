import { Form, Head, usePage } from '@inertiajs/react';
import { GoogleButton, OrDivider } from '@/components/google-button';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { store } from '@/routes/password/confirm';
import {
    index as confirmOptions,
    store as confirmStore,
} from '@/actions/Laravel/Passkeys/Http/Controllers/PasskeyConfirmationController';
import PasskeyVerify from '@/components/passkey-verify';

type Props = {
    /** False for accounts made with Google that have not set a password. */
    hasPassword?: boolean;
    googleConfirm?: boolean;
};

export default function ConfirmPassword({
    hasPassword = true,
    googleConfirm = false,
}: Props) {
    const errors = usePage().props.errors as Record<string, string>;

    return (
        <>
            <Head title="Konfirmasi" />

            {googleConfirm && (
                <div className="mb-6 grid gap-6">
                    <GoogleButton label="Konfirmasi dengan Google" />
                    <InputError message={errors.google} />
                    {hasPassword && <OrDivider />}
                </div>
            )}

            <PasskeyVerify
                routes={{
                    options: confirmOptions(),
                    submit: confirmStore(),
                }}
                label="Konfirmasi dengan passkey"
                loadingLabel="Mengonfirmasi..."
                separator={hasPassword ? 'Atau dengan kata sandi' : undefined}
            />

            {hasPassword ? (
                <Form {...store.form()} resetOnSuccess={['password']}>
                    {({ processing, errors: formErrors }) => (
                        <div className="space-y-6">
                            <div className="grid gap-2">
                                <Label htmlFor="password">Kata sandi</Label>
                                <PasswordInput
                                    id="password"
                                    name="password"
                                    placeholder="Kata sandi"
                                    autoComplete="current-password"
                                    autoFocus
                                />

                                <InputError message={formErrors.password} />
                            </div>

                            <div className="flex items-center">
                                <Button
                                    className="w-full"
                                    disabled={processing}
                                    data-test="confirm-password-button"
                                >
                                    {processing && <Spinner />}
                                    Konfirmasi
                                </Button>
                            </div>
                        </div>
                    )}
                </Form>
            ) : (
                !googleConfirm && (
                    <p className="text-sm text-muted-foreground">
                        Akun ini belum punya kata sandi dan masuk dengan Google
                        sedang tidak tersedia. Hubungi pemilik aplikasi.
                    </p>
                )
            )}
        </>
    );
}

ConfirmPassword.layout = {
    title: 'Konfirmasi dulu',
    description:
        'Bagian ini sensitif. Konfirmasi bahwa ini memang Anda sebelum melanjutkan.',
};

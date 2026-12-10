import { Head, Link, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { Field } from '@/components/form-field';
import InputError from '@/components/input-error';
import { NativeSelect } from '@/components/native-select';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { cn } from '@/lib/utils';
import { dashboard } from '@/routes';
import { store } from '@/routes/onboarding';
import type { Option } from '@/types';

type Props = {
    businessTypes: Option[];
    timezones: Option[];
    hasBusiness: boolean;
};

export default function OnboardingCreate({
    businessTypes,
    timezones,
    hasBusiness,
}: Props) {
    const form = useForm({
        name: '',
        business_type: '',
        timezone: timezones[0]?.value ?? 'Asia/Jakarta',
        city: '',
        phone: '',
        branch_name: '',
    });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.post(store.url());
    };

    return (
        <>
            <Head title="Daftarkan bisnis" />
            <form onSubmit={submit} className="grid gap-6">
                <Field
                    label="Nama bisnis"
                    htmlFor="name"
                    error={form.errors.name}
                >
                    <Input
                        id="name"
                        value={form.data.name}
                        onChange={(event) =>
                            form.setData('name', event.target.value)
                        }
                        placeholder="mis. Kopi Senja"
                        autoFocus
                        required
                        aria-invalid={!!form.errors.name}
                    />
                </Field>

                <fieldset className="grid gap-1.5">
                    <legend className="mb-1.5 text-sm font-semibold">
                        Jenis usaha
                    </legend>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                        {businessTypes.map((type) => {
                            const selected =
                                form.data.business_type === type.value;

                            return (
                                <label
                                    key={type.value}
                                    className={cn(
                                        'flex min-h-11 cursor-pointer items-center rounded-md border-2 border-foreground px-3 py-2 text-sm font-medium has-focus-visible:shadow-brutal-sm',
                                        selected
                                            ? 'bg-sun text-ink shadow-brutal-sm'
                                            : 'bg-card hover:bg-muted',
                                    )}
                                >
                                    <input
                                        type="radio"
                                        name="business_type"
                                        value={type.value}
                                        checked={selected}
                                        onChange={() =>
                                            form.setData(
                                                'business_type',
                                                type.value,
                                            )
                                        }
                                        className="sr-only"
                                        required
                                    />
                                    {type.label}
                                </label>
                            );
                        })}
                    </div>
                    <InputError message={form.errors.business_type} />
                </fieldset>

                <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Kota" htmlFor="city" error={form.errors.city}>
                        <Input
                            id="city"
                            value={form.data.city}
                            onChange={(event) =>
                                form.setData('city', event.target.value)
                            }
                            placeholder="mis. Bandung"
                        />
                    </Field>
                    <Field
                        label="Zona waktu"
                        htmlFor="timezone"
                        error={form.errors.timezone}
                    >
                        <NativeSelect
                            id="timezone"
                            value={form.data.timezone}
                            onChange={(event) =>
                                form.setData('timezone', event.target.value)
                            }
                        >
                            {timezones.map((zone) => (
                                <option key={zone.value} value={zone.value}>
                                    {zone.label}
                                </option>
                            ))}
                        </NativeSelect>
                    </Field>
                    <Field
                        label="Nomor telepon"
                        htmlFor="phone"
                        error={form.errors.phone}
                    >
                        <Input
                            id="phone"
                            type="tel"
                            value={form.data.phone}
                            onChange={(event) =>
                                form.setData('phone', event.target.value)
                            }
                            placeholder="08xx-xxxx-xxxx"
                        />
                    </Field>
                    <Field
                        label="Nama cabang pertama"
                        htmlFor="branch_name"
                        error={form.errors.branch_name}
                        hint="Kosongkan untuk memakai “Pusat”."
                    >
                        <Input
                            id="branch_name"
                            value={form.data.branch_name}
                            onChange={(event) =>
                                form.setData('branch_name', event.target.value)
                            }
                            placeholder="Pusat"
                        />
                    </Field>
                </div>

                <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
                    {hasBusiness ? (
                        <Button asChild variant="ghost">
                            <Link href={dashboard()}>Kembali ke dasbor</Link>
                        </Button>
                    ) : (
                        <span />
                    )}
                    <Button
                        type="submit"
                        size="lg"
                        disabled={form.processing}
                        data-test="register-business-button"
                    >
                        {form.processing && <Spinner />}
                        Buat bisnis
                    </Button>
                </div>
            </form>
        </>
    );
}

OnboardingCreate.layout = {
    title: 'Daftarkan bisnis Anda',
    description:
        'Satu menit saja. Cabang, tim, dan peran bisa diatur setelah ini.',
    size: 'lg',
};

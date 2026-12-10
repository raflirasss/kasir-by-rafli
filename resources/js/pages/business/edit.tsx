import { Head, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { Field } from '@/components/form-field';
import { NativeSelect } from '@/components/native-select';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';
import { edit, update } from '@/routes/business';
import type { Option } from '@/types';

type Props = {
    business: {
        name: string;
        business_type: string;
        timezone: string;
        phone: string | null;
        email: string | null;
        address: string | null;
        city: string | null;
        currency: string;
    };
    businessTypes: Option[];
    timezones: Option[];
};

export default function BusinessEdit({
    business,
    businessTypes,
    timezones,
}: Props) {
    const form = useForm({
        name: business.name,
        business_type: business.business_type,
        timezone: business.timezone,
        phone: business.phone ?? '',
        email: business.email ?? '',
        address: business.address ?? '',
        city: business.city ?? '',
    });

    const zones = timezones.some((zone) => zone.value === business.timezone)
        ? timezones
        : [
              ...timezones,
              { value: business.timezone, label: business.timezone },
          ];

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.patch(update.url(), { preserveScroll: true });
    };

    return (
        <>
            <Head title="Profil bisnis" />
            <div className="grid gap-6 p-4 md:p-6">
                <PageHeader
                    title="Profil bisnis"
                    description="Identitas bisnis Anda. Nantinya dipakai di struk dan laporan."
                />

                <Card className="max-w-3xl">
                    <CardContent>
                        <form onSubmit={submit} className="grid gap-5">
                            <div className="grid gap-4 sm:grid-cols-2">
                                <Field
                                    label="Nama bisnis"
                                    htmlFor="name"
                                    error={form.errors.name}
                                >
                                    <Input
                                        id="name"
                                        value={form.data.name}
                                        onChange={(event) =>
                                            form.setData(
                                                'name',
                                                event.target.value,
                                            )
                                        }
                                        required
                                    />
                                </Field>
                                <Field
                                    label="Jenis usaha"
                                    htmlFor="business_type"
                                    error={form.errors.business_type}
                                >
                                    <NativeSelect
                                        id="business_type"
                                        value={form.data.business_type}
                                        onChange={(event) =>
                                            form.setData(
                                                'business_type',
                                                event.target.value,
                                            )
                                        }
                                    >
                                        {businessTypes.map((type) => (
                                            <option
                                                key={type.value}
                                                value={type.value}
                                            >
                                                {type.label}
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
                                            form.setData(
                                                'phone',
                                                event.target.value,
                                            )
                                        }
                                    />
                                </Field>
                                <Field
                                    label="Email bisnis"
                                    htmlFor="email"
                                    error={form.errors.email}
                                >
                                    <Input
                                        id="email"
                                        type="email"
                                        value={form.data.email}
                                        onChange={(event) =>
                                            form.setData(
                                                'email',
                                                event.target.value,
                                            )
                                        }
                                    />
                                </Field>
                                <Field
                                    label="Kota"
                                    htmlFor="city"
                                    error={form.errors.city}
                                >
                                    <Input
                                        id="city"
                                        value={form.data.city}
                                        onChange={(event) =>
                                            form.setData(
                                                'city',
                                                event.target.value,
                                            )
                                        }
                                    />
                                </Field>
                                <Field
                                    label="Zona waktu"
                                    htmlFor="timezone"
                                    error={form.errors.timezone}
                                    hint={`Mata uang: ${business.currency}`}
                                >
                                    <NativeSelect
                                        id="timezone"
                                        value={form.data.timezone}
                                        onChange={(event) =>
                                            form.setData(
                                                'timezone',
                                                event.target.value,
                                            )
                                        }
                                    >
                                        {zones.map((zone) => (
                                            <option
                                                key={zone.value}
                                                value={zone.value}
                                            >
                                                {zone.label}
                                            </option>
                                        ))}
                                    </NativeSelect>
                                </Field>
                            </div>
                            <Field
                                label="Alamat"
                                htmlFor="address"
                                error={form.errors.address}
                            >
                                <Textarea
                                    id="address"
                                    value={form.data.address}
                                    onChange={(event) =>
                                        form.setData(
                                            'address',
                                            event.target.value,
                                        )
                                    }
                                    rows={3}
                                />
                            </Field>
                            <div>
                                <Button
                                    type="submit"
                                    disabled={form.processing}
                                >
                                    {form.processing && <Spinner />}
                                    Simpan perubahan
                                </Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>
            </div>
        </>
    );
}

BusinessEdit.layout = {
    breadcrumbs: [{ title: 'Profil bisnis', href: edit() }],
};

import { Head, Link, router, useForm } from '@inertiajs/react';
import { Search } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { CheckRow } from '@/components/check-row';
import { Field } from '@/components/form-field';
import { MoneyInput } from '@/components/money-input';
import { PageHeader } from '@/components/page-header';
import { Pager } from '@/components/pager';
import type { Paginated } from '@/components/pager';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { formatDate } from '@/lib/format';
import { formatNumber, formatRupiah } from '@/lib/money';
import { index, program as saveProgram, show } from '@/routes/customers';

type Row = {
    id: string;
    name: string;
    phone: string | null;
    points: number;
    marketing_consent: boolean;
    created_at: string | null;
};

type Program = {
    enabled: boolean;
    spend_per_point: number;
    point_value: number;
};

export default function Customers({
    customers,
    filters,
    program,
    timezone,
}: {
    customers: Paginated<Row>;
    filters: { search: string };
    program: Program;
    timezone: string;
}) {
    const [search, setSearch] = useState(filters.search);

    const submit = (event: FormEvent) => {
        event.preventDefault();
        router.get(
            index.url(),
            search.trim() === '' ? {} : { search: search.trim() },
            { preserveState: true, preserveScroll: true },
        );
    };

    return (
        <>
            <Head title="Pelanggan" />
            <div className="grid gap-6 p-4 md:p-6">
                <PageHeader
                    title="Pelanggan & poin"
                    description="Pelanggan didaftarkan kasir dengan persetujuan mereka. Data bisa diperbaiki, diunduh, atau dihapus atas permintaan pelanggan."
                />

                <ProgramCard program={program} />

                <Card>
                    <CardHeader>
                        <CardTitle>Daftar pelanggan</CardTitle>
                        <CardDescription>
                            {formatNumber(customers.total)} pelanggan terdaftar.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="grid gap-4">
                        <form onSubmit={submit} className="flex gap-2">
                            <div className="relative flex-1">
                                <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
                                <Input
                                    value={search}
                                    onChange={(event) =>
                                        setSearch(event.target.value)
                                    }
                                    placeholder="Nama atau nomor HP"
                                    aria-label="Cari pelanggan"
                                    className="pl-9"
                                />
                            </div>
                            <Button type="submit" variant="outline">
                                Cari
                            </Button>
                        </form>

                        {customers.data.length === 0 ? (
                            <p className="text-sm text-muted-foreground">
                                {filters.search
                                    ? 'Tidak ada pelanggan yang cocok.'
                                    : 'Belum ada pelanggan. Kasir bisa mendaftarkan pelanggan dari layar kasir saat program poin aktif.'}
                            </p>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm">
                                    <thead>
                                        <tr className="border-b-2 border-foreground text-left">
                                            <th className="px-2 py-1.5">
                                                Nama
                                            </th>
                                            <th className="px-2 py-1.5">
                                                Nomor HP
                                            </th>
                                            <th className="px-2 py-1.5 text-right">
                                                Poin
                                            </th>
                                            <th className="px-2 py-1.5">
                                                Terdaftar
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {customers.data.map((row) => (
                                            <tr
                                                key={row.id}
                                                className="border-b border-foreground/20"
                                            >
                                                <td className="px-2 py-1.5 font-semibold">
                                                    <Link
                                                        href={show.url(row.id)}
                                                        className="underline-offset-4 hover:underline"
                                                    >
                                                        {row.name}
                                                    </Link>
                                                </td>
                                                <td className="num px-2 py-1.5">
                                                    {row.phone}
                                                </td>
                                                <td className="num px-2 py-1.5 text-right">
                                                    {formatNumber(row.points)}
                                                </td>
                                                <td className="px-2 py-1.5 whitespace-nowrap">
                                                    {row.created_at
                                                        ? formatDate(
                                                              row.created_at,
                                                              timezone,
                                                          )
                                                        : '—'}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                        <Pager page={customers} />
                    </CardContent>
                </Card>
            </div>
        </>
    );
}

function ProgramCard({ program }: { program: Program }) {
    const form = useForm(program);
    const example = 100_000;
    const earned = Math.floor(example / Math.max(1, form.data.spend_per_point));

    return (
        <Card>
            <CardHeader>
                <CardTitle>Program poin</CardTitle>
                <CardDescription>
                    Poin dihitung dari belanja tanpa pajak, setelah bagian yang
                    dibayar dengan poin. Transaksi yang dibatalkan atau
                    di-refund mengembalikan poin yang dipakai dan menarik poin
                    yang didapat.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <form
                    onSubmit={(event) => {
                        event.preventDefault();
                        form.put(saveProgram.url(), { preserveScroll: true });
                    }}
                    className="grid gap-4 md:grid-cols-2"
                >
                    <CheckRow
                        checked={form.data.enabled}
                        onChange={(enabled) => form.setData('enabled', enabled)}
                        label="Program poin aktif"
                        description="Kasir bisa mendaftarkan pelanggan dan memakai poin saat membayar."
                        className="md:col-span-2"
                    />
                    <Field
                        label="Belanja untuk 1 poin"
                        htmlFor="spend-per-point"
                        error={form.errors.spend_per_point}
                    >
                        <MoneyInput
                            id="spend-per-point"
                            value={form.data.spend_per_point}
                            onValueChange={(value) =>
                                form.setData('spend_per_point', value)
                            }
                        />
                    </Field>
                    <Field
                        label="Nilai 1 poin saat dipakai"
                        htmlFor="point-value"
                        error={form.errors.point_value}
                    >
                        <MoneyInput
                            id="point-value"
                            value={form.data.point_value}
                            onValueChange={(value) =>
                                form.setData('point_value', value)
                            }
                        />
                    </Field>
                    <p className="num text-sm text-muted-foreground md:col-span-2">
                        Contoh: belanja {formatRupiah(example)} (tanpa pajak)
                        dapat {formatNumber(earned)} poin, senilai{' '}
                        {formatRupiah(earned * form.data.point_value)} saat
                        dipakai.
                    </p>
                    <div className="md:col-span-2">
                        <Button disabled={form.processing || !form.isDirty}>
                            {form.processing && <Spinner />}
                            Simpan
                        </Button>
                    </div>
                </form>
            </CardContent>
        </Card>
    );
}

Customers.layout = {
    breadcrumbs: [{ title: 'Pelanggan', href: index() }],
};

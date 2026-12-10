import { usePage } from '@inertiajs/react';
import { Search, UserPlus, UserRound, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { CheckRow } from '@/components/check-row';
import { Field } from '@/components/form-field';
import { Button } from '@/components/ui/button';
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
import { requestJson } from '@/lib/http';
import { formatNumber } from '@/lib/money';
import { search, store } from '@/routes/pos/customers';

export type CustomerCard = {
    id: string;
    name: string;
    /** Masked: 0812****7890. */
    phone: string | null;
    points: number;
};

/**
 * The customer on this sale, for loyalty points. Optional, online only.
 */
export function CustomerPicker({
    customer,
    onChange,
}: {
    customer: CustomerCard | null;
    onChange: (customer: CustomerCard | null) => void;
}) {
    const [open, setOpen] = useState(false);

    return (
        <div className="flex items-center gap-2 border-t-2 border-foreground px-4 py-2.5 text-sm">
            <UserRound className="size-4 shrink-0" />
            {customer ? (
                <>
                    <span className="min-w-0 flex-1 truncate">
                        <span className="font-semibold">{customer.name}</span>
                        <span className="num text-muted-foreground">
                            {' '}
                            · {formatNumber(customer.points)} poin
                        </span>
                    </span>
                    <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="size-8"
                        aria-label="Lepas pelanggan"
                        onClick={() => onChange(null)}
                    >
                        <X />
                    </Button>
                </>
            ) : (
                <button
                    type="button"
                    className="flex-1 text-left font-semibold underline-offset-4 hover:underline"
                    onClick={() => setOpen(true)}
                >
                    Pelanggan (poin)
                </button>
            )}
            {open && (
                <CustomerDialog
                    onClose={() => setOpen(false)}
                    onPick={(picked) => {
                        onChange(picked);
                        setOpen(false);
                    }}
                />
            )}
        </div>
    );
}

function CustomerDialog({
    onClose,
    onPick,
}: {
    onClose: () => void;
    onPick: (customer: CustomerCard) => void;
}) {
    const business = usePage().props.tenancy.tenant?.name ?? 'bisnis ini';
    const [query, setQuery] = useState('');
    const [matches, setMatches] = useState<CustomerCard[] | null>(null);
    const [searching, setSearching] = useState(false);
    const [registering, setRegistering] = useState(false);
    const [form, setForm] = useState({
        name: '',
        phone: '',
        email: '',
        consent: false,
        marketing_consent: false,
    });
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        const q = query.trim();

        if (q.length < 3) {
            setMatches(null);

            return;
        }

        const controller = new AbortController();
        const timer = window.setTimeout(async () => {
            setSearching(true);

            try {
                const result = await requestJson<{
                    customers: CustomerCard[];
                }>(search.url({ query: { q } }), {
                    signal: controller.signal,
                });
                setMatches(result.ok ? result.data.customers : []);
            } catch {
                // Aborted or offline; the next keystroke tries again.
            } finally {
                setSearching(false);
            }
        }, 300);

        return () => {
            window.clearTimeout(timer);
            controller.abort();
        };
    }, [query]);

    const register = async (event: FormEvent) => {
        event.preventDefault();
        setSaving(true);
        setErrors({});

        try {
            const result = await requestJson<{ customer: CustomerCard }>(
                store.url(),
                {
                    method: 'POST',
                    body: { ...form, email: form.email.trim() || null },
                },
            );

            if (result.ok) {
                onPick(result.data.customer);
            } else {
                setErrors(result.errors);
            }
        } catch {
            setErrors({ form: 'Tidak ada koneksi. Coba lagi saat online.' });
        } finally {
            setSaving(false);
        }
    };

    return (
        <Dialog open onOpenChange={(value) => !value && !saving && onClose()}>
            <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-md">
                {registering ? (
                    <form onSubmit={register} className="grid gap-4">
                        <DialogHeader>
                            <DialogTitle>Daftar pelanggan</DialogTitle>
                            <DialogDescription>
                                Hanya untuk program poin. Tanyakan persetujuan
                                pelanggan sebelum menyimpan.
                            </DialogDescription>
                        </DialogHeader>
                        <Field
                            label="Nama"
                            htmlFor="customer-name"
                            error={errors.name}
                        >
                            <Input
                                id="customer-name"
                                value={form.name}
                                maxLength={80}
                                autoFocus
                                onChange={(event) =>
                                    setForm({
                                        ...form,
                                        name: event.target.value,
                                    })
                                }
                            />
                        </Field>
                        <Field
                            label="Nomor HP"
                            htmlFor="customer-phone"
                            error={errors.phone}
                            hint="Dipakai untuk mencari pelanggan saat belanja lagi."
                        >
                            <Input
                                id="customer-phone"
                                type="tel"
                                inputMode="tel"
                                value={form.phone}
                                maxLength={24}
                                placeholder="0812 3456 7890"
                                onChange={(event) =>
                                    setForm({
                                        ...form,
                                        phone: event.target.value,
                                    })
                                }
                            />
                        </Field>
                        <Field
                            label="Email (opsional)"
                            htmlFor="customer-email"
                            error={errors.email}
                        >
                            <Input
                                id="customer-email"
                                type="email"
                                value={form.email}
                                maxLength={120}
                                onChange={(event) =>
                                    setForm({
                                        ...form,
                                        email: event.target.value,
                                    })
                                }
                            />
                        </Field>
                        <div className="grid gap-2">
                            <CheckRow
                                checked={form.consent}
                                onChange={(consent) =>
                                    setForm({ ...form, consent })
                                }
                                label="Pelanggan setuju datanya disimpan"
                                description={`Nama dan nomor HP disimpan oleh ${business} untuk program poin, dan bisa dihapus kapan saja atas permintaan.`}
                            />
                            {errors.consent && (
                                <p className="text-sm text-destructive">
                                    {errors.consent}
                                </p>
                            )}
                            <CheckRow
                                checked={form.marketing_consent}
                                onChange={(marketing_consent) =>
                                    setForm({ ...form, marketing_consent })
                                }
                                label="Boleh dihubungi untuk promo (opsional)"
                            />
                        </div>
                        {errors.form && (
                            <p
                                role="alert"
                                className="text-sm text-destructive"
                            >
                                {errors.form}
                            </p>
                        )}
                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setRegistering(false)}
                                disabled={saving}
                            >
                                Kembali
                            </Button>
                            <Button
                                type="submit"
                                disabled={
                                    saving ||
                                    !form.consent ||
                                    form.name.trim().length < 2 ||
                                    form.phone.trim().length < 8
                                }
                            >
                                {saving ? <Spinner /> : <UserPlus />}
                                Daftarkan
                            </Button>
                        </DialogFooter>
                    </form>
                ) : (
                    <div className="grid gap-4">
                        <DialogHeader>
                            <DialogTitle>Pelanggan</DialogTitle>
                            <DialogDescription>
                                Cari dengan nomor HP lengkap atau nama.
                            </DialogDescription>
                        </DialogHeader>
                        <div className="relative">
                            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
                            <Input
                                value={query}
                                autoFocus
                                aria-label="Cari pelanggan"
                                placeholder="0812… atau nama"
                                className="pl-9"
                                onChange={(event) =>
                                    setQuery(event.target.value)
                                }
                            />
                        </div>
                        <div className="grid min-h-16 content-start gap-2">
                            {searching && <Spinner />}
                            {!searching && matches?.length === 0 && (
                                <p className="text-sm text-muted-foreground">
                                    Tidak ditemukan.
                                </p>
                            )}
                            {matches?.map((match) => (
                                <button
                                    key={match.id}
                                    type="button"
                                    onClick={() => onPick(match)}
                                    className="flex items-center justify-between gap-3 rounded-md border-2 border-foreground bg-card px-3 py-2 text-left text-sm hover:bg-muted"
                                >
                                    <span className="min-w-0">
                                        <span className="block truncate font-semibold">
                                            {match.name}
                                        </span>
                                        <span className="num text-xs text-muted-foreground">
                                            {match.phone}
                                        </span>
                                    </span>
                                    <span className="num shrink-0 font-semibold">
                                        {formatNumber(match.points)} poin
                                    </span>
                                </button>
                            ))}
                        </div>
                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setRegistering(true)}
                            >
                                <UserPlus />
                                Daftar baru
                            </Button>
                        </DialogFooter>
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
}

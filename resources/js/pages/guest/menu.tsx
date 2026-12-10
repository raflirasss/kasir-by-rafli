import { Head, Link, router } from '@inertiajs/react';
import { Minus, Plus, ShoppingBag, Trash2, Utensils } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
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
import { Label } from '@/components/ui/label';
import { firstError } from '@/lib/errors';
import { formatRupiah, quote, uuid } from '@/lib/money';
import { cn } from '@/lib/utils';
import { order as orderPage } from '@/routes/guest';
import { store } from '@/routes/guest/orders';

type Option = { id: string; name: string; price_delta: number };

type Group = {
    id: string;
    name: string;
    min: number;
    max: number;
    rule: string;
    options: Option[];
};

type Product = {
    id: string;
    name: string;
    category_id: string | null;
    tax: { name: string; rate_bp: number; inclusive: boolean } | null;
    variants: { id: string; name: string | null; price: number }[];
    modifier_groups: Group[];
};

type Props = {
    token: string;
    business: string;
    branch: string;
    table: string;
    categories: { id: string; name: string }[];
    products: Product[];
    service_charge_bp: number;
    orders: {
        ref: string;
        number: string;
        grand_total: number;
        status: string;
    }[];
};

type Line = {
    key: string;
    variantId: string;
    modifierIds: string[];
    quantity: number;
    note: string;
};

type Stored = { lines: Line[]; clientUuid: string; name: string };

/**
 * The menu a guest sees after scanning a table's QR code. The cart stays on
 * the phone until it is sent; the server prices the order again and staff
 * confirm it before the kitchen starts. Payment happens at the till.
 */
export default function GuestMenu({
    token,
    business,
    branch,
    table,
    categories,
    products,
    service_charge_bp,
    orders,
}: Props) {
    const storageKey = `kasir.guest.${token}`;
    const [stored, setStored] = useState<Stored>(() => {
        try {
            const raw = window.localStorage.getItem(storageKey);

            if (raw) {
                return JSON.parse(raw) as Stored;
            }
        } catch {
            // Private mode or bad data: start empty.
        }

        return { lines: [], clientUuid: uuid(), name: '' };
    });
    const [category, setCategory] = useState<string | null>(null);
    const [picking, setPicking] = useState<Product | null>(null);
    const [reviewing, setReviewing] = useState(false);
    const [processing, setProcessing] = useState(false);
    const [error, setError] = useState<string>();

    useEffect(() => {
        try {
            window.localStorage.setItem(storageKey, JSON.stringify(stored));
        } catch {
            // Not saved; the cart still works for this visit.
        }
    }, [storageKey, stored]);

    const variants = useMemo(() => {
        const map = new Map<
            string,
            { product: Product; variant: Product['variants'][number] }
        >();

        for (const product of products) {
            for (const variant of product.variants) {
                map.set(variant.id, { product, variant });
            }
        }

        return map;
    }, [products]);

    const options = useMemo(() => {
        const map = new Map<string, Option>();

        for (const product of products) {
            for (const group of product.modifier_groups) {
                for (const option of group.options) {
                    map.set(option.id, option);
                }
            }
        }

        return map;
    }, [products]);

    // Lines whose item left the menu since they were added are dropped.
    const lines = stored.lines
        .map((line) => {
            const entry = variants.get(line.variantId);
            const modifiers = line.modifierIds
                .map((id) => options.get(id))
                .filter((option) => option !== undefined);

            if (!entry || modifiers.length !== line.modifierIds.length) {
                return null;
            }

            const unit =
                entry.variant.price +
                modifiers.reduce((sum, option) => sum + option.price_delta, 0);

            return { line, entry, modifiers, amount: unit * line.quantity };
        })
        .filter((line) => line !== null);

    const totals = quote(
        lines.map(({ entry, amount }) => ({
            amount,
            rateBp: entry.product.tax?.rate_bp ?? 0,
            inclusive: entry.product.tax?.inclusive ?? false,
        })),
        null,
        service_charge_bp,
    );
    const count = lines.reduce((sum, { line }) => sum + line.quantity, 0);

    const shown = products.filter(
        (product) => category === null || product.category_id === category,
    );

    const add = (
        variantId: string,
        modifierIds: string[],
        quantity: number,
        note: string,
    ) => {
        const sorted = [...modifierIds].sort();
        const key = `${variantId}|${sorted.join(',')}|${note.trim()}`;

        setStored((current) => {
            const existing = current.lines.find((line) => line.key === key);

            return {
                ...current,
                lines: existing
                    ? current.lines.map((line) =>
                          line.key === key
                              ? {
                                    ...line,
                                    quantity: Math.min(
                                        50,
                                        line.quantity + quantity,
                                    ),
                                }
                              : line,
                      )
                    : [
                          ...current.lines,
                          {
                              key,
                              variantId,
                              modifierIds: sorted,
                              quantity,
                              note: note.trim(),
                          },
                      ],
            };
        });
    };

    const changeQuantity = (key: string, delta: number) =>
        setStored((current) => ({
            ...current,
            lines: current.lines
                .map((line) =>
                    line.key === key
                        ? {
                              ...line,
                              quantity: Math.min(50, line.quantity + delta),
                          }
                        : line,
                )
                .filter((line) => line.quantity > 0),
        }));

    const send = (event: FormEvent) => {
        event.preventDefault();

        router.post(
            store.url(token),
            {
                client_uuid: stored.clientUuid,
                customer_name: stored.name.trim(),
                items: lines.map(({ line }) => ({
                    variant_id: line.variantId,
                    quantity: line.quantity,
                    note: line.note || null,
                    modifier_option_ids: line.modifierIds,
                })),
                expected_total: totals.total,
            },
            {
                onStart: () => {
                    setProcessing(true);
                    setError(undefined);
                },
                onFinish: () => setProcessing(false),
                onSuccess: () => {
                    try {
                        window.localStorage.removeItem(storageKey);
                    } catch {
                        // Nothing to clean.
                    }
                },
                onError: (errors) => setError(firstError(errors)),
            },
        );
    };

    return (
        <>
            <Head title={`Menu · Meja ${table}`} />
            <div className="mx-auto flex min-h-svh max-w-xl flex-col bg-background pb-28">
                <header className="border-b-2 border-foreground bg-sun px-4 py-4 text-ink">
                    <p className="text-xs font-semibold tracking-wide uppercase">
                        {business} · {branch}
                    </p>
                    <h1 className="font-display text-2xl font-bold">
                        Meja {table}
                    </h1>
                    <p className="text-sm">
                        Pilih menu, kirim pesanan, lalu bayar di kasir.
                    </p>
                </header>

                {orders.length > 0 && (
                    <section
                        aria-label="Pesanan dari meja ini"
                        className="grid gap-2 border-b-2 border-foreground px-4 py-3"
                    >
                        <p className="text-sm font-semibold">
                            Pesanan dari meja ini
                        </p>
                        {orders.map((item) => (
                            <Link
                                key={item.ref}
                                href={orderPage({ token, ref: item.ref })}
                                className="flex items-center justify-between rounded-md border-2 border-foreground bg-card px-3 py-2 text-sm"
                            >
                                <span className="num">
                                    {formatRupiah(item.grand_total)}
                                </span>
                                <span className="font-semibold">
                                    {item.status} →
                                </span>
                            </Link>
                        ))}
                    </section>
                )}

                {categories.length > 0 && (
                    <nav
                        aria-label="Kategori"
                        className="flex gap-2 overflow-x-auto px-4 py-3"
                    >
                        {[{ id: null, name: 'Semua' }, ...categories].map(
                            (item) => (
                                <button
                                    key={item.id ?? 'all'}
                                    type="button"
                                    onClick={() => setCategory(item.id)}
                                    aria-pressed={category === item.id}
                                    className={cn(
                                        'shrink-0 rounded-full border-2 border-foreground px-3 py-1 text-sm font-semibold',
                                        category === item.id
                                            ? 'bg-foreground text-background'
                                            : 'bg-card',
                                    )}
                                >
                                    {item.name}
                                </button>
                            ),
                        )}
                    </nav>
                )}

                <ul className="grid gap-2 px-4">
                    {shown.map((product) => {
                        const from = Math.min(
                            ...product.variants.map((variant) => variant.price),
                        );

                        return (
                            <li key={product.id}>
                                <button
                                    type="button"
                                    onClick={() => setPicking(product)}
                                    className="flex w-full items-center justify-between gap-3 rounded-md border-2 border-foreground bg-card px-3 py-3 text-left shadow-[3px_3px_0_0_var(--foreground)] active:translate-x-px active:translate-y-px active:shadow-none"
                                >
                                    <span className="font-semibold">
                                        {product.name}
                                    </span>
                                    <span className="num shrink-0 text-sm">
                                        {product.variants.length > 1 &&
                                            'mulai '}
                                        {formatRupiah(from)}
                                    </span>
                                </button>
                            </li>
                        );
                    })}
                </ul>

                {shown.length === 0 && (
                    <p className="flex items-center gap-2 px-4 py-8 text-muted-foreground">
                        <Utensils className="size-4" />
                        Belum ada menu di kategori ini.
                    </p>
                )}
            </div>

            {count > 0 && (
                <div className="fixed inset-x-0 bottom-0 border-t-2 border-foreground bg-background p-3">
                    <Button
                        size="lg"
                        className="mx-auto flex w-full max-w-xl text-base"
                        onClick={() => {
                            setError(undefined);
                            setReviewing(true);
                        }}
                    >
                        <ShoppingBag />
                        Lihat pesanan ({count})
                        <span className="num ml-auto">
                            {formatRupiah(totals.total)}
                        </span>
                    </Button>
                </div>
            )}

            {picking && (
                <Picker
                    product={picking}
                    onClose={() => setPicking(null)}
                    onAdd={(variantId, modifierIds, quantity, note) => {
                        add(variantId, modifierIds, quantity, note);
                        setPicking(null);
                    }}
                />
            )}

            <Dialog open={reviewing} onOpenChange={setReviewing}>
                <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Pesanan Anda · Meja {table}</DialogTitle>
                        <DialogDescription>
                            Kasir mengonfirmasi pesanan ini, lalu dapur mulai
                            membuat. Bayar di kasir.
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={send} className="grid gap-4">
                        <ul className="grid gap-2">
                            {lines.map(({ line, entry, modifiers, amount }) => (
                                <li
                                    key={line.key}
                                    className="grid gap-1 rounded-md border-2 border-foreground px-3 py-2"
                                >
                                    <div className="flex justify-between gap-2">
                                        <span className="font-semibold">
                                            {entry.product.name}
                                            {entry.variant.name &&
                                                ` · ${entry.variant.name}`}
                                        </span>
                                        <span className="num shrink-0 whitespace-nowrap">
                                            {formatRupiah(amount)}
                                        </span>
                                    </div>
                                    {modifiers.length > 0 && (
                                        <p className="text-xs text-muted-foreground">
                                            {modifiers
                                                .map((option) => option.name)
                                                .join(', ')}
                                        </p>
                                    )}
                                    {line.note && (
                                        <p className="text-xs italic">
                                            “{line.note}”
                                        </p>
                                    )}
                                    <div className="flex items-center gap-2">
                                        <Button
                                            type="button"
                                            size="icon"
                                            variant="outline"
                                            aria-label={`Kurangi ${entry.product.name}`}
                                            onClick={() =>
                                                changeQuantity(line.key, -1)
                                            }
                                        >
                                            {line.quantity === 1 ? (
                                                <Trash2 />
                                            ) : (
                                                <Minus />
                                            )}
                                        </Button>
                                        <span className="num w-6 text-center font-bold">
                                            {line.quantity}
                                        </span>
                                        <Button
                                            type="button"
                                            size="icon"
                                            variant="outline"
                                            aria-label={`Tambah ${entry.product.name}`}
                                            onClick={() =>
                                                changeQuantity(line.key, 1)
                                            }
                                        >
                                            <Plus />
                                        </Button>
                                    </div>
                                </li>
                            ))}
                        </ul>

                        <dl className="grid gap-1 text-sm">
                            <div className="flex justify-between">
                                <dt>Subtotal</dt>
                                <dd className="num">
                                    {formatRupiah(totals.subtotal)}
                                </dd>
                            </div>
                            {totals.serviceCharge > 0 && (
                                <div className="flex justify-between">
                                    <dt>Biaya layanan</dt>
                                    <dd className="num">
                                        {formatRupiah(totals.serviceCharge)}
                                    </dd>
                                </div>
                            )}
                            {totals.tax > 0 && (
                                <div className="flex justify-between">
                                    <dt>Pajak</dt>
                                    <dd className="num">
                                        {formatRupiah(totals.tax)}
                                    </dd>
                                </div>
                            )}
                            <div className="flex justify-between text-base font-bold">
                                <dt>Total</dt>
                                <dd className="num">
                                    {formatRupiah(totals.total)}
                                </dd>
                            </div>
                        </dl>

                        <div className="grid gap-1.5">
                            <Label htmlFor="guest-name">Nama Anda</Label>
                            <Input
                                id="guest-name"
                                value={stored.name}
                                maxLength={60}
                                required
                                minLength={2}
                                autoComplete="given-name"
                                placeholder="Untuk dipanggil saat pesanan siap"
                                onChange={(event) =>
                                    setStored((current) => ({
                                        ...current,
                                        name: event.target.value,
                                    }))
                                }
                            />
                        </div>

                        {error && (
                            <p
                                role="alert"
                                className="rounded-md border-2 border-foreground bg-coral px-3 py-2 text-sm font-medium text-ink"
                            >
                                {error}
                            </p>
                        )}

                        <DialogFooter>
                            <Button
                                type="submit"
                                size="lg"
                                className="w-full"
                                disabled={processing || lines.length === 0}
                            >
                                Kirim pesanan
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </>
    );
}

function Picker({
    product,
    onAdd,
    onClose,
}: {
    product: Product;
    onAdd: (
        variantId: string,
        modifierIds: string[],
        quantity: number,
        note: string,
    ) => void;
    onClose: () => void;
}) {
    const [variantId, setVariantId] = useState<string | null>(
        product.variants.length === 1 ? product.variants[0].id : null,
    );
    const [chosen, setChosen] = useState<Record<string, string[]>>({});
    const [quantity, setQuantity] = useState(1);
    const [note, setNote] = useState('');

    const toggle = (group: Group, optionId: string) =>
        setChosen((current) => {
            const picked = current[group.id] ?? [];

            if (picked.includes(optionId)) {
                return {
                    ...current,
                    [group.id]: picked.filter((id) => id !== optionId),
                };
            }

            if (group.max === 1) {
                return { ...current, [group.id]: [optionId] };
            }

            return picked.length >= group.max
                ? current
                : { ...current, [group.id]: [...picked, optionId] };
        });

    const variant = product.variants.find((item) => item.id === variantId);
    const extra = product.modifier_groups
        .flatMap((group) =>
            group.options.filter((option) =>
                (chosen[group.id] ?? []).includes(option.id),
            ),
        )
        .reduce((sum, option) => sum + option.price_delta, 0);
    const missing = product.modifier_groups.filter(
        (group) => (chosen[group.id] ?? []).length < group.min,
    );
    const ready = variant !== undefined && missing.length === 0;

    return (
        <Dialog open onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>{product.name}</DialogTitle>
                </DialogHeader>
                <div className="grid gap-4">
                    {product.variants.length > 1 && (
                        <fieldset className="grid gap-2">
                            <legend className="mb-1 text-sm font-semibold">
                                Pilihan
                            </legend>
                            {product.variants.map((item) => (
                                <label
                                    key={item.id}
                                    className="flex items-center justify-between gap-2 rounded-md border-2 border-foreground px-3 py-2"
                                >
                                    <span className="flex items-center gap-2">
                                        <input
                                            type="radio"
                                            name="variant"
                                            checked={variantId === item.id}
                                            onChange={() =>
                                                setVariantId(item.id)
                                            }
                                        />
                                        {item.name ?? product.name}
                                    </span>
                                    <span className="num text-sm">
                                        {formatRupiah(item.price)}
                                    </span>
                                </label>
                            ))}
                        </fieldset>
                    )}

                    {product.modifier_groups.map((group) => (
                        <fieldset key={group.id} className="grid gap-2">
                            <legend className="mb-1 text-sm font-semibold">
                                {group.name}{' '}
                                <span className="font-normal text-muted-foreground">
                                    · {group.rule}
                                </span>
                            </legend>
                            {group.options.map((option) => (
                                <label
                                    key={option.id}
                                    className="flex items-center justify-between gap-2 rounded-md border-2 border-foreground px-3 py-2"
                                >
                                    <span className="flex items-center gap-2">
                                        <input
                                            type={
                                                group.max === 1
                                                    ? 'radio'
                                                    : 'checkbox'
                                            }
                                            name={group.id}
                                            checked={(
                                                chosen[group.id] ?? []
                                            ).includes(option.id)}
                                            onChange={() =>
                                                toggle(group, option.id)
                                            }
                                        />
                                        {option.name}
                                    </span>
                                    {option.price_delta !== 0 && (
                                        <span className="num text-sm">
                                            +{formatRupiah(option.price_delta)}
                                        </span>
                                    )}
                                </label>
                            ))}
                        </fieldset>
                    ))}

                    <div className="grid gap-1.5">
                        <Label htmlFor="guest-note">Catatan (opsional)</Label>
                        <Input
                            id="guest-note"
                            value={note}
                            maxLength={200}
                            placeholder="Contoh: tidak pedas"
                            onChange={(event) => setNote(event.target.value)}
                        />
                    </div>

                    <div className="flex items-center justify-center gap-4">
                        <Button
                            type="button"
                            size="icon"
                            variant="outline"
                            aria-label="Kurangi jumlah"
                            disabled={quantity <= 1}
                            onClick={() =>
                                setQuantity((n) => Math.max(1, n - 1))
                            }
                        >
                            <Minus />
                        </Button>
                        <span className="num w-8 text-center text-xl font-bold">
                            {quantity}
                        </span>
                        <Button
                            type="button"
                            size="icon"
                            variant="outline"
                            aria-label="Tambah jumlah"
                            disabled={quantity >= 50}
                            onClick={() =>
                                setQuantity((n) => Math.min(50, n + 1))
                            }
                        >
                            <Plus />
                        </Button>
                    </div>
                </div>
                <DialogFooter>
                    <Button
                        size="lg"
                        className="w-full"
                        disabled={!ready}
                        onClick={() =>
                            variant &&
                            onAdd(
                                variant.id,
                                Object.values(chosen).flat(),
                                quantity,
                                note,
                            )
                        }
                    >
                        {ready
                            ? `Tambah · ${formatRupiah((variant.price + extra) * quantity)}`
                            : variant === undefined
                              ? 'Pilih salah satu'
                              : `Pilih ${missing[0].name}`}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

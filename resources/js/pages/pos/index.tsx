import { Head, Link, router, useForm } from '@inertiajs/react';
import {
    Banknote,
    CircleCheck,
    ListRestart,
    Minus,
    PackageSearch,
    PauseCircle,
    Plus,
    Printer,
    Search,
    ShoppingBasket,
    StickyNote,
    Trash2,
    Wallet,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { EmptyState } from '@/components/empty-state';
import { Field } from '@/components/form-field';
import { MoneyInput } from '@/components/money-input';
import { HeldCartsDialog, HoldDialog } from '@/components/pos/held-carts';
import type { HeldCart, HeldItem } from '@/components/pos/held-carts';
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
import {
    formatNumber,
    formatRupiah,
    quickCash,
    quote,
    uuid,
} from '@/lib/money';
import type { DiscountRule } from '@/lib/money';
import { cn } from '@/lib/utils';
import { pos } from '@/routes';
import { receipt } from '@/routes/orders';
import { checkout } from '@/routes/pos';
import { show as showShift, store as openShift } from '@/routes/shifts';

type Variant = {
    id: string;
    name: string | null;
    sku: string | null;
    barcode: string | null;
    price: number;
};

type Product = {
    id: string;
    name: string;
    category_id: string | null;
    tax: { name: string; rate_bp: number; inclusive: boolean } | null;
    variants: Variant[];
    modifier_groups: ModifierGroup[];
};

type ModifierOption = { id: string; name: string; price_delta: number };

type ModifierGroup = {
    id: string;
    name: string;
    min: number;
    max: number;
    rule: string;
    options: ModifierOption[];
};

type Discount = DiscountRule & { id: string; label: string };

type Shift = {
    id: string;
    opened_at: string;
    opening_amount: number;
    expected_cash: number;
    orders: number;
};

type Props = {
    branch: { id: string; name: string; service_charge_bp: number } | null;
    shift: Shift | null;
    discounts: Discount[];
    categories: { id: string; name: string }[];
    products: Product[];
    held: HeldCart[];
};

type Line = {
    key: string;
    variantId: string;
    /** Sorted, so equal choices compare equal. */
    modifierIds: string[];
    quantity: number;
    note: string;
};

type Sale = {
    id: string;
    number: string;
    grand_total: number;
    tendered: number;
    change: number;
    replayed: boolean;
};

type Stored = { lines: Line[]; clientUuid: string };

const MAX_QUANTITY = 9999;

function storageKey(branchId: string): string {
    return `kasir.cart.${branchId}`;
}

/**
 * The cart survives a reload (sessionStorage), together with the checkout id,
 * so retrying after a dropped connection can never charge twice.
 */
function useCart(branchId: string) {
    const [state, setState] = useState<Stored>(() => {
        try {
            const saved = sessionStorage.getItem(storageKey(branchId));

            if (saved) {
                const stored = JSON.parse(saved) as Stored;

                return {
                    ...stored,
                    lines: stored.lines.map((line) => ({
                        ...line,
                        modifierIds: line.modifierIds ?? [],
                    })),
                };
            }
        } catch {
            // Ignore unreadable storage.
        }

        return { lines: [], clientUuid: uuid() };
    });

    useEffect(() => {
        sessionStorage.setItem(storageKey(branchId), JSON.stringify(state));
    }, [branchId, state]);

    const add = useCallback((variantId: string, modifierIds: string[] = []) => {
        const sorted = [...modifierIds].sort();
        const key = sorted.join(',');

        setState((current) => {
            const existing = current.lines.find(
                (line) =>
                    line.variantId === variantId &&
                    line.note === '' &&
                    line.modifierIds.join(',') === key,
            );

            if (existing) {
                return {
                    ...current,
                    lines: current.lines.map((line) =>
                        line === existing
                            ? {
                                  ...line,
                                  quantity: Math.min(
                                      line.quantity + 1,
                                      MAX_QUANTITY,
                                  ),
                              }
                            : line,
                    ),
                };
            }

            return {
                ...current,
                lines: [
                    ...current.lines,
                    {
                        key: uuid(),
                        variantId,
                        modifierIds: sorted,
                        quantity: 1,
                        note: '',
                    },
                ],
            };
        });
    }, []);

    const change = useCallback((key: string, patch: Partial<Line>) => {
        setState((current) => ({
            ...current,
            lines: current.lines
                .map((line) =>
                    line.key === key ? { ...line, ...patch } : line,
                )
                .filter((line) => line.quantity > 0),
        }));
    }, []);

    const reset = useCallback(() => {
        setState({ lines: [], clientUuid: uuid() });
    }, []);

    /** Replace the cart with resumed items; a new cart gets a new checkout id. */
    const load = useCallback((items: HeldItem[]) => {
        setState({
            lines: items.map((item) => ({
                key: uuid(),
                variantId: item.variant_id,
                modifierIds: [...(item.modifier_option_ids ?? [])].sort(),
                quantity: item.quantity,
                note: item.note ?? '',
            })),
            clientUuid: uuid(),
        });
    }, []);

    return { ...state, add, change, reset, load };
}

function OpenShiftCard({ branch }: { branch: { name: string } }) {
    const form = useForm({ opening_amount: 0 });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.post(openShift.url());
    };

    return (
        <Card className="mx-auto w-full max-w-md">
            <CardHeader>
                <div className="flex size-11 items-center justify-center rounded-md border-2 border-foreground bg-sun text-ink">
                    <Wallet className="size-5" />
                </div>
                <CardTitle className="text-2xl">Buka shift</CardTitle>
                <CardDescription>
                    Hitung uang di laci kasir {branch.name} sebelum mulai
                    berjualan.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <form onSubmit={submit} className="grid gap-4">
                    <Field
                        label="Modal awal di laci"
                        htmlFor="opening-amount"
                        error={form.errors.opening_amount}
                        hint="Isi 0 jika laci kosong."
                    >
                        <MoneyInput
                            id="opening-amount"
                            value={form.data.opening_amount}
                            onValueChange={(value) =>
                                form.setData('opening_amount', value)
                            }
                            className="h-12 text-lg"
                            autoFocus
                        />
                    </Field>
                    <Button size="lg" disabled={form.processing}>
                        {form.processing && <Spinner />}
                        Mulai shift
                    </Button>
                </form>
            </CardContent>
        </Card>
    );
}

/**
 * Variant and modifier choice. A product with variants but no modifiers is
 * added as soon as a variant is tapped.
 */
function ProductPicker({
    product,
    initialVariantId,
    onPick,
    onClose,
}: {
    product: Product;
    initialVariantId?: string;
    onPick: (variantId: string, modifierIds: string[]) => void;
    onClose: () => void;
}) {
    const groups = product.modifier_groups;
    const [variantId, setVariantId] = useState<string | null>(
        initialVariantId ??
            (product.variants.length === 1 ? product.variants[0].id : null),
    );
    const [chosen, setChosen] = useState<Record<string, string[]>>({});

    const toggle = (group: ModifierGroup, optionId: string) =>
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
    const extra = groups
        .flatMap((group) =>
            group.options.filter((option) =>
                chosen[group.id]?.includes(option.id),
            ),
        )
        .reduce((sum, option) => sum + option.price_delta, 0);
    const valid =
        variant !== undefined &&
        groups.every((group) => (chosen[group.id]?.length ?? 0) >= group.min);

    const confirm = () => {
        if (variant && valid) {
            onPick(
                variant.id,
                groups.flatMap((group) => chosen[group.id] ?? []),
            );
        }
    };

    return (
        <Dialog open onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>{product.name}</DialogTitle>
                    <DialogDescription>
                        {groups.length > 0
                            ? 'Pilih varian dan tambahan.'
                            : 'Pilih varian.'}
                    </DialogDescription>
                </DialogHeader>

                {product.variants.length > 1 && (
                    <div className="grid gap-2">
                        {groups.length > 0 && (
                            <p className="text-sm font-semibold">Varian</p>
                        )}
                        {product.variants.map((item, index) => (
                            <Button
                                key={item.id}
                                type="button"
                                variant={
                                    item.id === variantId
                                        ? 'default'
                                        : 'outline'
                                }
                                size="lg"
                                className="justify-between"
                                aria-pressed={item.id === variantId}
                                autoFocus={index === 0}
                                onClick={() =>
                                    groups.length === 0
                                        ? onPick(item.id, [])
                                        : setVariantId(item.id)
                                }
                            >
                                <span>{item.name}</span>
                                <span className="num">
                                    {formatRupiah(item.price)}
                                </span>
                            </Button>
                        ))}
                    </div>
                )}

                {groups.map((group) => (
                    <div key={group.id} className="grid gap-2">
                        <p className="flex items-baseline justify-between gap-2 text-sm font-semibold">
                            <span>{group.name}</span>
                            <span className="font-normal text-muted-foreground">
                                {group.rule}
                            </span>
                        </p>
                        <div className="grid grid-cols-2 gap-2">
                            {group.options.map((option) => {
                                const on =
                                    chosen[group.id]?.includes(option.id) ??
                                    false;

                                return (
                                    <Button
                                        key={option.id}
                                        type="button"
                                        variant={on ? 'default' : 'outline'}
                                        aria-pressed={on}
                                        className="h-auto min-h-11 justify-between py-2 text-left whitespace-normal"
                                        onClick={() => toggle(group, option.id)}
                                    >
                                        <span>{option.name}</span>
                                        {option.price_delta > 0 && (
                                            <span className="num text-xs">
                                                +
                                                {formatNumber(
                                                    option.price_delta,
                                                )}
                                            </span>
                                        )}
                                    </Button>
                                );
                            })}
                        </div>
                    </div>
                ))}

                {groups.length > 0 && (
                    <DialogFooter>
                        <Button
                            type="button"
                            size="lg"
                            className="w-full"
                            disabled={!valid}
                            onClick={confirm}
                        >
                            {variant
                                ? `Tambah · ${formatRupiah(variant.price + extra)}`
                                : 'Pilih varian'}
                        </Button>
                    </DialogFooter>
                )}
            </DialogContent>
        </Dialog>
    );
}

function PayDialog({
    total,
    processing,
    error,
    onPay,
    onClose,
}: {
    total: number;
    processing: boolean;
    error?: string;
    onPay: (tendered: number) => void;
    onClose: () => void;
}) {
    const [tendered, setTendered] = useState<number | null>(null);
    const amount = tendered ?? 0;
    const change = amount - total;

    const submit = (event: FormEvent) => {
        event.preventDefault();

        if (amount >= total) {
            onPay(amount);
        }
    };

    return (
        <Dialog open onOpenChange={(open) => !open && !processing && onClose()}>
            <DialogContent className="sm:max-w-md">
                <form onSubmit={submit} className="grid gap-5">
                    <DialogHeader>
                        <DialogTitle>Bayar tunai</DialogTitle>
                        <DialogDescription>
                            Masukkan uang yang diterima dari pelanggan.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="rounded-md border-2 border-foreground bg-sun px-4 py-3 text-ink">
                        <p className="text-xs font-semibold tracking-wide uppercase">
                            Total
                        </p>
                        <p className="num font-display text-3xl font-bold">
                            {formatRupiah(total)}
                        </p>
                    </div>

                    <Field label="Uang diterima" htmlFor="tendered">
                        <MoneyInput
                            id="tendered"
                            value={tendered}
                            onValueChange={setTendered}
                            className="h-12 text-lg"
                            autoFocus
                        />
                    </Field>

                    <div className="grid grid-cols-2 gap-2">
                        {quickCash(total).map((option) => (
                            <Button
                                key={option}
                                type="button"
                                variant="outline"
                                className="num"
                                onClick={() => setTendered(option)}
                            >
                                {option === total
                                    ? 'Uang pas'
                                    : formatRupiah(option)}
                            </Button>
                        ))}
                    </div>

                    <div className="flex items-baseline justify-between border-t-2 border-dashed border-foreground/40 pt-3">
                        <span className="font-semibold">Kembalian</span>
                        <span
                            className={cn(
                                'num font-display text-2xl font-bold',
                                change < 0 && 'text-muted-foreground',
                            )}
                        >
                            {change < 0 ? '—' : formatRupiah(change)}
                        </span>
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
                            type="button"
                            variant="outline"
                            onClick={onClose}
                            disabled={processing}
                        >
                            Kembali
                        </Button>
                        <Button
                            type="submit"
                            variant="dark"
                            disabled={processing || amount < total}
                        >
                            {processing ? <Spinner /> : <Banknote />}
                            Terima pembayaran
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

function SaleDoneDialog({
    sale,
    onClose,
}: {
    sale: Sale;
    onClose: () => void;
}) {
    const print = () => {
        window.open(
            receipt.url(sale.id, { query: { print: '1' } }),
            '_blank',
            'noopener',
        );
    };

    return (
        <Dialog open onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="sm:max-w-sm">
                <DialogHeader className="items-center text-center">
                    <div className="flex size-12 items-center justify-center rounded-full border-2 border-foreground bg-lilac text-ink">
                        <CircleCheck className="size-6" />
                    </div>
                    <DialogTitle>Transaksi berhasil</DialogTitle>
                    <DialogDescription className="num">
                        {sale.number}
                        {sale.replayed && ' · sudah tercatat sebelumnya'}
                    </DialogDescription>
                </DialogHeader>
                <div className="rounded-md border-2 border-foreground bg-sun px-4 py-3 text-center text-ink">
                    <p className="text-xs font-semibold tracking-wide uppercase">
                        Kembalian
                    </p>
                    <p className="num font-display text-4xl font-bold">
                        {formatRupiah(sale.change)}
                    </p>
                    <p className="num mt-1 text-sm">
                        Total {formatRupiah(sale.grand_total)} · Diterima{' '}
                        {formatRupiah(sale.tendered)}
                    </p>
                </div>
                <DialogFooter className="sm:justify-center">
                    <Button variant="outline" onClick={print}>
                        <Printer />
                        Cetak struk
                    </Button>
                    <Button onClick={onClose} autoFocus>
                        Transaksi baru
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

function Register({
    branch,
    shift,
    categories,
    products,
    held,
    discounts,
}: {
    branch: { id: string; name: string; service_charge_bp: number };
    shift: Shift;
    categories: Props['categories'];
    products: Product[];
    held: HeldCart[];
    discounts: Discount[];
}) {
    const cart = useCart(branch.id);
    const [query, setQuery] = useState('');
    const [category, setCategory] = useState<string | null>(null);
    const [picking, setPicking] = useState<{
        product: Product;
        variantId?: string;
    } | null>(null);
    const [discountId, setDiscountId] = useState<string | null>(null);
    const [paying, setPaying] = useState(false);
    const [processing, setProcessing] = useState(false);
    const [error, setError] = useState<string>();
    const [sale, setSale] = useState<Sale | null>(null);
    const [noteFor, setNoteFor] = useState<string | null>(null);
    const [holding, setHolding] = useState(false);
    const [showHeld, setShowHeld] = useState(false);
    const searchRef = useRef<HTMLInputElement>(null);

    const variants = useMemo(() => {
        const map = new Map<string, { product: Product; variant: Variant }>();

        for (const product of products) {
            for (const variant of product.variants) {
                map.set(variant.id, { product, variant });
            }
        }

        return map;
    }, [products]);

    const options = useMemo(() => {
        const map = new Map<string, ModifierOption>();

        for (const product of products) {
            for (const group of product.modifier_groups) {
                for (const option of group.options) {
                    map.set(option.id, option);
                }
            }
        }

        return map;
    }, [products]);

    const visible = useMemo(() => {
        const needle = query.trim().toLowerCase();

        return products.filter(
            (product) =>
                (category === null || product.category_id === category) &&
                (needle === '' ||
                    product.name.toLowerCase().includes(needle) ||
                    product.variants.some(
                        (variant) =>
                            variant.sku?.toLowerCase().includes(needle) ||
                            variant.barcode === needle,
                    )),
        );
    }, [products, query, category]);

    // Lines whose product or modifier disappeared (archived since the cart was
    // saved) stay visible so the cashier can remove them; the server refuses
    // them.
    const lines = cart.lines.map((line) => {
        const entry = variants.get(line.variantId);
        const modifiers = line.modifierIds
            .map((id) => options.get(id))
            .filter((option) => option !== undefined);
        const available =
            entry !== undefined && modifiers.length === line.modifierIds.length;
        const unit = entry
            ? entry.variant.price +
              modifiers.reduce((sum, option) => sum + option.price_delta, 0)
            : 0;

        return {
            line,
            entry: available ? entry : undefined,
            modifiers,
            totals: available ? { subtotal: unit * line.quantity } : null,
        };
    });

    const discount = discounts.find((item) => item.id === discountId) ?? null;
    const totals = quote(
        lines.map(({ entry, totals: line }) => ({
            amount: line?.subtotal ?? 0,
            rateBp: entry?.product.tax?.rate_bp ?? 0,
            inclusive: entry?.product.tax?.inclusive ?? false,
        })),
        discount,
        branch.service_charge_bp,
    );
    const { subtotal, tax, total } = totals;
    const discountBelowMinimum =
        discount !== null && subtotal > 0 && totals.discount === 0;
    const hasMissing = lines.some(({ entry }) => !entry);
    const itemCount = cart.lines.reduce((sum, line) => sum + line.quantity, 0);
    const canPay =
        cart.lines.length > 0 &&
        !hasMissing &&
        total > 0 &&
        !discountBelowMinimum;

    const pick = (product: Product, variantId?: string) => {
        if (
            product.modifier_groups.length === 0 &&
            (variantId || product.variants.length === 1)
        ) {
            cart.add(variantId ?? product.variants[0].id);
        } else {
            setPicking({ product, variantId });
        }
    };

    // Enter in the search box: an exact barcode or SKU goes straight into the
    // cart (handheld scanners type the code and press Enter).
    const submitSearch = (event: FormEvent) => {
        event.preventDefault();
        const code = query.trim().toLowerCase();

        if (code === '') {
            return;
        }

        for (const { product, variant } of variants.values()) {
            if (
                variant.barcode?.toLowerCase() === code ||
                variant.sku?.toLowerCase() === code
            ) {
                pick(product, variant.id);
                setQuery('');

                return;
            }
        }

        if (visible.length === 1) {
            pick(visible[0]);
            setQuery('');
        }
    };

    useEffect(() => {
        const onKey = (event: KeyboardEvent) => {
            const typing =
                event.target instanceof HTMLInputElement ||
                event.target instanceof HTMLTextAreaElement;

            if (event.key === '/' && !typing) {
                event.preventDefault();
                searchRef.current?.focus();
            }

            if (event.key === 'F2' && canPay && !paying && !sale) {
                event.preventDefault();
                setError(undefined);
                setPaying(true);
            }
        };

        window.addEventListener('keydown', onKey);

        return () => window.removeEventListener('keydown', onKey);
    }, [canPay, paying, sale]);

    useEffect(() => {
        return router.on('flash', (event) => {
            const done = (event as CustomEvent).detail?.flash?.sale as
                | Sale
                | undefined;

            if (done) {
                setSale(done);
            }

            const resumed = (event as CustomEvent).detail?.flash?.resumed as
                | { label: string | null; items: HeldItem[] }
                | undefined;

            if (resumed) {
                cart.load(resumed.items);
                setError(undefined);
            }
        });
    }, [cart.load]);

    const pay = (tendered: number) => {
        router.post(
            checkout.url(),
            {
                client_uuid: cart.clientUuid,
                items: cart.lines.map((line) => ({
                    variant_id: line.variantId,
                    quantity: line.quantity,
                    note: line.note || null,
                    modifier_option_ids: line.modifierIds,
                })),
                discount_id: discountId,
                tendered,
                expected_total: total,
            },
            {
                preserveScroll: true,
                preserveState: true,
                onStart: () => {
                    setProcessing(true);
                    setError(undefined);
                },
                onFinish: () => setProcessing(false),
                onSuccess: () => {
                    setPaying(false);
                    setDiscountId(null);
                    cart.reset();
                },
                onError: (errors) => setError(firstError(errors)),
            },
        );
    };

    return (
        <div className="grid flex-1 gap-4 p-4 md:p-6 lg:grid-cols-[minmax(0,1fr)_21rem] lg:items-start xl:grid-cols-[minmax(0,1fr)_24rem]">
            <section className="grid min-w-0 gap-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                        <h1 className="text-2xl font-bold tracking-tight">
                            Kasir · {branch.name}
                        </h1>
                        <p className="num text-sm text-muted-foreground">
                            Shift sejak {shift.opened_at} · {shift.orders}{' '}
                            transaksi
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setShowHeld(true)}
                        >
                            <ListRestart />
                            Ditahan ({held.length})
                        </Button>
                        <Button asChild variant="outline" size="sm">
                            <Link href={showShift(shift.id)}>
                                <Wallet />
                                Kas & tutup shift
                            </Link>
                        </Button>
                    </div>
                </div>

                <form onSubmit={submitSearch} className="relative">
                    <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
                    <Input
                        ref={searchRef}
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        placeholder="Cari produk, SKU, atau pindai barcode  ( / )"
                        className="h-12 pl-9 text-base"
                        aria-label="Cari produk"
                        autoFocus
                    />
                </form>

                {categories.length > 0 && (
                    <div className="flex gap-2 overflow-x-auto pb-1">
                        {[{ id: null, name: 'Semua' }, ...categories].map(
                            (item) => (
                                <Button
                                    key={item.id ?? 'all'}
                                    type="button"
                                    size="sm"
                                    variant={
                                        category === item.id
                                            ? 'dark'
                                            : 'outline'
                                    }
                                    onClick={() => setCategory(item.id)}
                                    aria-pressed={category === item.id}
                                >
                                    {item.name}
                                </Button>
                            ),
                        )}
                    </div>
                )}

                {products.length === 0 ? (
                    <EmptyState
                        icon={PackageSearch}
                        title="Belum ada produk untuk dijual"
                        description="Minta pemilik atau manajer menambahkan produk di menu Produk."
                    />
                ) : visible.length === 0 ? (
                    <EmptyState
                        icon={Search}
                        title="Tidak ada produk yang cocok"
                    />
                ) : (
                    <div className="grid grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))] gap-3">
                        {visible.map((product) => {
                            const prices = product.variants.map((v) => v.price);
                            const min = Math.min(...prices);

                            return (
                                <button
                                    key={product.id}
                                    type="button"
                                    onClick={() => pick(product)}
                                    className="press flex min-h-24 flex-col justify-between gap-2 rounded-md border-2 border-foreground bg-card p-3 text-left shadow-brutal-sm"
                                >
                                    <span className="line-clamp-2 font-semibold break-words">
                                        {product.name}
                                    </span>
                                    <span className="flex flex-wrap items-center gap-1.5">
                                        <span className="num font-display text-base font-bold">
                                            {product.variants.length > 1 && (
                                                <span className="mr-1 font-sans text-xs font-normal">
                                                    mulai
                                                </span>
                                            )}
                                            {formatRupiah(min)}
                                        </span>
                                        {product.variants.length > 1 && (
                                            <Badge variant="secondary">
                                                {product.variants.length} varian
                                            </Badge>
                                        )}
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                )}
            </section>

            <aside className="lg:sticky lg:top-4">
                <Card className="gap-0 py-0">
                    <div className="flex items-center justify-between border-b-2 border-foreground px-4 py-3">
                        <h2 className="flex items-center gap-2 font-display text-lg font-bold">
                            <ShoppingBasket className="size-5" />
                            Keranjang
                        </h2>
                        {cart.lines.length > 0 && (
                            <div className="flex gap-1">
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    disabled={hasMissing}
                                    onClick={() => setHolding(true)}
                                >
                                    <PauseCircle />
                                    Tahan
                                </Button>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={cart.reset}
                                >
                                    Kosongkan
                                </Button>
                            </div>
                        )}
                    </div>

                    {cart.lines.length === 0 ? (
                        <p className="px-4 py-10 text-center text-sm text-muted-foreground">
                            Ketuk produk untuk menambahkannya.
                        </p>
                    ) : (
                        <ul className="max-h-[50vh] divide-y-2 divide-foreground/15 overflow-y-auto">
                            {lines.map(
                                ({
                                    line,
                                    entry,
                                    modifiers,
                                    totals: priced,
                                }) => (
                                    <li
                                        key={line.key}
                                        className="grid gap-2 px-4 py-3"
                                    >
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="min-w-0">
                                                <p className="font-semibold">
                                                    {entry
                                                        ? entry.product.name
                                                        : 'Produk tidak tersedia'}
                                                </p>
                                                {entry?.variant.name && (
                                                    <p className="text-sm text-muted-foreground">
                                                        {entry.variant.name}
                                                    </p>
                                                )}
                                                {modifiers.length > 0 && (
                                                    <p className="text-sm text-muted-foreground">
                                                        {modifiers
                                                            .map(
                                                                (option) =>
                                                                    option.name,
                                                            )
                                                            .join(', ')}
                                                    </p>
                                                )}
                                                {line.note && (
                                                    <p className="text-sm italic">
                                                        “{line.note}”
                                                    </p>
                                                )}
                                            </div>
                                            <p className="num shrink-0 font-semibold">
                                                {priced
                                                    ? formatRupiah(
                                                          priced.subtotal,
                                                      )
                                                    : '—'}
                                            </p>
                                        </div>
                                        {noteFor === line.key && (
                                            <Input
                                                autoFocus
                                                maxLength={200}
                                                value={line.note}
                                                placeholder="Catatan, mis. tanpa gula"
                                                onChange={(event) =>
                                                    cart.change(line.key, {
                                                        note: event.target
                                                            .value,
                                                    })
                                                }
                                                onBlur={() => setNoteFor(null)}
                                                onKeyDown={(event) =>
                                                    event.key === 'Enter' &&
                                                    setNoteFor(null)
                                                }
                                            />
                                        )}
                                        <div className="flex items-center gap-2">
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="icon"
                                                className="size-9"
                                                aria-label="Kurangi"
                                                onClick={() =>
                                                    cart.change(line.key, {
                                                        quantity:
                                                            line.quantity - 1,
                                                    })
                                                }
                                            >
                                                <Minus />
                                            </Button>
                                            <span className="num w-10 text-center font-display text-lg font-bold">
                                                {line.quantity}
                                            </span>
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="icon"
                                                className="size-9"
                                                aria-label="Tambah"
                                                disabled={
                                                    !entry ||
                                                    line.quantity >=
                                                        MAX_QUANTITY
                                                }
                                                onClick={() =>
                                                    cart.change(line.key, {
                                                        quantity:
                                                            line.quantity + 1,
                                                    })
                                                }
                                            >
                                                <Plus />
                                            </Button>
                                            <span className="flex-1" />
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="icon"
                                                className="size-9"
                                                aria-label="Catatan"
                                                onClick={() =>
                                                    setNoteFor(line.key)
                                                }
                                            >
                                                <StickyNote />
                                            </Button>
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="icon"
                                                className="size-9"
                                                aria-label="Hapus"
                                                onClick={() =>
                                                    cart.change(line.key, {
                                                        quantity: 0,
                                                    })
                                                }
                                            >
                                                <Trash2 />
                                            </Button>
                                        </div>
                                    </li>
                                ),
                            )}
                        </ul>
                    )}

                    <div className="grid gap-1.5 border-t-2 border-foreground px-4 py-3 text-sm">
                        <div className="flex justify-between">
                            <span>Subtotal ({itemCount} item)</span>
                            <span className="num">
                                {formatRupiah(subtotal)}
                            </span>
                        </div>
                        {discounts.length > 0 && (
                            <label className="flex items-center justify-between gap-2">
                                <span>Diskon</span>
                                <select
                                    aria-label="Diskon"
                                    value={discountId ?? ''}
                                    onChange={(event) =>
                                        setDiscountId(
                                            event.target.value || null,
                                        )
                                    }
                                    className="h-8 max-w-[60%] rounded-md border-2 border-foreground bg-card px-2 text-sm"
                                >
                                    <option value="">Tanpa diskon</option>
                                    {discounts.map((item) => (
                                        <option key={item.id} value={item.id}>
                                            {item.label}
                                        </option>
                                    ))}
                                </select>
                            </label>
                        )}
                        {totals.discount > 0 && (
                            <div className="flex justify-between">
                                <span>Potongan</span>
                                <span className="num">
                                    −{formatRupiah(totals.discount)}
                                </span>
                            </div>
                        )}
                        {discountBelowMinimum && discount && (
                            <p className="text-xs text-muted-foreground">
                                {discount.label} berlaku untuk belanja minimal{' '}
                                {formatRupiah(discount.min_subtotal)}.
                            </p>
                        )}
                        {totals.serviceCharge > 0 && (
                            <div className="flex justify-between">
                                <span>Service charge</span>
                                <span className="num">
                                    {formatRupiah(totals.serviceCharge)}
                                </span>
                            </div>
                        )}
                        <div className="flex justify-between">
                            <span>Pajak</span>
                            <span className="num">{formatRupiah(tax)}</span>
                        </div>
                        <div className="mt-1 flex items-baseline justify-between">
                            <span className="font-display text-lg font-bold">
                                Total
                            </span>
                            <span className="num font-display text-2xl font-bold">
                                {formatRupiah(total)}
                            </span>
                        </div>
                        {hasMissing && (
                            <p className="rounded-md border-2 border-foreground bg-coral px-3 py-2 font-medium text-ink">
                                Hapus produk yang tidak tersedia sebelum
                                membayar.
                            </p>
                        )}
                        {error && !paying && (
                            <p
                                role="alert"
                                className="rounded-md border-2 border-foreground bg-coral px-3 py-2 font-medium text-ink"
                            >
                                {error}
                            </p>
                        )}
                        <Button
                            size="lg"
                            className="mt-2 w-full text-base"
                            disabled={!canPay}
                            onClick={() => {
                                setError(undefined);
                                setPaying(true);
                            }}
                        >
                            <Banknote />
                            Bayar tunai
                            <kbd className="ml-auto rounded border border-current px-1.5 text-xs">
                                F2
                            </kbd>
                        </Button>
                        <p className="text-center text-xs text-muted-foreground">
                            Total dihitung ulang oleh server saat dibayar.
                        </p>
                    </div>
                </Card>
            </aside>

            {picking && (
                <ProductPicker
                    product={picking.product}
                    initialVariantId={picking.variantId}
                    onClose={() => setPicking(null)}
                    onPick={(variantId, modifierIds) => {
                        cart.add(variantId, modifierIds);
                        setPicking(null);
                    }}
                />
            )}

            {paying && (
                <PayDialog
                    total={total}
                    processing={processing}
                    error={error}
                    onPay={pay}
                    onClose={() => setPaying(false)}
                />
            )}

            {holding && (
                <HoldDialog
                    items={cart.lines.map((line) => ({
                        variant_id: line.variantId,
                        quantity: line.quantity,
                        note: line.note || null,
                        modifier_option_ids: line.modifierIds,
                    }))}
                    onClose={() => setHolding(false)}
                    onHeld={() => {
                        setHolding(false);
                        cart.reset();
                        searchRef.current?.focus();
                    }}
                />
            )}

            {showHeld && (
                <HeldCartsDialog
                    carts={held}
                    cartIsEmpty={cart.lines.length === 0}
                    onClose={() => setShowHeld(false)}
                />
            )}

            {sale && (
                <SaleDoneDialog
                    sale={sale}
                    onClose={() => {
                        setSale(null);
                        searchRef.current?.focus();
                    }}
                />
            )}
        </div>
    );
}

export default function PosIndex({
    branch,
    shift,
    categories,
    products,
    held,
    discounts,
}: Props) {
    return (
        <>
            <Head title="Kasir" />
            {!branch ? (
                <div className="p-4 md:p-6">
                    <EmptyState
                        icon={Wallet}
                        title="Tidak ada cabang aktif"
                        description="Anda belum punya akses ke cabang yang aktif."
                    />
                </div>
            ) : !shift ? (
                <div className="flex flex-1 items-center p-4 md:p-6">
                    <OpenShiftCard branch={branch} />
                </div>
            ) : (
                <Register
                    key={shift.id}
                    branch={branch}
                    shift={shift}
                    categories={categories}
                    products={products}
                    held={held}
                    discounts={discounts}
                />
            )}
        </>
    );
}

PosIndex.layout = {
    breadcrumbs: [{ title: 'Kasir', href: pos() }],
};

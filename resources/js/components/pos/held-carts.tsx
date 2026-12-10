import { router } from '@inertiajs/react';
import { PauseCircle, PlayCircle, Trash2 } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';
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
import { firstError } from '@/lib/errors';
import { formatRupiah } from '@/lib/money';
import { destroy, resume, store } from '@/routes/pos/held';

export type HeldCart = {
    id: string;
    label: string | null;
    held_by: string;
    held_at: string;
    items_count: number;
    /** At today's prices; null when an item can no longer be sold. */
    total: number | null;
};

export type HeldItem = {
    variant_id: string;
    quantity: number;
    note: string | null;
    modifier_option_ids?: string[];
};

function Alert({ message }: { message?: string }) {
    if (!message) {
        return null;
    }

    return (
        <p
            role="alert"
            className="rounded-md border-2 border-foreground bg-coral px-3 py-2 text-sm font-medium text-ink"
        >
            {message}
        </p>
    );
}

/**
 * Put the current cart aside with an optional name ("Meja 3", "Pak Budi").
 */
export function HoldDialog({
    items,
    onHeld,
    onClose,
}: {
    items: HeldItem[];
    onHeld: () => void;
    onClose: () => void;
}) {
    const [label, setLabel] = useState('');
    const [processing, setProcessing] = useState(false);
    const [error, setError] = useState<string>();

    const submit = (event: FormEvent) => {
        event.preventDefault();
        router.post(
            store.url(),
            { label, items },
            {
                preserveScroll: true,
                preserveState: true,
                onStart: () => setProcessing(true),
                onFinish: () => setProcessing(false),
                onSuccess: onHeld,
                onError: (errors) => setError(firstError(errors)),
            },
        );
    };

    return (
        <Dialog open onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="sm:max-w-sm">
                <form onSubmit={submit} className="grid gap-5">
                    <DialogHeader>
                        <DialogTitle>Tahan keranjang</DialogTitle>
                        <DialogDescription>
                            Keranjang disimpan untuk dilanjutkan nanti oleh
                            kasir mana pun di cabang ini. Harga dihitung ulang
                            saat dibayar.
                        </DialogDescription>
                    </DialogHeader>
                    <Field
                        label="Nama (opsional)"
                        htmlFor="held-label"
                        hint="mis. Meja 3 atau nama pelanggan"
                    >
                        <Input
                            id="held-label"
                            value={label}
                            onChange={(event) => setLabel(event.target.value)}
                            maxLength={60}
                            autoFocus
                        />
                    </Field>
                    <Alert message={error} />
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onClose}
                        >
                            Batal
                        </Button>
                        <Button disabled={processing}>
                            {processing ? <Spinner /> : <PauseCircle />}
                            Tahan
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

/**
 * Carts held at this branch. Resuming loads one into the (empty) register.
 */
export function HeldCartsDialog({
    carts,
    cartIsEmpty,
    onClose,
}: {
    carts: HeldCart[];
    cartIsEmpty: boolean;
    onClose: () => void;
}) {
    const [busy, setBusy] = useState<string | null>(null);
    const [confirming, setConfirming] = useState<string | null>(null);
    const [error, setError] = useState<string>();

    const options = (id: string) => ({
        preserveScroll: true,
        preserveState: true,
        onStart: () => {
            setBusy(id);
            setError(undefined);
        },
        onFinish: () => setBusy(null),
        onError: (errors: Record<string, string>) =>
            setError(firstError(errors)),
    });

    return (
        <Dialog open onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>Keranjang ditahan</DialogTitle>
                    <DialogDescription>
                        {cartIsEmpty
                            ? 'Pilih keranjang untuk dilanjutkan.'
                            : 'Kosongkan atau tahan keranjang yang sedang dibuka sebelum melanjutkan yang lain.'}
                    </DialogDescription>
                </DialogHeader>

                <Alert message={error} />

                {carts.length === 0 ? (
                    <p className="py-6 text-center text-sm text-muted-foreground">
                        Tidak ada keranjang yang ditahan.
                    </p>
                ) : (
                    <ul className="grid max-h-[60vh] gap-2 overflow-y-auto">
                        {carts.map((cart) => (
                            <li
                                key={cart.id}
                                className="flex items-center gap-3 rounded-md border-2 border-foreground bg-card px-3 py-2.5"
                            >
                                <div className="min-w-0 flex-1">
                                    <p className="truncate font-semibold">
                                        {cart.label ?? 'Tanpa nama'}
                                    </p>
                                    <p className="num text-xs text-muted-foreground">
                                        {cart.items_count} item ·{' '}
                                        {cart.total === null
                                            ? 'ada produk tidak tersedia'
                                            : formatRupiah(cart.total)}{' '}
                                        · {cart.held_by}, {cart.held_at}
                                    </p>
                                </div>
                                {confirming === cart.id ? (
                                    <>
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            onClick={() => setConfirming(null)}
                                        >
                                            Batal
                                        </Button>
                                        <Button
                                            size="sm"
                                            variant="destructive"
                                            disabled={busy !== null}
                                            onClick={() =>
                                                router.delete(
                                                    destroy.url(cart.id),
                                                    {
                                                        ...options(cart.id),
                                                        onSuccess: () =>
                                                            setConfirming(null),
                                                    },
                                                )
                                            }
                                        >
                                            Hapus
                                        </Button>
                                    </>
                                ) : (
                                    <>
                                        <Button
                                            size="icon"
                                            variant="ghost"
                                            className="size-9"
                                            aria-label={`Hapus ${cart.label ?? 'keranjang'}`}
                                            onClick={() =>
                                                setConfirming(cart.id)
                                            }
                                        >
                                            <Trash2 />
                                        </Button>
                                        <Button
                                            size="sm"
                                            disabled={
                                                !cartIsEmpty || busy !== null
                                            }
                                            onClick={() =>
                                                router.post(
                                                    resume.url(cart.id),
                                                    {},
                                                    {
                                                        ...options(cart.id),
                                                        onSuccess: onClose,
                                                    },
                                                )
                                            }
                                        >
                                            {busy === cart.id ? (
                                                <Spinner />
                                            ) : (
                                                <PlayCircle />
                                            )}
                                            Lanjutkan
                                        </Button>
                                    </>
                                )}
                            </li>
                        ))}
                    </ul>
                )}
            </DialogContent>
        </Dialog>
    );
}

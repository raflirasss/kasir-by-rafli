import { Banknote, CreditCard, Gift, Split } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { Field } from '@/components/form-field';
import { MoneyInput } from '@/components/money-input';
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
import { formatNumber, formatRupiah, quickCash } from '@/lib/money';
import { cn } from '@/lib/utils';

export type Tender = {
    tendered: number;
    card_amount: number;
    card_reference: string | null;
    /** Loyalty points used; their value comes off what is paid in money. */
    points: number;
};

type Method = 'cash' | 'card' | 'split';

const methods: { value: Method; label: string; icon: typeof Banknote }[] = [
    { value: 'cash', label: 'Tunai', icon: Banknote },
    { value: 'card', label: 'Kartu (EDC)', icon: CreditCard },
    { value: 'split', label: 'Campur', icon: Split },
];

/**
 * Cash, card on a standalone EDC terminal, or both. The terminal is not
 * connected: the cashier types the approval code from its slip, and the
 * payment is stored as confirmed from the slip.
 */
export function PayDialog({
    total,
    points,
    processing,
    error,
    onPay,
    onClose,
}: {
    total: number;
    /** The customer's balance and what one point pays, when points can be used. */
    points?: { balance: number; value: number } | null;
    processing: boolean;
    error?: string;
    onPay: (tender: Tender) => void;
    onClose: () => void;
}) {
    const [method, setMethod] = useState<Method>('cash');
    const [tendered, setTendered] = useState<number | null>(null);
    const [split, setSplit] = useState<number | null>(null);
    const [reference, setReference] = useState('');
    const [usePoints, setUsePoints] = useState<number | null>(null);

    const maxPoints = points
        ? Math.max(
              0,
              Math.min(points.balance, Math.floor(total / points.value)),
          )
        : 0;
    const used = Math.min(Math.max(usePoints ?? 0, 0), maxPoints);
    const pointsValue = points ? used * points.value : 0;
    const due = total - pointsValue;

    const card =
        method === 'card' ? due : method === 'split' ? (split ?? 0) : 0;
    const cashDue = due - card;
    const cash = method === 'card' ? 0 : (tendered ?? 0);
    const change = cash - cashDue;
    const code = reference.trim();
    const valid =
        card >= 0 &&
        card <= due &&
        (card === 0 || /^[A-Za-z0-9-]+$/.test(code)) &&
        (method !== 'split' || (card > 0 && card < due)) &&
        cash >= cashDue;

    const submit = (event: FormEvent) => {
        event.preventDefault();

        if (valid) {
            onPay({
                tendered: cash,
                card_amount: card,
                card_reference: card > 0 ? code : null,
                points: used,
            });
        }
    };

    return (
        <Dialog open onOpenChange={(open) => !open && !processing && onClose()}>
            <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-md">
                <form onSubmit={submit} className="grid gap-5">
                    <DialogHeader>
                        <DialogTitle>Pembayaran</DialogTitle>
                        <DialogDescription>
                            Kartu dibayar di mesin EDC terpisah; isi kode
                            approval dari struk EDC.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="rounded-md border-2 border-foreground bg-sun px-4 py-3 text-ink">
                        <p className="text-xs font-semibold tracking-wide uppercase">
                            Total
                        </p>
                        <p className="num font-display text-3xl font-bold">
                            {formatRupiah(total)}
                        </p>
                        {pointsValue > 0 && (
                            <p className="num text-sm font-semibold">
                                Poin −{formatRupiah(pointsValue)} · sisa{' '}
                                {formatRupiah(due)}
                            </p>
                        )}
                    </div>

                    {points && maxPoints > 0 && (
                        <Field
                            label={`Pakai poin (saldo ${formatNumber(points.balance)})`}
                            htmlFor="use-points"
                            hint={`1 poin = ${formatRupiah(points.value)}. Paling banyak ${formatNumber(maxPoints)} poin.`}
                        >
                            <div className="flex gap-2">
                                <Input
                                    id="use-points"
                                    type="number"
                                    inputMode="numeric"
                                    min={0}
                                    max={maxPoints}
                                    value={usePoints ?? ''}
                                    onChange={(event) =>
                                        setUsePoints(
                                            event.target.value === ''
                                                ? null
                                                : Math.floor(
                                                      Number(
                                                          event.target.value,
                                                      ),
                                                  ),
                                        )
                                    }
                                    className="num"
                                />
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => setUsePoints(maxPoints)}
                                >
                                    <Gift />
                                    Semua
                                </Button>
                            </div>
                        </Field>
                    )}

                    <div
                        role="radiogroup"
                        aria-label="Metode pembayaran"
                        className="grid grid-cols-3 gap-2"
                    >
                        {methods.map((item) => (
                            <Button
                                key={item.value}
                                type="button"
                                role="radio"
                                aria-checked={method === item.value}
                                variant={
                                    method === item.value
                                        ? 'default'
                                        : 'outline'
                                }
                                onClick={() => setMethod(item.value)}
                            >
                                <item.icon />
                                {item.label}
                            </Button>
                        ))}
                    </div>

                    {method === 'split' && (
                        <Field
                            label="Dibayar dengan kartu"
                            htmlFor="card-amount"
                            hint={`Sisa ${formatRupiah(Math.max(cashDue, 0))} dibayar tunai.`}
                        >
                            <MoneyInput
                                id="card-amount"
                                value={split}
                                onValueChange={setSplit}
                            />
                        </Field>
                    )}

                    {card > 0 && (
                        <Field
                            label="Kode approval EDC"
                            htmlFor="card-reference"
                            hint="Tertera di struk mesin EDC. Jangan isi nomor kartu."
                        >
                            <Input
                                id="card-reference"
                                value={reference}
                                maxLength={40}
                                autoComplete="off"
                                onChange={(event) =>
                                    setReference(
                                        event.target.value.replace(
                                            /[^A-Za-z0-9-]/g,
                                            '',
                                        ),
                                    )
                                }
                                className="num uppercase"
                                autoFocus={method === 'card'}
                            />
                        </Field>
                    )}

                    {method !== 'card' && (
                        <>
                            <Field label="Uang diterima" htmlFor="tendered">
                                <MoneyInput
                                    id="tendered"
                                    value={tendered}
                                    onValueChange={setTendered}
                                    className="h-12 text-lg"
                                    autoFocus={method === 'cash'}
                                />
                            </Field>

                            {cashDue > 0 && (
                                <div className="grid grid-cols-2 gap-2">
                                    {quickCash(cashDue).map((option) => (
                                        <Button
                                            key={option}
                                            type="button"
                                            variant="outline"
                                            className="num"
                                            onClick={() => setTendered(option)}
                                        >
                                            {option === cashDue
                                                ? 'Uang pas'
                                                : formatRupiah(option)}
                                        </Button>
                                    ))}
                                </div>
                            )}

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
                        </>
                    )}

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
                            disabled={processing || !valid}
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

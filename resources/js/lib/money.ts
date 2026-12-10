/**
 * Money is whole rupiah (integers) everywhere. These helpers only format and
 * preview: the server recomputes every total and refuses a checkout whose
 * total differs from the one shown.
 */

const rupiah = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 });

export function formatRupiah(amount: number): string {
    return `Rp ${rupiah.format(amount)}`;
}

/** "Rp 12.500" or "-Rp 12.500" with a proper minus sign. */
export function formatSignedRupiah(amount: number): string {
    return amount < 0 ? `−${formatRupiah(-amount)}` : formatRupiah(amount);
}

export function formatNumber(amount: number): string {
    return rupiah.format(amount);
}

/** Digits typed into a money field, as an integer (empty → 0). */
export function parseRupiah(input: string): number {
    const digits = input.replace(/\D/g, '');

    return digits === '' ? 0 : Number.parseInt(digits.slice(0, 13), 10);
}

export function formatRate(rateBp: number): string {
    return `${(rateBp / 100).toLocaleString('id-ID', { maximumFractionDigits: 2 })}%`;
}

/** "11" or "11,5" (percent) → basis points. Empty → 0. */
export function parsePercentToBp(input: string): number {
    const [whole, fraction = ''] = input.trim().replace('.', ',').split(',');

    return (
        Number.parseInt(whole || '0', 10) * 100 +
        Number.parseInt(`${fraction}00`.slice(0, 2), 10)
    );
}

/** Basis points → "5" or "5,5" for an input field; 0 → "". */
export function formatPercentInput(rateBp: number): string {
    return rateBp === 0 ? '' : String(rateBp / 100).replace('.', ',');
}

export type LineTotals = { subtotal: number; tax: number; total: number };

/**
 * Mirror of App\Modules\Sales\Support\LineTotals::forAmount: tax on the
 * amount charged for a line, rounded half up. Integer arithmetic only
 * (exact below 2^53).
 */
export function totalsForAmount(
    amount: number,
    rateBp = 0,
    inclusive = false,
): LineTotals {
    if (rateBp === 0) {
        return { subtotal: amount, tax: 0, total: amount };
    }

    if (inclusive) {
        const divisor = 10_000 + rateBp;
        const net = Math.floor((2 * amount * 10_000 + divisor) / (2 * divisor));

        return { subtotal: amount, tax: amount - net, total: amount };
    }

    const tax = Math.floor((amount * rateBp + 5_000) / 10_000);

    return { subtotal: amount, tax, total: amount + tax };
}

export function lineTotals(
    unitPrice: number,
    quantity: number,
    rateBp = 0,
    inclusive = false,
): LineTotals {
    return totalsForAmount(unitPrice * quantity, rateBp, inclusive);
}

export function percentOf(amount: number, rateBp: number): number {
    return Math.floor((amount * rateBp + 5_000) / 10_000);
}

/** Mirror of LineTotals::allocate (largest remainder, ties to earlier). */
export function allocate(total: number, weights: number[]): number[] {
    const sum = weights.reduce((a, b) => a + b, 0);

    if (total <= 0 || sum <= 0) {
        return weights.map(() => 0);
    }

    const shares = weights.map((weight) => Math.floor((total * weight) / sum));
    const remainders = weights.map((weight) => (total * weight) % sum);
    let left = total - shares.reduce((a, b) => a + b, 0);
    const order = weights
        .map((_, index) => index)
        .sort((a, b) => remainders[b] - remainders[a] || a - b);

    for (const index of order) {
        if (left <= 0) {
            break;
        }

        shares[index] += 1;
        left -= 1;
    }

    return shares;
}

export type DiscountRule = {
    type: 'percent' | 'fixed';
    value: number;
    min_subtotal: number;
};

/** Mirror of Discount::amountFor. */
export function discountAmount(
    discount: DiscountRule | null,
    subtotal: number,
): number {
    if (!discount || subtotal < discount.min_subtotal) {
        return 0;
    }

    const amount =
        discount.type === 'percent'
            ? percentOf(subtotal, discount.value)
            : discount.value;

    return Math.min(amount, subtotal);
}

export type QuoteLine = { amount: number; rateBp: number; inclusive: boolean };

export type Quote = {
    subtotal: number;
    discount: number;
    serviceCharge: number;
    tax: number;
    total: number;
    lineTotals: number[];
};

/**
 * Mirror of CartPricer::quote's money steps (display only; the server
 * recomputes and refuses a different total).
 */
export function quote(
    lines: QuoteLine[],
    discount: DiscountRule | null,
    serviceChargeBp: number,
): Quote {
    const subtotal = lines.reduce((sum, line) => sum + line.amount, 0);
    const discountTotal = discountAmount(discount, subtotal);
    const shares = allocate(
        discountTotal,
        lines.map((line) => line.amount),
    );
    const charged = lines.map((line, index) =>
        totalsForAmount(
            line.amount - shares[index],
            line.rateBp,
            line.inclusive,
        ),
    );
    const serviceCharge = percentOf(subtotal - discountTotal, serviceChargeBp);

    return {
        subtotal,
        discount: discountTotal,
        serviceCharge,
        tax: charged.reduce((sum, line) => sum + line.tax, 0),
        total:
            charged.reduce((sum, line) => sum + line.total, 0) + serviceCharge,
        lineTotals: charged.map((line) => line.total),
    };
}

/**
 * Smallest "nice" cash amounts at or above the total, for one-tap tendering.
 */
export function quickCash(total: number): number[] {
    if (total <= 0) {
        return [];
    }

    const options = new Set<number>([total]);

    for (const step of [5_000, 10_000, 20_000, 50_000, 100_000]) {
        options.add(Math.ceil(total / step) * step);
    }

    return [...options].sort((a, b) => a - b).slice(0, 4);
}

/**
 * A v4 UUID. crypto.randomUUID only exists in secure contexts (HTTPS or
 * localhost); a till on the shop's LAN may be plain HTTP.
 */
export function uuid(): string {
    if (typeof crypto.randomUUID === 'function') {
        return crypto.randomUUID();
    }

    const bytes = crypto.getRandomValues(new Uint8Array(16));
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = [...bytes].map((byte) => byte.toString(16).padStart(2, '0'));

    return `${hex.slice(0, 4).join('')}-${hex.slice(4, 6).join('')}-${hex.slice(6, 8).join('')}-${hex.slice(8, 10).join('')}-${hex.slice(10).join('')}`;
}

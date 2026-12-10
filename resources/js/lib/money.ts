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

export type LineTotals = { subtotal: number; tax: number; total: number };

/**
 * Mirror of App\Modules\Sales\Support\LineTotals: per line, rounded half up
 * to the rupiah. Integer arithmetic only (safe below 2^53).
 */
export function lineTotals(
    unitPrice: number,
    quantity: number,
    rateBp = 0,
    inclusive = false,
): LineTotals {
    const subtotal = unitPrice * quantity;

    if (rateBp === 0) {
        return { subtotal, tax: 0, total: subtotal };
    }

    if (inclusive) {
        const divisor = 10_000 + rateBp;
        const net = Math.floor(
            (2 * subtotal * 10_000 + divisor) / (2 * divisor),
        );

        return { subtotal, tax: subtotal - net, total: subtotal };
    }

    const tax = Math.floor((subtotal * rateBp + 5_000) / 10_000);

    return { subtotal, tax, total: subtotal + tax };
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

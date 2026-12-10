<?php

namespace App\Modules\Sales\Support;

use InvalidArgumentException;

/**
 * Integer money arithmetic for one order line, in whole rupiah.
 *
 * Tax is computed per line and rounded half up to the rupiah, then summed:
 *  - exclusive: tax = round(subtotal × rate), total = subtotal + tax
 *  - inclusive: net = round(subtotal ÷ (1 + rate)), tax = subtotal − net,
 *    total = subtotal
 *
 * Rates are basis points (1100 = 11%). No floating point is used anywhere.
 */
final readonly class LineTotals
{
    public const MAX_QUANTITY = 9999;

    private function __construct(
        public int $subtotal,
        public int $tax,
        public int $total,
    ) {}

    public static function compute(int $unitPrice, int $quantity, int $rateBp = 0, bool $inclusive = false): self
    {
        if ($unitPrice < 0 || $quantity < 1 || $quantity > self::MAX_QUANTITY || $rateBp < 0 || $rateBp > 10_000) {
            throw new InvalidArgumentException('Line values out of range.');
        }

        $subtotal = $unitPrice * $quantity;

        if ($rateBp === 0) {
            return new self($subtotal, 0, $subtotal);
        }

        if ($inclusive) {
            $divisor = 10_000 + $rateBp;
            $net = intdiv(2 * $subtotal * 10_000 + $divisor, 2 * $divisor);

            return new self($subtotal, $subtotal - $net, $subtotal);
        }

        $tax = intdiv($subtotal * $rateBp + 5_000, 10_000);

        return new self($subtotal, $tax, $subtotal + $tax);
    }
}

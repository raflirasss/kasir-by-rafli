<?php

namespace App\Modules\Sales\Support;

use InvalidArgumentException;

/**
 * Integer money arithmetic for order lines, in whole rupiah.
 *
 * Tax is computed per line on the amount actually charged for the line
 * (after its share of the order discount) and rounded half up:
 *  - exclusive: tax = round(amount × rate), total = amount + tax
 *  - inclusive: net = round(amount ÷ (1 + rate)), tax = amount − net,
 *    total = amount
 *
 * Rates are basis points (1100 = 11%). No floating point is used anywhere.
 * Mirrored in resources/js/lib/money.ts for display only.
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
        if ($unitPrice < 0 || $quantity < 1 || $quantity > self::MAX_QUANTITY) {
            throw new InvalidArgumentException('Line values out of range.');
        }

        return self::forAmount($unitPrice * $quantity, $rateBp, $inclusive);
    }

    /**
     * Tax and total for an amount charged on one line.
     */
    public static function forAmount(int $amount, int $rateBp = 0, bool $inclusive = false): self
    {
        if ($amount < 0 || $rateBp < 0 || $rateBp > 10_000) {
            throw new InvalidArgumentException('Line values out of range.');
        }

        if ($rateBp === 0) {
            return new self($amount, 0, $amount);
        }

        if ($inclusive) {
            $divisor = 10_000 + $rateBp;
            $net = intdiv(2 * $amount * 10_000 + $divisor, 2 * $divisor);

            return new self($amount, $amount - $net, $amount);
        }

        $tax = intdiv($amount * $rateBp + 5_000, 10_000);

        return new self($amount, $tax, $amount + $tax);
    }

    /**
     * Round half up of amount × rate (basis points).
     */
    public static function percentOf(int $amount, int $rateBp): int
    {
        return intdiv($amount * $rateBp + 5_000, 10_000);
    }

    /**
     * Split `$total` across `$weights` proportionally, in whole rupiah, so the
     * shares add up exactly (largest remainder; ties go to the earlier line).
     *
     * @param  list<int>  $weights
     * @return list<int>
     */
    public static function allocate(int $total, array $weights): array
    {
        $sum = array_sum($weights);

        if ($total <= 0 || $sum <= 0) {
            return array_fill(0, count($weights), 0);
        }

        $shares = [];
        $remainders = [];

        foreach ($weights as $index => $weight) {
            $shares[$index] = intdiv($total * $weight, $sum);
            $remainders[$index] = ($total * $weight) % $sum;
        }

        $left = $total - array_sum($shares);
        $order = array_keys($remainders);
        usort($order, fn (int $a, int $b): int => $remainders[$b] <=> $remainders[$a] ?: $a <=> $b);

        foreach (array_slice($order, 0, $left) as $index) {
            $shares[$index]++;
        }

        return array_values($shares);
    }
}

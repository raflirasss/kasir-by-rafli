<?php

namespace App\Modules\Inventory\Support;

use InvalidArgumentException;

/**
 * Stock quantities: decimal strings with three places, computed with bcmath
 * so grams and millilitres add up exactly.
 */
final class Quantity
{
    public const SCALE = 3;

    /**
     * @return numeric-string
     */
    public static function normalize(string|int $value): string
    {
        return bcadd(self::numeric((string) $value), '0', self::SCALE);
    }

    /**
     * @return numeric-string
     */
    public static function mul(string $a, string $b): string
    {
        return bcmul(self::numeric($a), self::numeric($b), self::SCALE);
    }

    /**
     * @return numeric-string
     */
    public static function add(string $a, string $b): string
    {
        return bcadd(self::numeric($a), self::numeric($b), self::SCALE);
    }

    /**
     * @return numeric-string
     */
    public static function sub(string $a, string $b): string
    {
        return bcsub(self::numeric($a), self::numeric($b), self::SCALE);
    }

    /**
     * @return numeric-string
     */
    public static function negate(string $a): string
    {
        return bcmul(self::numeric($a), '-1', self::SCALE);
    }

    public static function compare(string $a, string $b): int
    {
        return bccomp(self::numeric($a), self::numeric($b), self::SCALE);
    }

    public static function isZero(string $a): bool
    {
        return self::compare($a, '0') === 0;
    }

    /** Value of a quantity at a per-unit cost, in whole rupiah. */
    public static function value(string $quantity, string $unitCost): int
    {
        return (int) round((float) bcmul(self::numeric($quantity), self::numeric($unitCost), 4));
    }

    /**
     * @return numeric-string
     */
    private static function numeric(string $value): string
    {
        if (! is_numeric($value)) {
            throw new InvalidArgumentException("Not a quantity: {$value}");
        }

        return $value;
    }
}

<?php

namespace App\Modules\Customers\Support;

/**
 * Indonesian mobile numbers, stored one way (62 8xx…, digits only) so the
 * same person is not registered twice as 0812…, +62 812… and 62-812….
 */
final class Phone
{
    public static function normalize(?string $input): ?string
    {
        if ($input === null) {
            return null;
        }

        $digits = preg_replace('/\D+/', '', $input) ?? '';

        if (str_starts_with($digits, '0')) {
            $digits = '62'.substr($digits, 1);
        } elseif (str_starts_with($digits, '8')) {
            $digits = '62'.$digits;
        }

        return preg_match('/^628\d{7,11}$/', $digits) === 1 ? $digits : null;
    }
}

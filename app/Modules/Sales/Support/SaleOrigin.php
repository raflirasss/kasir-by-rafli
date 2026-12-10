<?php

namespace App\Modules\Sales\Support;

use App\Modules\Sales\Models\CashSession;
use Carbon\CarbonImmutable;

/**
 * Where a sale comes from. The default is a live sale at the till; offline
 * sales carry the shift they were made in, the device and its clock, and,
 * when a manager accepts a conflict, the total the customer actually paid.
 */
final readonly class SaleOrigin
{
    public function __construct(
        public ?CashSession $session = null,
        public ?CarbonImmutable $soldAt = null,
        public ?string $deviceId = null,
        public ?int $acceptedTotal = null,
    ) {}

    public static function live(): self
    {
        return new self;
    }

    public function isOffline(): bool
    {
        return $this->session !== null;
    }
}

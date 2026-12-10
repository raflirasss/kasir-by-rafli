<?php

namespace App\Modules\Sales\Support;

use App\Modules\Branches\Models\Branch;
use App\Modules\Tenancy\Support\TenantContext;
use Carbon\CarbonInterface;

/**
 * Formats stored UTC instants in the branch's own time zone, so a receipt
 * shows the time on the shop's wall clock whatever the viewer's device says.
 */
final class LocalTime
{
    public function __construct(private readonly TenantContext $context) {}

    public function zone(?Branch $branch): string
    {
        return $branch->timezone ?? $this->context->requireTenant()->timezone;
    }

    public function format(?CarbonInterface $at, ?Branch $branch, string $format = 'd/m/Y H.i'): ?string
    {
        return $at?->setTimezone($this->zone($branch))->format($format);
    }
}

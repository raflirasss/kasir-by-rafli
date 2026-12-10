<?php

namespace App\Modules\Inventory\Support;

use App\Modules\Tenancy\Support\TenantContext;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;

/**
 * Numbers for purchase orders and transfers: `{PREFIX}-{YYMM}-{0001}`,
 * restarting every month in the business's time zone. One atomic upsert per
 * number, inside the caller's transaction, so numbers are never shared and
 * a failed save does not use one up.
 */
final class DocumentNumbers
{
    public function __construct(private readonly TenantContext $context) {}

    public function next(string $prefix): string
    {
        $tenant = $this->context->requireTenant();
        $period = CarbonImmutable::now()->setTimezone($tenant->timezone)->format('ym');

        $value = DB::scalar(<<<'SQL'
            INSERT INTO document_sequences (tenant_id, kind, period, last_value)
            VALUES (?, ?, ?, 1)
            ON CONFLICT (tenant_id, kind, period)
            DO UPDATE SET last_value = document_sequences.last_value + 1
            RETURNING last_value
        SQL, [$tenant->id, $prefix, $period]);

        return sprintf('%s-%s-%04d', $prefix, $period, (int) $value);
    }
}

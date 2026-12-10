<?php

namespace App\Modules\Sales\Support;

use App\Modules\Branches\Models\Branch;
use App\Modules\Tenancy\Models\Tenant;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;

/**
 * Order numbers restart every business day per branch:
 * `{BRANCH CODE}-{YYMMDD}-{0001}`.
 *
 * The counter is incremented with a single atomic upsert, so concurrent
 * checkouts in the same branch never get the same number. The upsert runs
 * inside the checkout transaction: a failed checkout does not consume a
 * number.
 */
final class OrderNumbers
{
    /**
     * The business day in the branch's time zone (falling back to the
     * business's).
     */
    public static function businessDate(Branch $branch, Tenant $tenant, ?CarbonImmutable $at = null): CarbonImmutable
    {
        $zone = $branch->timezone ?? $tenant->timezone;

        return ($at ?? CarbonImmutable::now())->setTimezone($zone)->startOfDay();
    }

    public static function next(Branch $branch, CarbonImmutable $businessDate): string
    {
        $value = DB::scalar(<<<'SQL'
            INSERT INTO order_sequences (tenant_id, branch_id, business_date, last_value)
            VALUES (?, ?, ?, 1)
            ON CONFLICT (tenant_id, branch_id, business_date)
            DO UPDATE SET last_value = order_sequences.last_value + 1
            RETURNING last_value
        SQL, [$branch->tenant_id, $branch->id, $businessDate->toDateString()]);

        return sprintf('%s-%s-%04d', $branch->code, $businessDate->format('ymd'), (int) $value);
    }
}

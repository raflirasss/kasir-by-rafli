<?php

namespace App\Modules\Catalog\Support;

use App\Modules\Tenancy\Support\TenantContext;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Exists;

/**
 * Validation rules that reference catalog rows. The `exists` rule queries the
 * table directly, so it is restricted to the current tenant explicitly (RLS
 * would also hide other tenants' rows).
 */
final class CatalogRules
{
    /** Rp 1 billion: a sanity cap for a single unit price. */
    public const MAX_PRICE = 1_000_000_000;

    public static function category(): Exists
    {
        return self::live('categories');
    }

    public static function taxRate(): Exists
    {
        return self::live('tax_rates');
    }

    public static function modifierGroup(): Exists
    {
        return self::live('modifier_groups');
    }

    public static function branch(): Exists
    {
        return self::live('branches');
    }

    private static function live(string $table): Exists
    {
        return Rule::exists($table, 'id')
            ->where('tenant_id', app(TenantContext::class)->tenantId())
            ->whereNull('deleted_at');
    }
}

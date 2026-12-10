<?php

namespace App\Modules\Tenancy\Actions;

use App\Modules\Audit\Support\AuditLogger;
use App\Modules\Tenancy\Models\Tenant;
use Illuminate\Support\Facades\DB;

final class UpdateTenantProfile
{
    public function __construct(private readonly AuditLogger $audit) {}

    /**
     * @param  array<string, mixed>  $attributes
     */
    public function handle(Tenant $tenant, array $attributes): Tenant
    {
        return DB::transaction(function () use ($tenant, $attributes): Tenant {
            $tenant->fill($attributes);
            $changes = $tenant->getDirty();
            $tenant->save();

            if ($changes !== []) {
                $this->audit->record('tenant.updated', $tenant, ['changed' => array_keys($changes)]);
            }

            return $tenant;
        });
    }
}

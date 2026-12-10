<?php

namespace App\Modules\Branches\Actions;

use App\Modules\Audit\Support\AuditLogger;
use App\Modules\Branches\Models\Branch;
use App\Modules\Branches\Support\BranchAccess;
use App\Modules\Tenancy\Support\TenantContext;
use Illuminate\Support\Facades\DB;

final class CreateBranch
{
    public function __construct(
        private readonly TenantContext $context,
        private readonly BranchAccess $access,
        private readonly AuditLogger $audit,
    ) {}

    /**
     * @param  array{name: string, code: string, phone?: string|null, address?: string|null, city?: string|null, timezone?: string|null, service_charge_bp?: int}  $data
     */
    public function handle(array $data, bool $main = false): Branch
    {
        return DB::transaction(function () use ($data, $main): Branch {
            $branch = new Branch($data);
            $branch->code = strtoupper($data['code']);
            $branch->is_main = $main;
            $branch->save();

            // Someone limited to specific branches must be able to reach the
            // branch they just created.
            $membership = $this->context->membership();

            if ($membership !== null && ! $this->access->hasAllBranches()) {
                $membership->branches()->attach($branch->id, ['tenant_id' => $branch->tenant_id]);
            }

            $this->access->forget();
            $this->audit->record('branch.created', $branch, ['name' => $branch->name, 'code' => $branch->code], $branch->id);

            return $branch;
        });
    }
}
